/**
 * PublicDataDeskClient: discover, inspect and call Public Data Desk x402 endpoints.
 *
 * Payment modes for `call`:
 * - no payment configured: returns the structured HTTP 402 payment requirements (nothing is paid);
 * - a `fetch` wrapped by `@x402/fetch` (wrapFetchWithPayment), passed as `fetchImpl` to the
 *   constructor or to `call`: pays automatically in USDC on Base;
 * - an explicit base64 `paymentSignature`: sent as the PAYMENT-SIGNATURE header (x402 v2).
 *
 * `inspect402` always uses the plain global fetch (or `inspectFetchImpl`), never a paying fetch.
 */
import {
  Catalog,
  Endpoint,
  SearchOptions,
  categoryCounts,
  listCategories,
  loadCatalog,
  resolveEndpoint,
  searchEndpoints,
} from "./catalog.js";

export type FetchLike = (input: string | URL | Request, init?: RequestInit) => Promise<Response>;

export const USER_AGENT = "public-data-desk-x402-ts/0.1.0";
const MAX_BODY_CHARS = 200_000;

export class EndpointNotAllowedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "EndpointNotAllowedError";
  }
}

export interface PublicDataDeskClientOptions {
  /** fetch used by call(); pass a @x402/fetch-wrapped fetch for automatic USDC payment. */
  fetchImpl?: FetchLike;
  /** Plain fetch used by inspect402() (defaults to global fetch; never pays). */
  inspectFetchImpl?: FetchLike;
  /** Pre-loaded catalog (defaults to the bundled one). */
  catalog?: Catalog;
  /** Request timeout in milliseconds (default 90s). */
  timeoutMs?: number;
}

export interface CallOptions {
  params?: Record<string, string | number | boolean | null | undefined>;
  /** Base64 x402 payment payload, sent as the PAYMENT-SIGNATURE header. */
  paymentSignature?: string;
  /** Per-call fetch override, e.g. a @x402/fetch-wrapped fetch. */
  fetchImpl?: FetchLike;
  timeoutMs?: number;
}

export interface PaymentSummary {
  scheme?: string;
  network?: string;
  asset?: string;
  pay_to?: string;
  amount_atomic?: string;
  amount_usdc?: number;
}

export type JsonObject = Record<string, unknown>;

function b64Json(value: string | null | undefined): unknown {
  if (!value) return undefined;
  const v = value.trim();
  for (const enc of ["base64", "base64url"] as const) {
    try {
      const text = Buffer.from(v, enc).toString("utf8");
      if (!text) continue;
      return JSON.parse(text);
    } catch {
      /* try next */
    }
  }
  try {
    return JSON.parse(v);
  } catch {
    return undefined;
  }
}

/** Decode the base64 PAYMENT-REQUIRED header (x402 v2), falling back to the legacy X-PAYMENT-REQUIRED header. */
export function decodePaymentRequired(headers: Headers | Record<string, string> | null | undefined): unknown {
  if (!headers) return undefined;
  const get = (name: string): string | null => {
    if (typeof (headers as Headers).get === "function") return (headers as Headers).get(name);
    const rec = headers as Record<string, string>;
    const key = Object.keys(rec).find((k) => k.toLowerCase() === name);
    return key ? rec[key] : null;
  };
  return b64Json(get("payment-required")) ?? b64Json(get("x-payment-required"));
}

function decodeSettlement(headers: Headers): unknown {
  return b64Json(headers.get("payment-response")) ?? b64Json(headers.get("x-payment-response"));
}

function parseBody(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return text.length > MAX_BODY_CHARS ? text.slice(0, MAX_BODY_CHARS) + "…[truncated]" : text;
  }
}

/** Pull the key fields out of decoded payment requirements. */
export function summarizePaymentRequirements(reqs: unknown): PaymentSummary | undefined {
  if (!reqs || typeof reqs !== "object") return undefined;
  const accepts = (reqs as { accepts?: unknown }).accepts;
  if (!Array.isArray(accepts) || !accepts.length || typeof accepts[0] !== "object" || !accepts[0]) return undefined;
  const a = accepts[0] as Record<string, unknown>;
  const amount = a.amount ?? a.maxAmountRequired;
  const out: PaymentSummary = {
    scheme: a.scheme as string | undefined,
    network: a.network as string | undefined,
    asset: a.asset as string | undefined,
    pay_to: a.payTo as string | undefined,
    amount_atomic: amount === undefined ? undefined : String(amount),
  };
  const n = Number(amount);
  if (amount !== undefined && Number.isFinite(n)) out.amount_usdc = n / 1_000_000;
  return out;
}

export class PublicDataDeskClient {
  readonly catalog: Catalog;
  readonly timeoutMs: number;
  readonly autoPay: boolean;
  private readonly fetchImpl: FetchLike;
  private readonly inspectFetchImpl: FetchLike;

  constructor(opts: PublicDataDeskClientOptions = {}) {
    this.catalog = opts.catalog ?? loadCatalog();
    this.timeoutMs = opts.timeoutMs ?? 90_000;
    this.fetchImpl = opts.fetchImpl ?? ((input, init) => fetch(input, init));
    this.inspectFetchImpl = opts.inspectFetchImpl ?? ((input, init) => fetch(input, init));
    this.autoPay = opts.fetchImpl !== undefined;
  }

  // ---------------------------------------------------------------- catalog
  get endpoints(): Endpoint[] {
    return this.catalog.endpoints;
  }

