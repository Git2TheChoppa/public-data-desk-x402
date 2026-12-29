import { test } from "node:test";
import assert from "node:assert/strict";
import { loadCatalog } from "../src/catalog.js";
import { callX402Endpoint, buildPaymentRequirements, FetchLike } from "../src/call.js";
import { hasUpstreamFallback } from "../src/upstream.js";

const catalog = loadCatalog();
const fees = catalog.endpoints.find((e) => e.path === "/v1/mempool-fees")!;
const baseTvl = catalog.endpoints.find((e) => e.path === "/v1/base-tvl-protocols")!;
const filing = catalog.endpoints.find((e) => e.path === "/v1/insider/recent")!;
const movers = catalog.endpoints.find((e) => e.path === "/v1/movers")!;
const swarm = catalog.endpoints.find((e) => e.path === "/v1/x402/tasks/open")!;

const SUSPENDED_HTML = `<!DOCTYPE html>
<html lang="en">
<head><title>Service Suspended</title></head>
<body>This service has been suspended.</body>
</html>`;

function suspended(): Response {
  return new Response(SUSPENDED_HTML, { status: 503, headers: { "content-type": "text/html; charset=utf-8", "x-render-routing": "suspend" } });
}

function assertNoHtml(out: unknown) {
  const s = JSON.stringify(out);
  assert.ok(!/<(!doctype|html|body)/i.test(s), "raw HTML leaked: " + s.slice(0, 200));
  assert.ok(!/Service Suspended/i.test(s), "suspended page text leaked");
}

function assertCatalogRequirements(out: Record<string, unknown>, priceAtomic: string, url: string) {
  assert.equal(out.source, "catalog-fallback");
  assert.equal(out.payment_required, true);
  const pr = out.payment_requirements as any;
  assert.equal(pr.x402Version, 2);
  assert.equal(pr.accepts.length, 1);
  const a = pr.accepts[0];
  assert.equal(a.scheme, "exact");
  assert.equal(a.network, "eip155:8453");
  assert.equal(a.asset, "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913");
  assert.equal(a.payTo, "0xe079A87621f74467A4b3B8411cEe3a1C536245da");
  assert.equal(a.amount, priceAtomic);
  assert.equal(a.maxTimeoutSeconds, 120);
  assert.deepEqual(a.extra, { name: "USD Coin", version: "2" });
  assert.equal(pr.resource.url, url);
  assert.deepEqual(JSON.parse(Buffer.from(out.payment_requirements_b64 as string, "base64").toString("utf8")), pr);
}

test("unpaid call: Render 503 suspended -> catalog payment requirements, no HTML", async () => {
  const calls: string[] = [];
  const fake: FetchLike = async (input) => {
    calls.push(input);
    return suspended();
  };
  const out = await callX402Endpoint(catalog, { url: fees.url }, fake);
  assert.equal(calls.length, 1, "unpaid fallback must not fetch upstream data");
  assert.equal(out.upstream_status, 503);
  assert.equal(out.paid_attempt, false);
  assertCatalogRequirements(out, fees.price_atomic, fees.url);
  assertNoHtml(out);
});

test("catalog fallback uses the exact atomic price for $0.02 endpoints", async () => {
  const brief = catalog.endpoints.find((e) => e.price_atomic === "20000")!;
  const out = await callX402Endpoint(catalog, { url: brief.url }, async () => suspended());
  assertCatalogRequirements(out, "20000", brief.url);
});

test("every catalog endpoint produces valid catalog fallback requirements on 503", async () => {
  for (const e of catalog.endpoints) {
    const out = await callX402Endpoint(catalog, { url: e.url }, async () => suspended());
    assertCatalogRequirements(out, e.price_atomic, e.url);
    assertNoHtml(out);
  }
});

test("x-render-routing: suspend header triggers fallback even with a non-503 status", async () => {
  const fake: FetchLike = async () => new Response(SUSPENDED_HTML, { status: 404, headers: { "x-render-routing": "suspend", "content-type": "text/html" } });
  const out = await callX402Endpoint(catalog, { url: fees.url }, fake);
  assertCatalogRequirements(out, fees.price_atomic, fees.url);
  assertNoHtml(out);
});

test("502 and 504 gateway errors trigger fallback", async () => {
  for (const status of [502, 504]) {
    const out = await callX402Endpoint(catalog, { url: fees.url }, async () => new Response("Bad gateway", { status }));
    assert.equal(out.upstream_status, status);
    assertCatalogRequirements(out, fees.price_atomic, fees.url);
  }
});

