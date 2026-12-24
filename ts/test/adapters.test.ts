import { test } from "node:test";
import assert from "node:assert/strict";
import { PublicDataDeskClient, getAnthropicTools, getOpenAiTools, getVercelAiTools, handleAnthropicToolUse, handleOpenAiToolCall } from "../src/index.js";
import { loadCatalog } from "../src/catalog.js";
import { b64, mockFetch, reqsFor } from "./helpers.js";

const EP = loadCatalog().endpoints[0];
const REQS_B64 = b64(reqsFor(EP.price_atomic));

function client(status: "ok" | "402" = "ok") {
  const m = mockFetch(() =>
    status === "ok" ? Response.json({ value: 42 }) : new Response("{}", { status: 402, headers: { "PAYMENT-REQUIRED": REQS_B64 } }),
  );
  return { c: new PublicDataDeskClient({ inspectFetchImpl: m.fetch }), m, plain: m };
}

test("Vercel AI tools: names, schema, execute", async () => {
  const { c, m } = client();
  const tools = getVercelAiTools(c);
  assert.deepEqual(Object.keys(tools).sort(), ["call_public_data_desk", "search_public_data_desk"]);
  for (const t of Object.values(tools)) {
    assert.equal(typeof t.description, "string");
    assert.equal(t.parameters.type, "object");
    assert.equal(typeof t.execute, "function");
  }
  assert.deepEqual(tools.call_public_data_desk.parameters.required, ["url_or_path"]);
  const s = await tools.search_public_data_desk.execute({ query: "mempool", limit: 3 });
  assert.equal(s.count, 3);
  // per-call fetch override isn't exposed via adapters; use a client whose call fetch is mocked
  const c2 = new PublicDataDeskClient({ fetchImpl: m.fetch });
  const r = await getVercelAiTools(c2).call_public_data_desk.execute({ url_or_path: EP.url });
  assert.equal(r.ok, true);
  assert.deepEqual(r.data, { value: 42 });
  const bad = await tools.call_public_data_desk.execute({});
  assert.equal(bad.ok, false);
});

test("OpenAI tools: function definitions and handler (string and object args, Responses shape)", async () => {
  const { m } = client("402");
  const c = new PublicDataDeskClient({ fetchImpl: m.fetch });
  const tools = getOpenAiTools(c);
  assert.equal(tools.length, 2);
  assert.ok(tools.every((t) => t.type === "function" && t.function.parameters.type === "object"));
  const s = await handleOpenAiToolCall(c, {
    id: "call_1",
    type: "function",
    function: { name: "search_public_data_desk", arguments: JSON.stringify({ category: EP.category, max_price_usdc: 0.02 }) },
  });
  assert.equal(s.tool_call_id, "call_1");
  assert.ok((s.result.count as number) > 0);
  assert.deepEqual(JSON.parse(s.content), s.result);
  const r = await handleOpenAiToolCall(c, { call_id: "call_2", name: "call_public_data_desk", arguments: { url_or_path: EP.url } });
  assert.equal(r.tool_call_id, "call_2");
  assert.equal(r.result.payment_required, true);
  const u = await handleOpenAiToolCall(c, { function: { name: "nope", arguments: "{}" } });
  assert.match(String(u.result.error), /Unknown tool/);
});

test("Anthropic tools: definitions and tool_use handler", async () => {
  const { m } = client();
  const c = new PublicDataDeskClient({ fetchImpl: m.fetch });
  const tools = getAnthropicTools(c);
  assert.deepEqual(tools.map((t) => t.name).sort(), ["call_public_data_desk", "search_public_data_desk"]);
  assert.ok(tools.every((t) => t.input_schema.type === "object"));
  const s = await handleAnthropicToolUse(c, { type: "tool_use", id: "toolu_1", name: "search_public_data_desk", input: { query: "tvl" } });
  assert.equal(s.type, "tool_result");
  assert.equal(s.tool_use_id, "toolu_1");
  assert.ok((JSON.parse(s.content).count as number) > 0);
  const r = await handleAnthropicToolUse(c, { type: "tool_use", id: "toolu_2", name: "call_public_data_desk", input: { url_or_path: EP.path } });
  assert.equal(JSON.parse(r.content).ok, true);
  const bad = await handleAnthropicToolUse(c, { id: "toolu_3", name: "call_public_data_desk", input: { url_or_path: "https://example.com/" } });
  assert.equal(JSON.parse(bad.content).ok, false);
  const unk = await handleAnthropicToolUse(c, { id: "toolu_4", name: "other", input: {} });
  assert.equal(unk.is_error, true);
});