  listCategories(): string[] {
    return listCategories(this.catalog);
  }

  categoryCounts(): Record<string, number> {
    return categoryCounts(this.catalog);
  }

  listEndpoints(): Endpoint[] {
    return [...this.catalog.endpoints];
  }

  searchEndpoints(opts: SearchOptions = {}): Endpoint[] {
    return searchEndpoints(opts, this.catalog);
  }

  getEndpoint(urlOrPath: string): Endpoint | undefined {
    const r = resolveEndpoint(urlOrPath, this.catalog);
    return r.ok ? r.endpoint : undefined;
  }

  /** Resolve or throw EndpointNotAllowedError. */
  resolve(urlOrPath: string): { endpoint: Endpoint; url: string } {
    const r = resolveEndpoint(urlOrPath, this.catalog);
    if (!r.ok) throw new EndpointNotAllowedError(r.error);
    return { endpoint: r.endpoint, url: r.url };
  }

  // ------------------------------------------------------------------- http
  private buildUrl(url: string, params?: CallOptions["params"]): string {
    const u = new URL(url);
    for (const [k, v] of Object.entries(params ?? {})) {
      if (v !== undefined && v !== null) u.searchParams.set(k, String(v));
    }
    return u.toString();
  }

  private async shape(endpoint: Endpoint, url: string, resp: Response, paidAttempt: boolean): Promise<JsonObject> {
    const text = await resp.text();
    const body = parseBody(text);
    const base = {
      url,
      status: resp.status,
      endpoint: { path: endpoint.path, price_usdc: endpoint.price_usdc, category: endpoint.category },
    };
    if (resp.status === 402) {
      const requirements =
        decodePaymentRequired(resp.headers) ??
        (body && typeof body === "object" && "accepts" in (body as object) ? body : undefined);
      const out: JsonObject = {
        ok: false,
        payment_required: true,
        ...base,
        paid_attempt: paidAttempt,
        payment_requirements: requirements ?? null,
        body,
        next_step: paidAttempt
          ? "The payment was not accepted. Re-sign against the returned payment_requirements and retry."
          : "Sign one of the accepts[] options with an x402 client/wallet (e.g. @x402/fetch with an EVM account on Base), then call again with a paying fetchImpl or the base64 payload as paymentSignature.",
      };
      const summary = summarizePaymentRequirements(requirements);
      if (summary) out.payment_summary = summary;
      return out;
    }
    const out: JsonObject = { ok: resp.ok, ...base, paid_attempt: paidAttempt, data: body };
    const settlement = decodeSettlement(resp.headers);
    if (settlement !== undefined) out.payment_settlement = settlement;
    if (!resp.ok) out.error = `HTTP ${resp.status}`;
    return out;
  }

  /**
   * Fetch a catalogued endpoint WITHOUT paying and return the decoded 402
   * payment requirements. Never uses a paying fetch.
   */
  async inspect402(urlOrPath: string, opts: { params?: CallOptions["params"]; timeoutMs?: number } = {}): Promise<JsonObject> {
    let endpoint: Endpoint;
    let url: string;
    try {
      ({ endpoint, url } = this.resolve(urlOrPath));
    } catch (err) {
      return { ok: false, error: (err as Error).message };
    }
    url = this.buildUrl(url, opts.params);
    let resp: Response;
    try {
      resp = await this.inspectFetchImpl(url, {
        method: endpoint.method || "GET",
        headers: { Accept: "application/json", "User-Agent": USER_AGENT },
        redirect: "error",
        signal: AbortSignal.timeout(opts.timeoutMs ?? this.timeoutMs),
      });
    } catch (err) {
      return { ok: false, url, error: `Request failed: ${(err as Error).message}` };
    }
    const out = await this.shape(endpoint, url, resp, false);
    out.price_usdc = endpoint.price_usdc;
    if (resp.status !== 402) out.note = `Expected HTTP 402 but got ${resp.status}`;
    return out;
  }

  /**
   * Call a catalogued endpoint. Returns { ok, status, data } on success,
   * { ok: false, payment_required: true, payment_requirements } on HTTP 402,
   * or { ok: false, error } for disallowed URLs / network errors.
   */
  async call(urlOrPath: string, opts: CallOptions = {}): Promise<JsonObject> {
    let endpoint: Endpoint;
    let url: string;
    try {
      ({ endpoint, url } = this.resolve(urlOrPath));
    } catch (err) {
      return { ok: false, error: (err as Error).message };
    }
    url = this.buildUrl(url, opts.params);
    const headers: Record<string, string> = { Accept: "application/json", "User-Agent": USER_AGENT };
    const sig = (opts.paymentSignature ?? "").trim();
    if (sig) headers["PAYMENT-SIGNATURE"] = sig;
    const fetchImpl = opts.fetchImpl ?? this.fetchImpl;
    const paying = Boolean(opts.fetchImpl) || (this.autoPay && fetchImpl === this.fetchImpl);
    try {
      const resp = await fetchImpl(url, {
        method: endpoint.method || "GET",
        headers,
        redirect: "error",
        signal: AbortSignal.timeout(opts.timeoutMs ?? this.timeoutMs),
      });
      return await this.shape(endpoint, url, resp, Boolean(sig) || paying);
    } catch (err) {
      return { ok: false, url, error: `Request failed: ${(err as Error).name ?? "Error"}: ${(err as Error).message}` };
    }
  }
}
