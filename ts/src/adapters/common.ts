/** Shared tool names, descriptions, JSON Schemas and runners for the framework adapters. */
import { PublicDataDeskClient, JsonObject } from "../client.js";
import { loadCatalog } from "../catalog.js";

export const SEARCH_NAME = "search_public_data_desk";
export const CALL_NAME = "call_public_data_desk";

const TOTAL = (() => {
  try {
    return loadCatalog().endpoints.length;
  } catch {
    return 186;
  }
})();

export const SEARCH_DESCRIPTION =
  `Search the Public Data Desk catalog of ${TOTAL} pay-per-call x402 APIs (crypto, DeFi, ` +
  "chain ecosystems, markets, on-chain data; $0.01-$0.02 USDC per call on Base). " +
  "Returns matching endpoints with url, price_usdc, category and description. Free.";

export const CALL_DESCRIPTION =
  "Call a Public Data Desk x402 endpoint by full URL or /v1/... path. If the client has an " +
  "x402-enabled fetch configured the call is paid automatically in USDC on Base; otherwise the " +
  "HTTP 402 payment requirements are returned. Only catalogued endpoints are allowed.";

export interface JsonSchema {
  type: "object";
  properties: Record<string, Record<string, unknown>>;
  required?: string[];
  additionalProperties?: boolean;
}

export const SEARCH_SCHEMA: JsonSchema = {
  type: "object",
  properties: {
    query: { type: "string", description: "Keywords, e.g. 'mempool fees' or 'base tvl'." },
    category: { type: "string", description: "Category slug (e.g. 'bitcoin-network') or pack name." },
    max_price_usdc: { type: "number", description: "Only endpoints priced at or below this USDC amount." },
    limit: { type: "integer", description: "Max results (default 10, max 200).", minimum: 1, maximum: 200 },
  },
  additionalProperties: false,
};

export const CALL_SCHEMA: JsonSchema = {
  type: "object",
  properties: {
    url_or_path: { type: "string", description: "Full https://<service>.onrender.com/v1/... URL or a unique /v1/... path." },
    params: { type: "object", description: "Optional query parameters.", additionalProperties: true },
    payment_signature: { type: "string", description: "Optional base64 x402 payment payload (PAYMENT-SIGNATURE header)." },
  },
  required: ["url_or_path"],
  additionalProperties: false,
};

export function clientOrDefault(client?: PublicDataDeskClient): PublicDataDeskClient {
  return client ?? new PublicDataDeskClient();
}

function asObject(input: unknown): Record<string, unknown> {
  if (typeof input === "string") {
    try {
      const parsed = JSON.parse(input);
      return parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : {};
    } catch {
      return {};
    }
  }
  return input && typeof input === "object" ? (input as Record<string, unknown>) : {};
}

export async function runSearch(client: PublicDataDeskClient | undefined, input: unknown): Promise<JsonObject> {
  const a = asObject(input);
  const results = clientOrDefault(client).searchEndpoints({
    query: typeof a.query === "string" ? a.query : undefined,
    category: typeof a.category === "string" ? a.category : undefined,
    maxPriceUsdc: typeof a.max_price_usdc === "number" ? a.max_price_usdc : a.max_price_usdc != null ? Number(a.max_price_usdc) : undefined,
    limit: typeof a.limit === "number" ? a.limit : a.limit != null ? Number(a.limit) : 10,
  });
  return { count: results.length, results };
}

export async function runCall(client: PublicDataDeskClient | undefined, input: unknown): Promise<JsonObject> {
  const a = asObject(input);
  const target = a.url_or_path ?? a.url ?? a.path;
  if (typeof target !== "string" || !target.trim()) return { ok: false, error: "url_or_path is required" };
  return clientOrDefault(client).call(target, {
    params: a.params && typeof a.params === "object" ? (a.params as Record<string, string | number | boolean>) : undefined,
    paymentSignature: typeof a.payment_signature === "string" ? a.payment_signature : undefined,
  });
}

/** Dispatch a tool by name to search or call. */
export async function runTool(client: PublicDataDeskClient | undefined, name: string, input: unknown): Promise<JsonObject> {
  if (name === SEARCH_NAME) return runSearch(client, input);
  if (name === CALL_NAME) return runCall(client, input);
  return { ok: false, error: `Unknown tool: ${name}` };
}
