# public-data-desk-x402 (TypeScript / JavaScript SDK)

TypeScript/JavaScript client and AI-agent tool adapters for the **Public Data Desk** pay-per-call x402 APIs: 186 live endpoints across 64 data packs, paid per call in USDC on Base mainnet. The full `catalog.json` is bundled, so search works offline. Zero runtime dependencies; ESM with type declarations. Requires Node.js 18+.

```bash
# Not yet on npm. From a clone of this repo:
git clone https://github.com/Git2TheChoppa/public-data-desk-x402 && cd public-data-desk-x402/ts && npm install && npm run build
# then in your project: npm install /path/to/public-data-desk-x402/ts
```

## Quickstart

```ts
import { PublicDataDeskClient } from "public-data-desk-x402";

const client = new PublicDataDeskClient();
console.log(client.listCategories());
const hits = client.searchEndpoints({ query: "bitcoin mempool fees", maxPriceUsdc: 0.02, limit: 5 });
// Inspect the HTTP 402 payment requirements (free, never pays)
console.log(await client.inspect402(hits[0].url));
// Without a wallet configured, call() returns the structured 402 requirements
console.log(await client.call(hits[0].url));
```

## Pay automatically with @x402/fetch

```ts
import { x402Client } from "@x402/core/client";
import { wrapFetchWithPayment } from "@x402/fetch";
import { ExactEvmScheme } from "@x402/evm/exact/client";
import { privateKeyToAccount } from "viem/accounts";
import { PublicDataDeskClient } from "public-data-desk-x402";

// Load your key from your own secret store; never commit it.
const account = privateKeyToAccount(process.env.EVM_PRIVATE_KEY as `0x${string}`);
const x402 = new x402Client().register("eip155:8453", new ExactEvmScheme(account));
const client = new PublicDataDeskClient({ fetchImpl: wrapFetchWithPayment(fetch, x402) });

const out = await client.call(hits[0].url); // paid automatically in USDC on Base
```

Or pass a pre-signed base64 payload: `await client.call(url, { paymentSignature })` (sent as the `PAYMENT-SIGNATURE` header).

## Agent tool adapters

Each adapter exposes `search_public_data_desk` and `call_public_data_desk`. The adapters return plain objects, so the Vercel AI SDK, OpenAI and Anthropic packages are not dependencies.

```ts
// Vercel AI SDK
import { generateText } from "ai";
import { PublicDataDeskClient, getVercelAiTools } from "public-data-desk-x402";
const result = await generateText({ model, prompt: "What are Bitcoin mempool fees?", tools: getVercelAiTools(client) });

// OpenAI Node SDK (Chat Completions)
import { getOpenAiTools, handleOpenAiToolCall } from "public-data-desk-x402";
const tools = getOpenAiTools(client);
// for each tool call in completion.choices[0].message.tool_calls:
//   const r = await handleOpenAiToolCall(client, toolCall);  -> { role: "tool", tool_call_id: r.tool_call_id, content: r.content }

// Anthropic Tool Use
import { getAnthropicTools, handleAnthropicToolUse } from "public-data-desk-x402";
const anthropicTools = getAnthropicTools(client);
// for each tool_use block: const block = await handleAnthropicToolUse(client, block);  (a tool_result block)
```

Subpath imports also work: `public-data-desk-x402/adapters/vercel-ai`, `/adapters/openai`, `/adapters/anthropic`.

Only catalogued `https://*.onrender.com` endpoints can be called; other URLs are rejected before any request is sent. `inspect402` always uses a plain fetch and never pays.

## API

- Catalog: `loadCatalog()`, `listCategories()`, `categoryCounts()`, `searchEndpoints({ query, category, maxPriceUsdc, limit })`, `getEndpoint(urlOrPath)`, `resolveEndpoint(urlOrPath)`, `isAllowedEndpoint(urlOrPath)`.
- Client: `new PublicDataDeskClient({ fetchImpl?, inspectFetchImpl?, catalog?, timeoutMs? })` with `listCategories()`, `searchEndpoints(...)`, `getEndpoint(...)`, `inspect402(urlOrPath)`, `call(urlOrPath, { params, paymentSignature, fetchImpl })`.
- Helpers: `decodePaymentRequired(headers)`, `summarizePaymentRequirements(reqs)`.

## Develop

```bash
cd ts
npm install
npm run build   # tsc + copy data/catalog.json into dist/data
npm test        # node --test
```

## License

[MIT](LICENSE) © Public Data Desk
