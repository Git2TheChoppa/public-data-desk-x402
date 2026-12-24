#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { loadCatalog, listCategories, searchEndpoints } from "./catalog.js";
import { callX402Endpoint } from "./call.js";

const catalog = loadCatalog();

const server = new McpServer({ name: "public-data-desk-x402", version: "1.0.0" });

const json = (value: unknown) => ({ content: [{ type: "text" as const, text: JSON.stringify(value, null, 2) }] });

server.registerTool(
  "search_endpoints",
  {
    title: "Search Public Data Desk x402 endpoints",
    description:
      "Search the bundled catalog of live Public Data Desk pay-per-call x402 APIs (crypto, DeFi, chain ecosystem, markets; paid in USDC on Base). Filter by free-text query, category, and max price. Returns URLs, prices, categories, descriptions and example query params. No network call is made.",
    inputSchema: {
      query: z.string().optional().describe("Free-text keywords, e.g. 'base tvl', 'funding arbitrage', 'stablecoin'"),
      category: z
        .string()
        .optional()
        .describe(`Category or pack name. Categories: ${listCategories(catalog).join(", ")}`),
      max_price_usdc: z.number().nonnegative().optional().describe("Only endpoints priced at or below this USDC amount per call"),
      limit: z.number().int().min(1).max(200).optional().describe("Max results (default 20, max 200)"),
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  async ({ query, category, max_price_usdc, limit }) => {
    const results = searchEndpoints(catalog, { query, category, max_price_usdc, limit });
    return json({
      provider: catalog.provider,
      network: catalog.network,
      asset: catalog.asset,
      payTo: catalog.payTo,
      total_catalog_endpoints: catalog.total_endpoints,
      categories: catalog.categories,
      count: results.length,
      results,
    });
  },
);

server.registerTool(
  "call_x402_endpoint",
  {
    title: "Call a Public Data Desk x402 endpoint",
    description:
      "Call a Public Data Desk x402 endpoint from the catalog. Only https URLs of catalogued *.onrender.com endpoints are allowed. Without payment_signature the endpoint answers HTTP 402 and this tool returns the decoded PAYMENT-REQUIRED x402 payment requirements so a wallet/x402 client can sign. Pass the base64 signed payload as payment_signature to make the paid call and get the data. Paid calls spend USDC.",
    inputSchema: {
      url: z.string().describe("Full endpoint URL from search_endpoints, e.g. https://btc-mempool-network-intel.onrender.com/v1/mempool-fees"),
      query: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).optional().describe("Optional query parameters"),
      payment_signature: z.string().optional().describe("Optional base64 x402 payment payload, sent as the PAYMENT-SIGNATURE header"),
    },
    annotations: { readOnlyHint: true, openWorldHint: true },
  },
  async ({ url, query, payment_signature }) => json(await callX402Endpoint(catalog, { url, query, payment_signature })),
);

await server.connect(new StdioServerTransport());
