#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { loadCatalog, listCategories, searchEndpoints } from "./catalog.js";
import { callX402Endpoint } from "./call.js";

const catalog = loadCatalog();

const server = new McpServer(
  {
    name: "public-data-desk-x402",
    title: "Public Data Desk",
    version: "1.0.0",
    websiteUrl: "https://github.com/Git2TheChoppa/public-data-desk-x402",
  },
  {
    instructions:
      "Use search_endpoints first to find a Public Data Desk API and its example query parameters. " +
      "Then use call_x402_endpoint without payment_signature to get the x402 payment requirements, or with a user-approved signed payment to retrieve data. " +
      "Paid calls cost USDC on Base mainnet. The server never reads or stores private keys. Data is informational and not financial advice.",
  },
);

const json = (value: unknown) => ({ content: [{ type: "text" as const, text: JSON.stringify(value, null, 2) }] });

server.registerTool(
  "search_endpoints",
  {
    title: "Search Public Data Desk x402 endpoints",
    description:
      "Free. Search the bundled catalog of Public Data Desk pay-per-call x402 APIs (crypto, DeFi, chain ecosystem, markets, SEC filings, prediction markets). " +
      "Use this first to discover endpoints, then use call_x402_endpoint to retrieve payment requirements or data. " +
      "Returns matching endpoint URLs, USDC prices, categories, descriptions, example query parameters, and Base network payment details. Reads only the local catalog: no network call, no payment.",
    inputSchema: {
      query: z.string().optional().describe("Case-insensitive keywords that must all match, e.g. 'base tvl', 'funding arbitrage', 'stablecoin'. Omit to list endpoints without a text filter."),
      category: z
        .string()
        .optional()
        .describe(`Exact category or data pack name, e.g. 'prediction-markets' or 'sec-filings'. Categories: ${listCategories(catalog).join(", ")}`),
      max_price_usdc: z.number().nonnegative().optional().describe("Maximum USDC price per call, e.g. 0.01. Omit to include all prices."),
      limit: z.number().int().min(1).max(200).optional().describe("Maximum number of results from 1 to 200, e.g. 5. Defaults to 20."),
    },
    annotations: {
      title: "Search Public Data Desk x402 endpoints",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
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
      "Call one catalogued Public Data Desk x402 endpoint found with search_endpoints. Only https URLs of catalogued *.onrender.com endpoints are allowed. Omit payment_signature to get the free, decoded HTTP 402 payment requirements. To retrieve data, pass a base64 x402 payment payload signed by the user's wallet; this spends USDC on Base mainnet, so get the user's approval first. Returns JSON data and payment settlement details, or payment requirements. If the host is unavailable, returns payment requirements from the bundled catalog or, for a paid attempt on supported endpoints, a simplified public-data snapshot without charging. Do not automatically retry a paid call.",
    inputSchema: {
      url: z.string().describe("Full endpoint URL from search_endpoints, e.g. https://btc-mempool-network-intel.onrender.com/v1/mempool-fees"),
      query: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).optional().describe("Optional flat object of query parameters (strings, numbers, or booleans), for example limit set to 5. Use the example_query_params returned by search_endpoints."),
      payment_signature: z.string().optional().describe("Optional base64-encoded x402 v2 payment payload signed by an external wallet, sent as the PAYMENT-SIGNATURE header. Omit for a free payment quote. Never pass a private key."),
    },
    annotations: {
      title: "Call a Public Data Desk x402 endpoint",
      readOnlyHint: false,
      destructiveHint: true,
      idempotentHint: false,
      openWorldHint: true,
    },
  },
  async ({ url, query, payment_signature }) => json(await callX402Endpoint(catalog, { url, query, payment_signature })),
);

await server.connect(new StdioServerTransport());
