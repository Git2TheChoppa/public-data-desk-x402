import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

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
  network: string;
  asset: string;
  payTo: string;
  facilitator: string;
  generated_at: string;
  total_endpoints: number;
  total_services: number;
  total_packs: number;
  categories: Record<string, number>;
  endpoints: Endpoint[];
}

/** Loads the bundled catalog.json (repo root copy is mirrored into mcp/catalog.json). */
export function loadCatalog(path?: string): Catalog {
  const here = dirname(fileURLToPath(import.meta.url));
  const candidates = path ? [path] : [join(here, "..", "catalog.json"), join(here, "..", "..", "catalog.json")];
  for (const c of candidates) {
    try {
      return JSON.parse(readFileSync(c, "utf8")) as Catalog;
    } catch {
      /* try next */
    }
  }
  throw new Error("catalog.json not found; expected it next to the package root");
}

export interface SearchOptions {
  query?: string;
  category?: string;
  max_price_usdc?: number;
  limit?: number;
}

export function listCategories(catalog: Catalog): string[] {
  return Object.keys(catalog.categories).sort();
}

export function searchEndpoints(catalog: Catalog, opts: SearchOptions = {}): Endpoint[] {
  const terms = (opts.query ?? "")
    .toLowerCase()
    .split(/\s+/)
    .map((t) => t.trim())
    .filter(Boolean);
  const category = opts.category?.trim().toLowerCase();
  const limit = Math.max(1, Math.min(opts.limit ?? 20, 200));

  const scored: { e: Endpoint; score: number }[] = [];
  for (const e of catalog.endpoints) {
    if (category && e.category.toLowerCase() !== category && e.pack.toLowerCase() !== category) continue;
    if (opts.max_price_usdc !== undefined && e.price_usdc > opts.max_price_usdc + 1e-12) continue;
    let score = 0;
    if (terms.length) {
      const path = (e.path + " " + e.pack).toLowerCase();
      const tags = e.tags.join(" ").toLowerCase();
      const desc = e.description.toLowerCase();
      let matchedAll = true;
      for (const t of terms) {
        let s = 0;
        if (path.includes(t)) s += 5;
        if (tags.includes(t)) s += 3;
        if (e.category.toLowerCase().includes(t)) s += 2;
        if (desc.includes(t)) s += 1;
        if (s === 0) {
          matchedAll = false;
          break;
        }
        score += s;
      }
      if (!matchedAll) continue;
    }
    scored.push({ e, score });
  }
  scored.sort((a, b) => b.score - a.score || a.e.url.localeCompare(b.e.url));
  return scored.slice(0, limit).map((s) => s.e);
}

export type ResolveResult = { ok: true; endpoint: Endpoint; url: URL } | { ok: false; error: string };

/** Validates that a URL points at a catalogued Public Data Desk endpoint (https, *.onrender.com, exact path). */
export function resolveEndpoint(catalog: Catalog, rawUrl: string): ResolveResult {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return { ok: false, error: `Invalid URL: ${rawUrl}` };
  }
  if (url.protocol !== "https:") return { ok: false, error: "Only https:// URLs are allowed" };
  if (url.username || url.password || url.port) return { ok: false, error: "Credentials and custom ports are not allowed" };
  const host = url.hostname.toLowerCase();
  if (!host.endsWith(".onrender.com")) return { ok: false, error: `Host ${host} is not an allowed *.onrender.com Public Data Desk service` };
  const path = url.pathname.replace(/\/+$/, "") || "/";
  const endpoint = catalog.endpoints.find((e) => e.service.toLowerCase() === host && e.path === path);
  if (!endpoint) {
    return { ok: false, error: `${host}${path} is not a listed Public Data Desk x402 endpoint. Use search_endpoints to find valid URLs.` };
  }
  return { ok: true, endpoint, url };
}
