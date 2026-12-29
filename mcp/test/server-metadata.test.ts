import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const here = dirname(fileURLToPath(import.meta.url));
const mcpRoot = resolve(here, "..", "..");

test("MCP handshake publishes instructions and accurate tool annotations", async () => {
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [join(mcpRoot, "dist", "src", "index.js")],
  });
  const client = new Client({ name: "metadata-test", version: "1.0.0" });
  await client.connect(transport);
  try {
    assert.match(client.getInstructions() ?? "", /search_endpoints/);
    const { tools } = await client.listTools();
    assert.deepEqual(tools.map((t) => t.name).sort(), ["call_x402_endpoint", "search_endpoints"]);
    const search = tools.find((t) => t.name === "search_endpoints")!;
    const call = tools.find((t) => t.name === "call_x402_endpoint")!;
    assert.equal(search.annotations?.readOnlyHint, true);
    assert.equal(search.annotations?.idempotentHint, true);
    assert.equal(search.annotations?.openWorldHint, false);
    assert.equal(call.annotations?.readOnlyHint, false);
    assert.equal(call.annotations?.idempotentHint, false);
    assert.equal(call.annotations?.openWorldHint, true);
    for (const t of tools) {
      assert.equal(typeof t.annotations?.destructiveHint, "boolean");
      assert.ok(t.description && t.description.length > 40);
    }
    const result = await client.callTool({ name: "search_endpoints", arguments: { query: "stablecoin", limit: 2 } });
    assert.notEqual(result.isError, true);
    const content = result.content as Array<{ type: string; text: string }>;
    const data = JSON.parse(content[0].text);
    assert.ok(data.count > 0 && data.count <= 2);
  } finally {
    await client.close();
  }
});

test("README setup configs point to the built MCP entrypoint", () => {
  const readmePath = join(mcpRoot, "..", "README.md");
  if (!existsSync(readmePath)) return;
  const readme = readFileSync(readmePath, "utf8");
  const fence = String.fromCharCode(96).repeat(3);
  const configs = readme.split(fence)
    .filter((block) => block.startsWith("json\n"))
    .map((block) => JSON.parse(block.slice(4)))
    .filter((c) => c.mcpServers);
  assert.equal(configs.length, 2);
  for (const c of configs) {
    const server = c.mcpServers["public-data-desk-x402"];
    assert.equal(server.command, "node");
    const suffix = server.args[0].split("/public-data-desk-x402/")[1];
    assert.equal(suffix, "mcp/dist/src/index.js");
    assert.ok(existsSync(join(mcpRoot, "..", suffix)));
  }
});
