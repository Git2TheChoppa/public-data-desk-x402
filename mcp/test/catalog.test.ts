import { test } from "node:test";
import assert from "node:assert/strict";
import { loadCatalog, searchEndpoints, resolveEndpoint } from "../src/catalog.js";

const catalog = loadCatalog();
const PAY_TO = "0xe079A87621f74467A4b3B8411cEe3a1C536245da";

test("catalog metadata is correct", () => {
  assert.equal(catalog.provider, "Public Data Desk");
  assert.equal(catalog.network, "eip155:8453");
  assert.equal(catalog.asset, "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913");
  assert.equal(catalog.payTo, PAY_TO);
  assert.equal(catalog.facilitator, "https://facilitator.payai.network");
});

test("catalog counts and integrity", () => {
  assert.equal(catalog.total_endpoints, catalog.endpoints.length);
  assert.ok(catalog.endpoints.length >= 180);
  assert.equal(catalog.total_services, new Set(catalog.endpoints.map((e) => e.service)).size);
  assert.equal(catalog.total_packs, new Set(catalog.endpoints.map((e) => e.pack)).size);
  const urls = new Set<string>();
  const catCounts: Record<string, number> = {};
  for (const e of catalog.endpoints) {
    const u = new URL(e.url);
    assert.equal(u.protocol, "https:");
    assert.ok(u.hostname.endsWith(".onrender.com"), e.url);
    assert.equal(u.hostname, e.service);
    assert.equal(u.pathname, e.path);
    assert.equal(e.method, "GET");
    assert.ok([0.01, 0.02].includes(e.price_usdc), `unexpected price ${e.price_usdc}`);
    assert.equal(Math.round(e.price_usdc * 1_000_000), Number(e.price_atomic));
    assert.ok(e.description.length > 10, e.url);
    assert.ok(!urls.has(e.url), `duplicate ${e.url}`);
    urls.add(e.url);
    catCounts[e.category] = (catCounts[e.category] ?? 0) + 1;
  }
  assert.deepEqual(catCounts, catalog.categories);
});

test("search_endpoints filters by query, category, price and limit", () => {
  const all = searchEndpoints(catalog, { limit: 200 });
  assert.equal(all.length, Math.min(200, catalog.endpoints.length));
  assert.equal(searchEndpoints(catalog).length, 20);

  const base = searchEndpoints(catalog, { query: "base tvl", limit: 50 });
  assert.ok(base.length > 0);
  assert.ok(base.some((e) => e.path === "/v1/base-tvl-protocols"));

  const eco = searchEndpoints(catalog, { category: "chain-ecosystem", limit: 200 });
  assert.equal(eco.length, catalog.categories["chain-ecosystem"]);
  assert.ok(eco.every((e) => e.category === "chain-ecosystem"));

  const cheap = searchEndpoints(catalog, { max_price_usdc: 0.01, limit: 200 });
  assert.ok(cheap.length > 0 && cheap.every((e) => e.price_usdc <= 0.01));

  assert.equal(searchEndpoints(catalog, { query: "zzqqxx-no-such-thing" }).length, 0);
  assert.equal(searchEndpoints(catalog, { limit: 3 }).length, 3);
});

test("resolveEndpoint allows catalog URLs and rejects everything else", () => {
  const good = catalog.endpoints[0].url;
  assert.equal(resolveEndpoint(catalog, good).ok, true);
  assert.equal(resolveEndpoint(catalog, good + "?limit=5").ok, true);
  for (const bad of [
    "http://" + good.slice(8),
    "https://example.com/v1/mempool-fees",
    "https://evil.onrender.com.attacker.io/v1/x",
    "https://not-ours.onrender.com/v1/mempool-fees",
    good + "/../../admin",
    "https://user:pw@" + good.slice(8),
    "not a url",
  ]) {
    assert.equal(resolveEndpoint(catalog, bad).ok, false, bad);
  }
});
