import { test } from "node:test";
import assert from "node:assert/strict";
import { loadCatalog } from "../src/catalog.js";
import { callX402Endpoint, FetchLike } from "../src/call.js";

const catalog = loadCatalog();
const target = catalog.endpoints.find((e) => e.path === "/v1/mempool-fees")!;

const requirements = {
  x402Version: 2,
  error: "Payment required",
  resource: { url: target.url },
  accepts: [{ scheme: "exact", network: "eip155:8453", asset: catalog.asset, amount: "10000", payTo: catalog.payTo, maxTimeoutSeconds: 120 }],
};

test("402 response is decoded from the PAYMENT-REQUIRED header", async () => {
  let called = 0;
  const fake: FetchLike = async (input, init) => {
    called++;
    assert.equal(new URL(input).searchParams.get("x"), "1");
    assert.equal((init!.headers as Record<string, string>)["PAYMENT-SIGNATURE"], undefined);
    return new Response("{}", {
      status: 402,
      headers: { "payment-required": Buffer.from(JSON.stringify(requirements)).toString("base64"), "content-type": "application/json" },
    });
  };
  const out = await callX402Endpoint(catalog, { url: target.url, query: { x: 1 } }, fake);
  assert.equal(called, 1);
  assert.equal(out.status, 402);
  assert.equal(out.payment_required, true);
  assert.deepEqual(out.payment_requirements, requirements);
});

test("402 falls back to the JSON body when no header is present", async () => {
  const fake: FetchLike = async () => new Response(JSON.stringify(requirements), { status: 402 });
  const out = await callX402Endpoint(catalog, { url: target.url }, fake);
  assert.deepEqual(out.payment_requirements, requirements);
});

test("paid call forwards PAYMENT-SIGNATURE and returns data + settlement", async () => {
  const settlement = { success: true, transaction: "0xabc", network: "eip155:8453" };
  const fake: FetchLike = async (_input, init) => {
    assert.equal((init!.headers as Record<string, string>)["PAYMENT-SIGNATURE"], "c2lnbmVk");
    return new Response(JSON.stringify({ ok: true, value: 42 }), {
      status: 200,
      headers: { "payment-response": Buffer.from(JSON.stringify(settlement)).toString("base64") },
    });
  };
  const out = await callX402Endpoint(catalog, { url: target.url, payment_signature: "c2lnbmVk" }, fake);
  assert.equal(out.ok, true);
  assert.deepEqual(out.data, { ok: true, value: 42 });
  assert.deepEqual(out.payment_settlement, settlement);
});

test("non-catalog URLs are rejected without any network request", async () => {
  let called = 0;
  const fake: FetchLike = async () => {
    called++;
    return new Response("{}");
  };
  for (const bad of ["https://example.com/", "https://unknown.onrender.com/v1/mempool-fees", "http://btc-mempool-network-intel.onrender.com/v1/mempool-fees"]) {
    const out = await callX402Endpoint(catalog, { url: bad }, fake);
    assert.equal(out.ok, false);
    assert.ok(typeof out.error === "string");
  }
  assert.equal(called, 0);
});