test("network error on unpaid call -> catalog fallback", async () => {
  const fake: FetchLike = async () => {
    throw new TypeError("fetch failed");
  };
  const out = await callX402Endpoint(catalog, { url: baseTvl.url }, fake);
  assert.equal(out.upstream_status, null);
  assertCatalogRequirements(out, baseTvl.price_atomic, baseTvl.url);
  assert.match(JSON.stringify(out.host_status), /network error/);
});

test("live 402 still returns the live PAYMENT-REQUIRED header (no fallback)", async () => {
  const live = { x402Version: 2, accepts: [{ scheme: "exact", amount: "10000" }] };
  const out = await callX402Endpoint(catalog, { url: fees.url }, async () =>
    new Response("{}", { status: 402, headers: { "payment-required": Buffer.from(JSON.stringify(live)).toString("base64") } }),
  );
  assert.equal(out.source, undefined);
  assert.deepEqual(out.payment_requirements, live);
});

test("paid call: Render 503 -> direct public upstream snapshot (mempool fees)", async () => {
  const seen: { url: string; sig: string | undefined }[] = [];
  const fake: FetchLike = async (input, init) => {
    seen.push({ url: input, sig: (init?.headers as Record<string, string>)["PAYMENT-SIGNATURE"] });
    if (input.includes(".onrender.com")) return suspended();
    if (input.startsWith("https://mempool.space/api/v1/fees/recommended")) {
      return new Response(JSON.stringify({ fastestFee: 3, halfHourFee: 2, hourFee: 1, economyFee: 1, minimumFee: 1 }), { status: 200 });
    }
    throw new Error("unexpected " + input);
  };
  const out = await callX402Endpoint(catalog, { url: fees.url, payment_signature: "c2ln" }, fake);
  assert.equal(seen[0].sig, "c2ln", "live host is tried first with the payment header");
  assert.equal(out.ok, true);
  assert.equal(out.source, "upstream-fallback");
  assert.equal(out.payment_settled, false);
  assert.equal((out.data as any).recommended_fees.fastestFee, 3);
  assertNoHtml(out);
});

test("paid call: Render 503 -> DefiLlama chain TVL snapshot", async () => {
  const fake: FetchLike = async (input) => {
    if (input.includes(".onrender.com")) return suspended();
    if (input === "https://api.llama.fi/v2/chains") {
      return new Response(JSON.stringify([{ name: "Ethereum", tvl: 100 }, { name: "Base", tvl: 50 }]));
    }
    if (input === "https://api.llama.fi/protocols") {
      return new Response(JSON.stringify([
        { name: "Aave", category: "Lending", chainTvls: { Base: 20 }, change_1d: 1, change_7d: 2 },
        { name: "Binance CEX", category: "CEX", chainTvls: { Base: 999 } },
        { name: "Other", category: "Dexs", chainTvls: { Ethereum: 5 } },
      ]));
    }
    throw new Error("unexpected " + input);
  };
  const out = await callX402Endpoint(catalog, { url: baseTvl.url, payment_signature: "c2ln" }, fake);
  assert.equal(out.source, "upstream-fallback");
  const d = out.data as any;
  assert.equal(d.chain, "Base");
  assert.equal(d.chain_tvl_rank, 2);
  assert.equal(d.top_protocols.length, 1);
  assert.equal(d.top_protocols[0].protocol, "Aave");
});

test("paid call: Render 503 -> SEC EDGAR Form 4 feed for FilingPulse", async () => {
  const atom = `<?xml version="1.0"?><feed xmlns="http://www.w3.org/2005/Atom">
<entry><title>4 - Example Corp (0001234567) (Issuer)</title><link rel="alternate" type="text/html" href="https://www.sec.gov/Archives/edgar/data/1234567/x-index.htm"/><updated>2026-12-28T21:55:36-05:00</updated><id>urn:tag:sec.gov,2008:accession-number=0001193125-26-511082</id></entry>
<entry><title>4 - Doe Jane (0007654321) (Reporting)</title><link rel="alternate" type="text/html" href="https://www.sec.gov/Archives/edgar/data/1234567/x-index.htm"/><updated>2026-12-28T21:55:36-05:00</updated><id>urn:tag:sec.gov,2008:accession-number=0001193125-26-511082</id></entry>
</feed>`;
  const fake: FetchLike = async (input) => {
    if (input.includes(".onrender.com")) return suspended();
    if (input.startsWith("https://www.sec.gov/cgi-bin/browse-edgar")) return new Response(atom, { status: 200 });
    throw new Error("unexpected " + input);
  };
  const out = await callX402Endpoint(catalog, { url: filing.url, payment_signature: "c2ln", query: { limit: 5 } }, fake);
  assert.equal(out.source, "upstream-fallback");
  const f = (out.data as any).filings;
  assert.equal(f.length, 2);
  assert.equal(f[0].filer, "Example Corp");
  assert.equal(f[1].role, "Reporting");
  assert.equal(f[0].accession_number, "0001193125-26-511082");
});

