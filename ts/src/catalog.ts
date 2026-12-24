/**
 * Catalog loading, search and URL allowlisting for Public Data Desk x402 endpoints.
 *
 * The full catalog.json is bundled inside the package (dist/data/catalog.json),
 * so this works offline and from an installed npm package.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const ALLOWED_HOST_SUFFIX = ".onrender.com";

export interface Endpoint {
  url: string;
  service: string;
  path: string;
  method: string;
  price_usdc: number;
  price_atomic: string;
  category: string;
  pack: string;
  description: string;
  tags: string[];
  example_query_params?: Record<string, string | number | boolean>;
}

export interface Catalog {
  provider: string;
  name?: string;
  network: string;
  network_name?: string;
  asset: string;
  asset_symbol?: string;
  payTo: string;
  facilitator: string;
  generated_at: string;
  total_endpoints: number;
  total_services?: number;
  total_packs?: number;
  categories: Record<string, number>;
  endpoints: Endpoint[];
}

export interface SearchOptions {
  query?: string | null;
  category?: string | null;
  maxPriceUsdc?: number | null;
  limit?: number;
}

export type Resolved =
  | { ok: true; endpoint: Endpoint; url: string }
  | { ok: false; error: string };

let defaultCatalog: Catalog | undefined;

function candidatePaths(): string[] {
  const here = dirname(fileURLToPath(import.meta.url));
  return [
    join(here, "..", "data", "catalog.json"), // dist/src -> dist/data
    join(here, "..", "..", "data", "catalog.json"), // src (ts-node style) -> data
    join(here, "data", "catalog.json"),
  ];
}

/** Load a catalog from `path`, or the bundled catalog.json when omitted. */
export function loadCatalog(path?: string): Catalog {
  if (path) return JSON.parse(readFileSync(path, "utf8")) as Catalog;
  if (defaultCatalog) return defaultCatalog;
  const errors: string[] = [];
  for (const c of candidatePaths()) {
    try {
      defaultCatalog = JSON.parse(readFileSync(c, "utf8")) as Catalog;
      return defaultCatalog;
    } catch (err) {
      errors.push(`${c}: ${(err as Error).message}`);
    }
  }
  throw new Error(`Bundled catalog.json not found. Tried:\n${errors.join("\n")}`);
}

/** Sorted list of category slugs. */
export function listCategories(catalog: Catalog = loadCatalog()): string[] {
  return [...new Set(catalog.endpoints.map((e) => e.category))].sort();
}

/** Category slug -> endpoint count (sorted by slug). */
export function categoryCounts(catalog: Catalog = loadCatalog()): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const e of catalog.endpoints) counts[e.category] = (counts[e.category] ?? 0) + 1;
  return Object.fromEntries(Object.entries(counts).sort(([a], [b]) => a.localeCompare(b)));
}

/**
 * Keyword search over path, pack, tags, category and description.
 *
 * All whitespace-separated terms must match somewhere. `category` matches a
 * category slug or a pack name (case-insensitive). Results are ranked by
 * relevance (path/pack > tags > category > description).
 */
export function searchEndpoints(opts: SearchOptions = {}, catalog: Catalog = loadCatalog()): Endpoint[] {
  const terms = (opts.query ?? "").toLowerCase().split(/\s+/).filter(Boolean);
  const want = (opts.category ?? "").trim().toLowerCase();
  const maxPrice = opts.maxPriceUsdc ?? null;
  const limit = Math.max(1, Math.min(Math.trunc(opts.limit ?? 20) || 20, 200));
  const scored: Array<{ score: number; e: Endpoint }> = [];
  for (const e of catalog.endpoints) {
    if (want && e.category.toLowerCase() !== want && e.pack.toLowerCase() !== want) continue;
    if (maxPrice !== null && maxPrice !== undefined && e.price_usdc > Number(maxPrice) + 1e-12) continue;
    let score = 0;
    if (terms.length) {
      const path = `${e.path} ${e.pack}`.toLowerCase();
      const tags = (e.tags ?? []).join(" ").toLowerCase();
      const cat = e.category.toLowerCase();
      const desc = (e.description ?? "").toLowerCase();
      let ok = true;
      for (const t of terms) {
        let s = 0;
        if (path.includes(t)) s += 5;
        if (tags.includes(t)) s += 3;
        if (cat.includes(t)) s += 2;
        if (desc.includes(t)) s += 1;
        if (s === 0) {
          ok = false;
          break;
        }
        score += s;
      }
      if (!ok) continue;
    }
    scored.push({ score, e });
  }
  scored.sort((a, b) => b.score - a.score || (a.e.url < b.e.url ? -1 : a.e.url > b.e.url ? 1 : 0));
  return scored.slice(0, limit).map((x) => x.e);
}

/**
 * Validate that urlOrPath is a catalogued Public Data Desk endpoint.
 *
 * Accepts a full https://<service>.onrender.com/v1/... URL or a bare path such
 * as /v1/mempool-fees (only if that path is unique across services). Only
 * https URLs on *.onrender.com hosts listed in the catalog are allowed.
 */
export function resolveEndpoint(urlOrPath: string, catalog: Catalog = loadCatalog()): Resolved {
  const raw = (urlOrPath ?? "").trim();
  if (!raw) return { ok: false, error: "Empty URL or path" };

  if (raw.startsWith("/")) {
    const [head, ...rest] = raw.split("?");
    const query = rest.join("?").split("#")[0];
    const path = head.split("#")[0].replace(/\/+$/, "") || "/";
    const matches = catalog.endpoints.filter((e) => e.path === path);
    if (!matches.length) {
      return { ok: false, error: `${path} is not a listed Public Data Desk x402 endpoint. Use searchEndpoints to find valid paths.` };
    }
    if (matches.length > 1) {
      return { ok: false, error: `${path} exists on several services; pass the full URL: ${matches.map((m) => m.url).join(", ")}` };
    }
    return { ok: true, endpoint: matches[0], url: matches[0].url + (query ? `?${query}` : "") };
  }

  let parts: URL;
  try {
    parts = new URL(raw);
  } catch {
    return { ok: false, error: `Invalid URL: ${raw} (use a full https URL or a /v1/... path)` };
  }
  if (parts.protocol !== "https:") return { ok: false, error: "Only https:// URLs are allowed" };
  if (parts.username || parts.password || parts.port) return { ok: false, error: "Credentials and custom ports are not allowed" };
  const host = parts.hostname.toLowerCase();
  if (!host.endsWith(ALLOWED_HOST_SUFFIX) || host === ALLOWED_HOST_SUFFIX.slice(1)) {
    return { ok: false, error: `Host ${host} is not an allowed *.onrender.com Public Data Desk service` };
  }
  const path = parts.pathname.replace(/\/+$/, "") || "/";
  for (const e of catalog.endpoints) {
    if (e.service.toLowerCase() === host && e.path === path) {
      return { ok: true, endpoint: e, url: `https://${host}${path}${parts.search}` };
    }
  }
  return { ok: false, error: `${host}${path} is not a listed Public Data Desk x402 endpoint. Use searchEndpoints to find valid URLs.` };
}

/** True if urlOrPath resolves to a catalogued endpoint. */
export function isAllowedEndpoint(urlOrPath: string, catalog: Catalog = loadCatalog()): boolean {
  return resolveEndpoint(urlOrPath, catalog).ok;
}

/** Return the catalog entry for a URL or path, or undefined if not listed. */
export function getEndpoint(urlOrPath: string, catalog: Catalog = loadCatalog()): Endpoint | undefined {
  const r = resolveEndpoint(urlOrPath, catalog);
  return r.ok ? r.endpoint : undefined;
}
