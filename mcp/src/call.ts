import { Catalog, Endpoint, resolveEndpoint } from "./catalog.js";
import { fetchUpstreamFallback, hasUpstreamFallback } from "./upstream.js";

export interface CallOptions {
  url: string;
  query?: Record<string, string | number | boolean>;
  /** Base64 x402 payment payload. Sent as the PAYMENT-SIGNATURE header (x402 v2). */
  payment_signature?: string;
  timeout_ms?: number;
}

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

const MAX_BODY_CHARS = 200_000;
/** Default timeout for the live Render request; suspended hosts answer immediately, cold starts can take longer. */
const DEFAULT_TIMEOUT_MS = 60_000;

function decodeB64Json(value: string | null): unknown {
  if (!value) return undefined;
  try {
    return JSON.parse(Buffer.from(value, "base64").toString("utf8"));
  } catch {
    try {
      return JSON.parse(value);
    } catch {
      return undefined;
    }
  }
}

function looksLikeHtml(text: string, contentType: string | null): boolean {
  if (contentType && /text\/html/i.test(contentType)) return true;
  return /^\s*<(?:!doctype|html)\b/i.test(text);
}

function parseBody(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return text.length > MAX_BODY_CHARS ? text.slice(0, MAX_BODY_CHARS) + "…[truncated]" : text;
  }
}

/** Builds the x402 v2 PaymentRequired object that the live services return in their PAYMENT-REQUIRED header. */
export function buildPaymentRequirements(catalog: Catalog, endpoint: Endpoint): Record<string, unknown> {
  return {
    x402Version: 2,
    error: "Payment required",
    resource: {
      url: endpoint.url,
      description: endpoint.description,
      mimeType: "application/json",
    },
    accepts: [
      {
        scheme: "exact",
        network: catalog.network,
        amount: endpoint.price_atomic,
        asset: catalog.asset,
        payTo: catalog.payTo,
        maxTimeoutSeconds: 120,
        extra: { name: "USD Coin", version: "2" },
      },
    ],
  };
}

interface Unavailable {
  reason: string;
  upstream_status: number | null;
}

function catalogFallbackQuote(
  catalog: Catalog,
  endpoint: Endpoint,
  url: string,
  paid: boolean,
  down: Unavailable,
  extra: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    ok: false,
    payment_required: true,
    source: "catalog-fallback",
    url,
    status: 402,
    upstream_status: down.upstream_status,
    endpoint: { path: endpoint.path, price_usdc: endpoint.price_usdc, category: endpoint.category },
    paid_attempt: paid,
    payment_requirements: buildPaymentRequirements(catalog, endpoint),
    payment_requirements_b64: Buffer.from(JSON.stringify(buildPaymentRequirements(catalog, endpoint))).toString("base64"),
    body: { error: "Payment required" },
    host_status: {
      available: false,
      reason: down.reason,
      note: "The live host did not answer, so these x402 payment requirements were built from the bundled catalog.json (same network, asset, payTo and atomic price the live service advertises).",
    },
    next_step: paid
      ? "The payment signature was not submitted because the live host is unavailable, so no USDC was spent or settled. Retry later with the same payment_signature, or sign against payment_requirements once the host is back."
      : "Sign one of the accepts[] options with an x402 client/wallet (e.g. @x402/fetch with an EVM account on Base), then call again with the base64 payload as payment_signature.",
    ...extra,
  };
}