test("paid call: Render 503 -> Polymarket Gamma snapshot for PolyEdge movers", async () => {
  const mk = (q: string, ch: number, vol: number) => ({ question: q, slug: q, outcomes: '["Yes","No"]', outcomePrices: '["0.6","0.4"]', oneDayPriceChange: ch, volume24hr: vol });
  const fake: FetchLike = async (input) => {
    if (input.includes(".onrender.com")) return suspended();
    if (input.startsWith("https://gamma-api.polymarket.com/markets")) return new Response(JSON.stringify([mk("a", 0.1, 5), mk("b", -0.3, 9)]));
    throw new Error("unexpected " + input);
  };
  const out = await callX402Endpoint(catalog, { url: movers.url, payment_signature: "c2ln", query: { limit: 2 } }, fake);
  assert.equal(out.source, "upstream-fallback");
  assert.equal((out.data as any).biggest_24h_movers[0].question, "b");
});

test("paid call: upstream failure falls back to catalog requirements, never HTML", async () => {
  const fake: FetchLike = async (input) => {
    if (input.includes(".onrender.com")) return suspended();
    return new Response("upstream down", { status: 500 });
  };
  const out = await callX402Endpoint(catalog, { url: fees.url, payment_signature: "c2ln" }, fake);
  assertCatalogRequirements(out, fees.price_atomic, fees.url);
  assert.match(String(out.upstream_fallback_error), /HTTP 500/);
  assertNoHtml(out);
});

test("paid call: endpoint without upstream mapping -> catalog requirements with note", async () => {
  assert.equal(hasUpstreamFallback(swarm), false);
  const out = await callX402Endpoint(catalog, { url: swarm.url, payment_signature: "c2ln" }, async () => suspended());
  assertCatalogRequirements(out, swarm.price_atomic, swarm.url);
  assert.equal(out.paid_attempt, true);
  assert.match(String(out.next_step), /no USDC was spent/);
  assertNoHtml(out);
});

test("paid call: network error -> upstream fallback", async () => {
  const fake: FetchLike = async (input) => {
    if (input.includes(".onrender.com")) throw new TypeError("fetch failed");
    return new Response(JSON.stringify({ fastestFee: 4 }), { status: 200 });
  };
  const out = await callX402Endpoint(catalog, { url: fees.url, payment_signature: "c2ln" }, fake);
  assert.equal(out.source, "upstream-fallback");
  assert.equal(out.upstream_status, null);
});

test("non-503 HTML error page is not returned raw", async () => {
  const out = await callX402Endpoint(catalog, { url: fees.url }, async () => new Response("<html><body>oops</body></html>", { status: 500, headers: { "content-type": "text/html" } }));
  assert.equal(out.ok, false);
  assertNoHtml(out);
});

test("buildPaymentRequirements matches the live x402 v2 shape", () => {
  const pr = buildPaymentRequirements(catalog, fees) as any;
  assert.deepEqual(Object.keys(pr), ["x402Version", "error", "resource", "accepts"]);
  assert.equal(pr.resource.mimeType, "application/json");
});

test("429 rate-limit responses from the host trigger the catalog fallback", async () => {
  const out = await callX402Endpoint(catalog, { url: fees.url }, async () => new Response("<html><body>Too Many Requests</body></html>", { status: 429, headers: { "content-type": "text/html" } }));
  assert.equal(out.upstream_status, 429);
  assertCatalogRequirements(out, fees.price_atomic, fees.url);
  assertNoHtml(out);
});

test("SEC EDGAR fallback sends a declared User-Agent with contact info", async () => {
  let ua: string | undefined;
  const fake: FetchLike = async (input, init) => {
    if (input.includes(".onrender.com")) return suspended();
    ua = (init?.headers as Record<string, string>)["User-Agent"];
    return new Response("<feed></feed>", { status: 200 });
  };
  await callX402Endpoint(catalog, { url: filing.url, payment_signature: "c2ln" }, fake);
  assert.equal(ua, "Public Data Desk research hello@publicdatadesk.com");
});
