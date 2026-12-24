import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  categoryCounts,
  getEndpoint,
  isAllowedEndpoint,
  listCategories,
  loadCatalog,
  resolveEndpoint,
  searchEndpoints,
} from "../src/catalog.js";

const catalog = loadCatalog();
// dist/test -> repo root
const rootCatalogPath = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "catalog.json");

test("bundled catalog loads 186 endpoints and matches root catalog.json", () => {
  assert.equal(catalog.endpoints.length, 186);
  assert.equal(catalog.total_endpoints, 186);
  const root = JSON.parse(readFileSync(rootCatalogPath, "utf8"));
  assert.deepEqual(catalog, root);
  const bundled = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), "..", "data", "catalog.json"), "utf8"));
  assert.deepEqual(bundled, root);
});

test("listCategories returns sorted unique slugs matching category counts", () => {
  const cats = listCategories();
  assert.deepEqual(cats, [...cats].sort());
  assert.equal(new Set(cats).size, cats.length);
  const counts = categoryCounts();
  assert.equal(Object.values(counts).reduce((a, b) => a + b, 0), 186);
  assert.deepEqual(Object.keys(counts), cats);
});

test("searchEndpoints filters by query, category, price and limit", () => {
  const all = searchEndpoints({ limit: 200 });
  assert.equal(all.length, 186);
  const btc = searchEndpoints({ query: "mempool" });
  assert.ok(btc.length > 0);
  assert.ok(btc.every((e) => JSON.stringify(e).toLowerCase().includes("mempool")));
  const cat = listCategories()[0];
  const byCat = searchEndpoints({ category: cat, limit: 200 });
  assert.ok(byCat.length > 0 && byCat.every((e) => e.category === cat));
  const pack = catalog.endpoints[0].pack;
  assert.ok(searchEndpoints({ category: pack, limit: 200 }).every((e) => e.pack === pack));
  const cheap = searchEndpoints({ maxPriceUsdc: 0.01, limit: 200 });
  assert.ok(cheap.length > 0 && cheap.every((e) => e.price_usdc <= 0.01));
  assert.equal(searchEndpoints({ limit: 3 }).length, 3);
  assert.equal(searchEndpoints({ query: "zzzz-no-such-term" }).length, 0);
  // multi-term AND
  const multi = searchEndpoints({ query: "flare brief", limit: 50 });
  assert.ok(multi.every((e) => /flare/.test(JSON.stringify(e).toLowerCase()) && /brief/.test(JSON.stringify(e).toLowerCase())));
});

test("getEndpoint resolves full URLs and unique paths", () => {
  const e = catalog.endpoints[0];
  assert.equal(getEndpoint(e.url)?.url, e.url);
  assert.equal(getEndpoint(e.path)?.url, e.url);
  assert.equal(getEndpoint(e.url + "?x=1")?.url, e.url);
  assert.equal(getEndpoint("/v1/not-a-real-endpoint"), undefined);
});

test("URL allowlist rejects non-catalog and non-https targets", () => {
  const e = catalog.endpoints[0];
  const host = new URL(e.url).host;
  const bad = [
    "",
    "https://example.com/v1/btc-network-brief",
    e.url.replace("https://", "http://"),
    `https://user:pw@${host}${e.path}`,
    `https://${host}:8443${e.path}`,
    `https://evil.onrender.com${e.path}`,
    `https://${host}.evil.com${e.path}`,
    `https://${host}/v1/not-listed`,
    "https://onrender.com/",
    "file:///etc/passwd",
    "/etc/passwd",
    "not a url",
  ];
  for (const b of bad) {
    assert.equal(isAllowedEndpoint(b), false, `should reject ${b}`);
    const r = resolveEndpoint(b);
    assert.equal(r.ok, false);
  }
  const ok = resolveEndpoint(e.url + "?limit=5#frag");
  assert.ok(ok.ok && ok.url === e.url + "?limit=5");
});
