import { Catalog, resolveEndpoint } from "./catalog.js";

export interface CallOptions {
  url: string;
  query?: Record<string, string | number | boolean>;
  /** Base64 x402 payment payload. Sent as the PAYMENT-SIGNATURE header (x402 v2). */
  payment_signature?: string;
  timeout_ms?: number;
}

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

const MAX_BODY_CHARS = 200_000;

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

function parseBody(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return text.length > MAX_BODY_CHARS ? text.slice(0, MAX_BODY_CHARS) + "…[truncated]" : text;
  }
}

export async function callX402Endpoint(catalog: Catalog, opts: CallOptions, fetchImpl: FetchLike = fetch): Promise<Record<string, unknown>> {
  const res = resolveEndpoint(catalog, opts.url);
  if (!res.ok) return { ok: false, error: res.error };
  const { endpoint, url } = res;
  for (const [k, v] of Object.entries(opts.query ?? {})) url.searchParams.set(k, String(v));

  const headers: Record<string, string> = { Accept: "application/json", "User-Agent": "public-data-desk-x402-mcp/1.0" };
  const paid = Boolean(opts.payment_signature && opts.payment_signature.trim());
  if (paid) headers["PAYMENT-SIGNATURE"] = opts.payment_signature!.trim();

  let resp: Response;
  try {
    resp = await fetchImpl(url.toString(), {
      method: endpoint.method || "GET",
      headers,
      redirect: "error",
      signal: AbortSignal.timeout(opts.timeout_ms ?? 90_000),
    });
  } catch (err) {
    return { ok: false, url: url.toString(), error: `Request failed: ${(err as Error).message}` };
  }

  const text = await resp.text();
  const body = parseBody(text);
  const base = { url: url.toString(), status: resp.status, endpoint: { path: endpoint.path, price_usdc: endpoint.price_usdc, category: endpoint.category } };

  if (resp.status === 402) {
    const requirements =
      decodeB64Json(resp.headers.get("payment-required")) ??
      (typeof body === "object" && body !== null && "accepts" in (body as object) ? body : undefined);
    return {
      ok: false,
      payment_required: true,
      ...base,
      paid_attempt: paid,
      payment_requirements: requirements ?? null,
      body,
      next_step: paid
        ? "The payment signature was rejected. Re-sign against the returned payment_requirements and retry."
        : "Sign one of the accepts[] options with an x402 client/wallet (e.g. @x402/fetch with an EVM account on Base), then call again with the base64 payload as payment_signature.",
    };
  }

  const settlement = decodeB64Json(resp.headers.get("payment-response") ?? resp.headers.get("x-payment-response"));
  const out: Record<string, unknown> = { ok: resp.ok, ...base, paid_attempt: paid, data: body };
  if (settlement !== undefined) out.payment_settlement = settlement;
  if (typeof body === "string" && text.length > MAX_BODY_CHARS) out.truncated = true;
  return out;
}