export async function callX402Endpoint(catalog: Catalog, opts: CallOptions, fetchImpl: FetchLike = fetch): Promise<Record<string, unknown>> {
  const res = resolveEndpoint(catalog, opts.url);
  if (!res.ok) return { ok: false, error: res.error };
  const { endpoint, url } = res;
  for (const [k, v] of Object.entries(opts.query ?? {})) url.searchParams.set(k, String(v));

  const headers: Record<string, string> = { Accept: "application/json", "User-Agent": "public-data-desk-x402-mcp/1.0" };
  const paid = Boolean(opts.payment_signature && opts.payment_signature.trim());
  if (paid) headers["PAYMENT-SIGNATURE"] = opts.payment_signature!.trim();

  let resp: Response | undefined;
  let down: Unavailable | undefined;
  try {
    resp = await fetchImpl(url.toString(), {
      method: endpoint.method || "GET",
      headers,
      redirect: "error",
      signal: AbortSignal.timeout(opts.timeout_ms ?? DEFAULT_TIMEOUT_MS),
    });
  } catch (err) {
    down = { reason: `network error: ${(err as Error).message}`, upstream_status: null };
  }

  let text = "";
  if (resp) {
    try {
      text = await resp.text();
    } catch (err) {
      down = { reason: `network error while reading response: ${(err as Error).message}`, upstream_status: resp.status };
    }
    if (!down) {
      const routing = (resp.headers.get("x-render-routing") ?? "").toLowerCase();
      if (routing === "suspend" || routing === "suspended") {
        down = { reason: "host suspended (x-render-routing: suspend)", upstream_status: resp.status };
      } else if (resp.status === 429 || resp.status === 502 || resp.status === 503 || resp.status === 504) {
        down = { reason: `host unavailable (HTTP ${resp.status})`, upstream_status: resp.status };
      }
    }
  }

  const base = {
    url: url.toString(),
    endpoint: { path: endpoint.path, price_usdc: endpoint.price_usdc, category: endpoint.category },
  };

  if (down) {
    if (!paid) return catalogFallbackQuote(catalog, endpoint, url.toString(), false, down);

    // Paid attempt: the signature cannot be verified or settled while the host is down, so nothing is charged.
    // Offer a simplified snapshot straight from public upstream APIs where one is defined.
    if (hasUpstreamFallback(endpoint)) {
      const up = await fetchUpstreamFallback(endpoint, opts.query ?? {}, fetchImpl);
      if (up.ok) {
        return {
          ok: true,
          source: "upstream-fallback",
          ...base,
          status: null,
          upstream_status: down.upstream_status,
          paid_attempt: true,
          payment_settled: false,
          data: up.data,
          upstream_sources: up.sources,
          host_status: { available: false, reason: down.reason },
          note:
            "The live host is unavailable, so the payment signature was not verified or settled and no USDC was spent. " +
            "This is a simplified snapshot fetched directly from public upstream APIs, not the paid service's computed response.",
          payment_requirements: buildPaymentRequirements(catalog, endpoint),
        };
      }
      return catalogFallbackQuote(catalog, endpoint, url.toString(), true, down, { upstream_fallback_error: up.error });
    }
    return catalogFallbackQuote(catalog, endpoint, url.toString(), true, down, {
      upstream_fallback_error: "No direct public-upstream fallback is defined for this endpoint.",
    });
  }

  const live = resp!;
  const html = looksLikeHtml(text, live.headers.get("content-type"));
  const body = html ? undefined : parseBody(text);
  const liveBase = { url: url.toString(), status: live.status, endpoint: base.endpoint };

  if (live.status === 402) {
    const requirements =
      decodeB64Json(live.headers.get("payment-required")) ??
      (typeof body === "object" && body !== null && "accepts" in (body as object) ? body : undefined);
    return {
      ok: false,
      payment_required: true,
      ...liveBase,
      paid_attempt: paid,
      payment_requirements: requirements ?? null,
      body: html ? { error: "Payment required" } : body,
      next_step: paid
        ? "The payment signature was rejected. Re-sign against the returned payment_requirements and retry."
        : "Sign one of the accepts[] options with an x402 client/wallet (e.g. @x402/fetch with an EVM account on Base), then call again with the base64 payload as payment_signature.",
    };
  }

  if (html) {
    return {
      ok: false,
      ...liveBase,
      paid_attempt: paid,
      error: `Endpoint returned a non-JSON HTML response (HTTP ${live.status}).`,
    };
  }

  const settlement = decodeB64Json(live.headers.get("payment-response") ?? live.headers.get("x-payment-response"));
  const out: Record<string, unknown> = { ok: live.ok, ...liveBase, paid_attempt: paid, data: body };
  if (settlement !== undefined) out.payment_settlement = settlement;
  if (typeof body === "string" && text.length > MAX_BODY_CHARS) out.truncated = true;
  return out;
}
