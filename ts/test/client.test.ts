import { test } from "node:test";
import assert from "node:assert/strict";
import { EndpointNotAllowedError, PublicDataDeskClient, decodePaymentRequired } from "../src/client.js";
import { loadCatalog } from "../src/catalog.js";
import { b64, mockFetch, reqsFor } from "./helpers.js";

const EP = loadCatalog().endpoints[0];
const REQS = reqsFor(EP.price_atomic);
const REQS_B64 = b64(REQS);
const SETTLE_B64 = b64({ success: true, transaction: "0xabc" });

test("decodePaymentRequired decodes base64, unpadded base64 and rejects junk", () => {
  assert.deepEqual(decodePaymentRequired(new Headers({ "PAYMENT-REQUIRED": REQS_B64 })), REQS);
  assert.deepEqual(decodePaymentRequired({ "payment-required": REQS_B64.replace(/=+$/, "") }), REQS);
  assert.deepEqual(decodePaymentRequired({ "X-PAYMENT-REQUIRED": REQS_B64 }), REQS);
  assert.equal(decodePaymentRequired(new Headers()), undefined);
  assert.equal(decodePaymentRequired({ "payment-required": "!!!not-json!!!" }), undefined);
});

test("client catalog helpers", () => {
  const c = new PublicDataDeskClient();
  assert.equal(c.endpoints.length, 186);
  assert.ok(c.listCategories().includes(EP.category));
  assert.equal(c.searchEndpoints({ limit: 5 }).length, 5);
  assert.equal(c.getEndpoint(EP.url)?.url, EP.url);
  assert.equal(c.autoPay, false);
  assert.throws(() => c.resolve("https://example.com/"), EndpointNotAllowedError);
});

test("call without payment returns structured 402", async () => {
  const m2 = mockFetch(() => new Response("{}", { status: 402, headers: { "PAYMENT-REQUIRED": REQS_B64 } }));
  const out2 = await new PublicDataDeskClient().call(EP.url, { fetchImpl: m2.fetch });
  assert.equal(out2.ok, false);
  assert.equal(out2.payment_required, true);
  assert.equal(out2.status, 402);
  assert.deepEqual(out2.payment_requirements, REQS);
  const summary = out2.payment_summary as { pay_to: string; amount_usdc: number };
  assert.equal(summary.pay_to.toLowerCase(), "0xe079a87621f74467a4b3b8411cee3a1c536245da");
  assert.equal(m2.calls[0].headers["payment-signature"], undefined);
  assert.equal(m2.calls[0].method, "GET");
});

test("402 falls back to JSON body when header missing", async () => {
  const m = mockFetch(() => Response.json(REQS, { status: 402 }));
  const out = await new PublicDataDeskClient().call(EP.url, { fetchImpl: m.fetch });
  assert.deepEqual(out.payment_requirements, REQS);
});

test("call with paymentSignature sends PAYMENT-SIGNATURE and returns data + settlement", async () => {
  const m = mockFetch(() => Response.json({ hello: "world" }, { headers: { "PAYMENT-RESPONSE": SETTLE_B64 } }));
  const out = await new PublicDataDeskClient().call(EP.path, { params: { a: 1, skip: undefined }, paymentSignature: "c2ln", fetchImpl: m.fetch });
  assert.equal(out.ok, true);
  assert.deepEqual(out.data, { hello: "world" });
  assert.deepEqual(out.payment_settlement, { success: true, transaction: "0xabc" });
  assert.equal(out.paid_attempt, true);
  assert.equal(m.calls[0].headers["payment-signature"], "c2ln");
  assert.equal(new URL(m.calls[0].url).searchParams.get("a"), "1");
  assert.equal(new URL(m.calls[0].url).searchParams.has("skip"), false);
});

test("constructor fetchImpl (e.g. @x402/fetch wrapper) is used and marks paid_attempt", async () => {
  const m = mockFetch(() => Response.json({ paid: true }));
  const c = new PublicDataDeskClient({ fetchImpl: m.fetch });
  assert.equal(c.autoPay, true);
  const out = await c.call(EP.url);
  assert.equal(out.ok, true);
  assert.equal(out.paid_attempt, true);
});

test("rejected payment signature reports paid_attempt", async () => {
  const m = mockFetch(() => new Response("{}", { status: 402, headers: { "PAYMENT-REQUIRED": REQS_B64 } }));
  const out = await new PublicDataDeskClient().call(EP.url, { paymentSignature: "bad", fetchImpl: m.fetch });
  assert.equal(out.paid_attempt, true);
  assert.match(String(out.next_step), /not accepted/);
});

test("call and inspect402 reject non-catalog URLs without any request", async () => {
  const m = mockFetch(() => Response.json({}));
  const c = new PublicDataDeskClient({ fetchImpl: m.fetch, inspectFetchImpl: m.fetch });
  for (const bad of ["https://example.com/", EP.url.replace("https://", "http://"), "/etc/passwd"]) {
    const a = await c.call(bad);
    const b = await c.inspect402(bad);
    assert.equal(a.ok, false);
    assert.ok(typeof a.error === "string");
    assert.equal(b.ok, false);
  }
  assert.equal(m.calls.length, 0);
});

test("network errors are returned as structured errors", async () => {
  const m = mockFetch(() => {
    throw new TypeError("fetch failed");
  });
  const out = await new PublicDataDeskClient().call(EP.url, { fetchImpl: m.fetch });
  assert.equal(out.ok, false);
  assert.match(String(out.error), /TypeError: fetch failed/);
});

test("inspect402 never uses the paying fetch and decodes requirements", async () => {
  const paying = mockFetch(() => Response.json({ paid: true }));
  const plain = mockFetch((_u, init) => {
    assert.equal(new Headers(init?.headers).get("payment-signature"), null);
    return new Response("{}", { status: 402, headers: { "PAYMENT-REQUIRED": REQS_B64 } });
  });
  const c = new PublicDataDeskClient({ fetchImpl: paying.fetch, inspectFetchImpl: plain.fetch });
  const out = await c.inspect402(EP.url);
  assert.equal(out.status, 402);
  assert.deepEqual(out.payment_requirements, REQS);
  assert.equal(out.price_usdc, EP.price_usdc);
  assert.equal(paying.calls.length, 0);
  assert.equal(plain.calls.length, 1);
});

test("non-402 error status is reported", async () => {
  const m = mockFetch(() => Response.json({ error: "boom" }, { status: 500 }));
  const out = await new PublicDataDeskClient().call(EP.url, { paymentSignature: "x", fetchImpl: m.fetch });
  assert.equal(out.ok, false);
  assert.equal(out.error, "HTTP 500");
});
