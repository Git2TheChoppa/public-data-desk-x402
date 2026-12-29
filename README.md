# Public Data Desk x402 APIs

[![Git2TheChoppa/public-data-desk-x402 MCP server](https://glama.ai/mcp/servers/Git2TheChoppa/public-data-desk-x402/badges/score.svg)](https://glama.ai/mcp/servers/Git2TheChoppa/public-data-desk-x402)

**[Run hosted scrapers on Apify](#hosted-apify-actors-instant-run-pay-per-event) · [Set up Cursor or Claude Desktop](#copy-paste-setup) · [Pay per call with x402](#how-x402-works) · [Browse the API directory](https://git2thechoppa.github.io/public-data-desk-x402/)**

**186 live pay-per-call HTTP APIs** across **64 data packs** (24 Render services) for crypto, DeFi, chain-ecosystem, market, and on-chain intelligence — built for developers and autonomous AI agents.

- **Pay per call in USDC on Base mainnet** via the open [x402](https://www.x402.org/) protocol (`exact` scheme, x402 v2).
- **No API keys, no accounts, no subscriptions.** Your wallet signs each payment.
- **Prices:** $0.01 or $0.02 USDC per call.
- **Discovery:** indexed in the [PayAI x402 Bazaar](https://facilitator.payai.network/discovery/resources) · machine-readable [`catalog.json`](catalog.json) · [`llms.txt`](llms.txt).
- **TypeScript / JavaScript SDK** (`ts/`) with Vercel AI SDK, OpenAI and Anthropic tool adapters.
- **MCP server** included ([`mcp/`](mcp/)) so any MCP client can search and call every endpoint.
- **OpenAPI 3.1 spec:** [`openapi.json`](https://git2thechoppa.github.io/public-data-desk-x402/openapi.json) covering all 186 endpoints (402 responses, `PAYMENT-SIGNATURE`, Base USDC pricing).
- **n8n workflows:** ready-to-import templates in [`workflows/n8n/`](workflows/n8n/).
- **ChatGPT Custom GPT Actions:** 30-operation OpenAPI subset [`gpt-actions-openapi.json`](https://git2thechoppa.github.io/public-data-desk-x402/gpt-actions-openapi.json).
- **Postman collection:** all 186 endpoints grouped by category in [`postman-collection.json`](https://git2thechoppa.github.io/public-data-desk-x402/postman-collection.json) (v2.1).
- **Interactive directory:** browse, search and filter all 186 endpoints at **https://git2thechoppa.github.io/public-data-desk-x402/** (with copy-paste curl, TypeScript, Python and MCP snippets for every endpoint).

| | |
| --- | --- |
| Network | `eip155:8453` (Base mainnet) |
| Asset | `0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913` (USDC, 6 decimals) |
| payTo | `0xe079A87621f74467A4b3B8411cEe3a1C536245da` |
| Facilitator | `https://facilitator.payai.network` |
| Live endpoints | 186 |
| Data packs | 64 |

## Hosted Apify Actors (Instant Run, Pay-Per-Event)

Want structured data without installing anything? Run these Public Data Desk Actors directly in your browser on **Apify**, hosted around the clock. Sign in with an Apify account, enter your input, and export the results as JSON, CSV, or Excel, or pull them through the Apify API. **Pay by credit card through Apify — no local setup and no crypto wallet required.**

| Actor | What you get | Price per 1,000 results |
| --- | --- | --- |
| [SEC EDGAR Filings Monitor](https://apify.com/alaska-offgrid/sec-edgar-filings-monitor) | Form 4 insider buys/sells, decoded 8-K events, and 10-K/10-Q filings | $5 / 1k filings |
| [SEC 13F Hedge Fund Holdings](https://apify.com/alaska-offgrid/sec-13f-holdings-tracker) | Institutional buys, sells, and quarter-over-quarter position changes | $3 / 1k holdings |
| [SEC XBRL Financials API](https://apify.com/alaska-offgrid/sec-xbrl-company-fundamentals) | Income statements, balance sheets, and cash flow statements | $5 / 1k fiscal periods |
| [SEC Form D Startup Funding Leads](https://apify.com/alaska-offgrid/sec-form-d-funding-monitor) | Newly filed startup funding rounds, amounts raised, and officer names | $15 / 1k filings |
| [Shopify Product & Price Monitor](https://apify.com/alaska-offgrid/shopify-products-price-monitor) | Product variants, prices, and stock availability | $1.50 / 1k products |
| [Website Email & Contact Scraper](https://apify.com/alaska-offgrid/website-contact-finder) | Bulk B2B emails checked against domain MX records, plus phone numbers and social profiles | $3 / 1k websites |
| [Greenhouse, Lever & Ashby 7-ATS Job Monitor](https://apify.com/alaska-offgrid/career-site-jobs-monitor) | Startup and tech hiring signals across seven applicant tracking systems | $1.50 / 1k jobs |
| [Website to Markdown for AI & RAG](https://apify.com/alaska-offgrid/web-page-to-markdown) | Clean Markdown and text chunks for AI and RAG pipelines | $1 / 1k pages |

Prices are for returned results; a small Actor start fee also applies. Check each Actor's page for current pricing.

**Prefer paying per API call in USDC?** The same Public Data Desk data platform offers 186 crypto, DeFi, market, and on-chain APIs at **$0.01 or $0.02 per call** via [x402](#how-x402-works), with no account required. Search the catalog for free using the [MCP server](#copy-paste-setup).

## Copy-Paste Setup

The MCP server is built from this repository and runs locally over stdio. It requires [Node.js](https://nodejs.org/) 18 or newer and Git. No environment variables are needed to start it.

```bash
git clone https://github.com/Git2TheChoppa/public-data-desk-x402.git
cd public-data-desk-x402/mcp
npm ci
npm run build
```

In either configuration below, replace `/absolute/path/to/public-data-desk-x402` with the absolute path to your clone (run `pwd` in the repository root on macOS/Linux). On Windows, use forward slashes, for example `C:/Users/you/public-data-desk-x402/mcp/dist/src/index.js`. Keep any servers already listed in `mcpServers`.

### Cursor

Create or edit `~/.cursor/mcp.json` for all projects, or `.cursor/mcp.json` for a single project. Then enable **public-data-desk-x402** in Cursor's MCP settings.

```json
{
  "mcpServers": {
    "public-data-desk-x402": {
      "command": "node",
      "args": [
        "/absolute/path/to/public-data-desk-x402/mcp/dist/src/index.js"
      ]
    }
  }
}
```

### Claude Desktop

Open **Settings → Developer → Edit Config** to edit `claude_desktop_config.json`:

- **macOS:** `~/Library/Application Support/Claude/claude_desktop_config.json`
- **Windows:** `%APPDATA%\Claude\claude_desktop_config.json`

```json
{
  "mcpServers": {
    "public-data-desk-x402": {
      "command": "node",
      "args": [
        "/absolute/path/to/public-data-desk-x402/mcp/dist/src/index.js"
      ]
    }
  }
}
```

Save the file and fully quit and reopen Claude Desktop. Ask your assistant to **search Public Data Desk for stablecoin yield APIs under $0.01** to try it. Searching is free; paid calls require a payment signed by your own wallet.

## How x402 works

1. `GET` an endpoint with no payment → the server answers **HTTP 402 Payment Required** with a base64 `PAYMENT-REQUIRED` header describing the accepted payment (amount, asset, network, `payTo`).
2. Your x402 client signs a USDC payment authorization for Base.
3. Retry the same request with the `PAYMENT-SIGNATURE` header → the facilitator verifies and settles, and you get **HTTP 200** plus the JSON data (settlement details come back in the `PAYMENT-RESPONSE` header).

### Inspect a 402 with curl

```bash
curl -i https://btc-mempool-network-intel.onrender.com/v1/mempool-fees
# HTTP/2 402
# payment-required: eyJ4NDAyVmVyc2lvbiI6Miwi...

# Decode the payment requirements:
curl -s -D - -o /dev/null https://btc-mempool-network-intel.onrender.com/v1/mempool-fees | grep -i '^payment-required:' | cut -d' ' -f2 | tr -d '\r' | base64 -d | jq .accepts
```

### TypeScript (`@x402/fetch`)

```bash
npm install @x402/fetch @x402/evm viem
```

```ts
import { x402Client } from "@x402/core/client";
import { wrapFetchWithPayment } from "@x402/fetch";
import { ExactEvmScheme } from "@x402/evm/exact/client";
import { privateKeyToAccount } from "viem/accounts";

// Load your key from your own secret store; never commit it.
const account = privateKeyToAccount(process.env.EVM_PRIVATE_KEY as `0x${string}`);
const client = new x402Client().register("eip155:8453", new ExactEvmScheme(account));
const fetchWithPayment = wrapFetchWithPayment(fetch, client);

const res = await fetchWithPayment("https://rwa-treasuries-intel.onrender.com/v1/kaia-tvl-protocols");
console.log(res.status, await res.json());
```

### Python (`x402`)

```bash
pip install "x402[evm,requests]" eth-account
```

```python
import os, requests
from eth_account import Account
from x402 import x402ClientSync
from x402.http.clients import x402_requests
from x402.mechanisms.evm import EthAccountSigner
from x402.mechanisms.evm.exact.register import register_exact_evm_client

account = Account.from_key(os.environ["EVM_PRIVATE_KEY"])  # your own wallet
client = x402ClientSync()
register_exact_evm_client(client, EthAccountSigner(account))
session = x402_requests(client)

r = session.get("https://btc-mempool-network-intel.onrender.com/v1/mempool-fees", timeout=120)
print(r.status_code, r.json())
```

## Python SDK & agent framework adapters

[`python/`](python/) contains `public-data-desk-x402`, a small Python client with the full `catalog.json` bundled, plus drop-in tools for LangChain / LangGraph, CrewAI and the OpenAI Agents SDK.

```bash
pip install "./python[x402]"   # extras: [x402], [langchain], [crewai], [openai], [dev]
```

```python
import asyncio
from public_data_desk_x402 import PublicDataDeskClient

async def main():
    client = PublicDataDeskClient()
    hits = client.search_endpoints("bitcoin mempool fees", max_price_usdc=0.02, limit=5)
    print(await client.inspect_402(hits[0]["url"]))   # free: decoded 402 payment requirements
    print(await client.call(hits[0]["url"]))          # 402 requirements unless a wallet/signature is configured

asyncio.run(main())
```

Automatic USDC payment with the `x402` package:

```python
import os
from eth_account import Account
from x402 import x402Client
from x402.mechanisms.evm import EthAccountSigner
from x402.mechanisms.evm.exact.register import register_exact_evm_client
from public_data_desk_x402 import PublicDataDeskClient

x402c = x402Client()
register_exact_evm_client(x402c, EthAccountSigner(Account.from_key(os.environ["EVM_PRIVATE_KEY"])))  # your own wallet
client = PublicDataDeskClient(x402_client=x402c)
```

Framework adapters (each exposes `search_public_data_desk` and `call_public_data_desk`):

```python
# LangChain / LangGraph
from public_data_desk_x402.adapters.langchain import get_langchain_tools
tools = get_langchain_tools(client)

# CrewAI
from public_data_desk_x402.adapters.crewai import get_crewai_tools
tools = get_crewai_tools(client)

# OpenAI Agents SDK
from public_data_desk_x402.adapters.openai_agents import get_openai_agent_tools
tools = get_openai_agent_tools(client)
```

Only catalogued `https://*.onrender.com` endpoints can be called; other URLs are rejected before any request is sent.

## TypeScript / JavaScript SDK & agent tool adapters

[`ts/`](ts/) ships `public-data-desk-x402`: a zero-dependency ESM client with bundled `catalog.json`, plus drop-in tool definitions for the **Vercel AI SDK**, **OpenAI Node SDK** and **Anthropic Tool Use**.

```ts
import { PublicDataDeskClient, getVercelAiTools } from "public-data-desk-x402";

const client = new PublicDataDeskClient();            // pass { fetchImpl: wrapFetchWithPayment(fetch, x402) } to pay automatically
client.searchEndpoints({ query: "base tvl", maxPriceUsdc: 0.01, limit: 5 });
await client.inspect402("/v1/btc-network-brief");      // free: decoded PAYMENT-REQUIRED
await client.call("/v1/btc-network-brief");            // without payment: structured 402 requirements

const tools = getVercelAiTools(client);               // search_public_data_desk, call_public_data_desk
// OpenAI:    getOpenAiTools(client)    + handleOpenAiToolCall(client, toolCall)
// Anthropic: getAnthropicTools(client) + handleAnthropicToolUse(client, toolUse)
```

See [`ts/README.md`](ts/README.md) for full usage.

## MCP server

[`mcp/`](mcp/) contains `public-data-desk-x402-mcp`, a lightweight stdio MCP server that bundles `catalog.json`, so discovery needs no network calls. It exposes two tools:

| Tool | Purpose |
| --- | --- |
| `search_endpoints` | Search/filter all live endpoints by `query`, `category`, `max_price_usdc`, `limit`. |
| `call_x402_endpoint` | Call a catalogued endpoint. Without `payment_signature` it returns the decoded HTTP 402 x402 payment requirements; with a base64 `payment_signature` (sent as `PAYMENT-SIGNATURE`) it makes the paid call. Only `https://*.onrender.com` URLs listed in `catalog.json` are allowed. |

See [Copy-Paste Setup](#copy-paste-setup) for Cursor and Claude Desktop configuration.

Test this server from the repository root:

```bash
cat <<'EOF' | node mcp/dist/src/index.js
{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"cli","version":"0"}}}
{"jsonrpc":"2.0","method":"notifications/initialized"}
{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"search_endpoints","arguments":{"query":"stablecoin yields","max_price_usdc":0.01,"limit":5}}}
EOF
```

The MCP server never holds a private key: it returns payment requirements, and your agent or wallet signs them.

### Docker

Build and run the stdio MCP server from the repository root:

```bash
docker build -t public-data-desk-mcp .
docker run -i --rm public-data-desk-mcp
```

### Glama listing

The MCP server is listed on Glama: [Public Data Desk on Glama](https://glama.ai/mcp/servers/Git2TheChoppa/public-data-desk-x402). There you can browse the server's tools, check its quality score, and test it online with the [MCP Inspector](https://glama.ai/mcp/inspector).

[![Git2TheChoppa/public-data-desk-x402 MCP server](https://glama.ai/mcp/servers/Git2TheChoppa/public-data-desk-x402/badges/score.svg)](https://glama.ai/mcp/servers/Git2TheChoppa/public-data-desk-x402)

## Categories

| Category | Description | Endpoints |
| --- | --- | --- |
| `agent-bounties` | AI agent bounties | 1 |
| `base-onchain` | Base on-chain (gas, tokens, wallets) | 3 |
| `bitcoin-network` | Bitcoin network (mempool, fees, hashrate) | 3 |
| `cex-dex-execution` | CEX/DEX spreads & execution | 3 |
| `defi-fundamentals` | DeFi fundamentals (fees, revenue, DEX volume) | 3 |
| `defi-lending` | DeFi lending & liquidity stress | 3 |
| `defi-yields-funding` | DeFi yields & funding arbitrage | 3 |
| `derivatives-microstructure` | Derivatives: open interest, order books, perp DEXs | 6 |
| `dex-token-risk` | DEX token risk & trending | 3 |
| `macro-regime` | Macro & crypto regime | 3 |
| `market-regime-sentiment` | Market sentiment & sector rotation | 3 |
| `network-fees-execution` | Network fees & execution costs (EVM, L2, Solana) | 6 |
| `options-volatility` | Crypto options & volatility | 3 |
| `prediction-markets` | Prediction markets | 4 |
| `rwa-treasuries` | RWA & tokenized treasuries | 3 |
| `sec-filings` | SEC filings | 1 |
| `security-governance` | DeFi security & DAO governance | 3 |
| `stablecoins-flows` | Stablecoins, bridges & chain flows | 3 |
| `staking-restaking` | ETH staking, LSTs & restaking | 6 |
| `token-unlocks` | Token unlocks & emissions | 3 |
| `chain-ecosystem` | Chain ecosystems (TVL, protocols, yields, stablecoins, briefs) | 120 |

## Endpoints

All endpoints are `GET` and return JSON. Prices are per call in USDC on Base. Full descriptions, tags, and example query parameters are in [`catalog.json`](catalog.json).

### AI agent bounties (`agent-bounties`, 1 endpoint)

| Endpoint | Price | Query params | What it returns |
| --- | --- | --- | --- |
| [`GET swarmdesk.onrender.com/v1/x402/tasks/open`](https://swarmdesk.onrender.com/v1/x402/tasks/open) | $0.01 | `limit`, `category`, `minBounty` | Ranked open AI-agent bounties feed on SwarmDesk with normalized USDC payouts, category filters, and instant claim payloads. Use when an autonomous… |

### Base on-chain (gas, tokens, wallets) (`base-onchain`, 3 endpoints)

| Endpoint | Price | Query params | What it returns |
| --- | --- | --- | --- |
| [`GET clearca-base-intel.onrender.com/v1/gas-and-pools`](https://clearca-base-intel.onrender.com/v1/gas-and-pools) | $0.01 | — | Current Base network conditions: latest block, gas price, base and priority fees, top Base WETH/stable DEX pools with WETH/USD prices, liquidity and… |
| [`GET clearca-base-intel.onrender.com/v1/token-check`](https://clearca-base-intel.onrender.com/v1/token-check) | $0.02 | `address` | To vet a Base token before trading or accepting it: live bytecode, ERC-20 metadata, owner/proxy, Sourcify verification, DexScreener… |
| [`GET clearca-base-intel.onrender.com/v1/wallet-profile`](https://clearca-base-intel.onrender.com/v1/wallet-profile) | $0.01 | `address` | A quick live profile of a Base address: ETH, USDC and WETH balances, transaction count, contract vs EOA (incl. EIP-7702 delegation), and Basename/ENS… |

### Bitcoin network (mempool, fees, hashrate) (`bitcoin-network`, 3 endpoints)

| Endpoint | Price | Query params | What it returns |
| --- | --- | --- | --- |
| [`GET btc-mempool-network-intel.onrender.com/v1/btc-network-brief`](https://btc-mempool-network-intel.onrender.com/v1/btc-network-brief) | $0.02 | — | A Bitcoin network call: structured agent brief combining mempool congestion and fees with difficulty retarget and hashrate trend, classifying the fee… |
| [`GET btc-mempool-network-intel.onrender.com/v1/difficulty-hashrate`](https://btc-mempool-network-intel.onrender.com/v1/difficulty-hashrate) | $0.01 | — | Bitcoin difficulty and hashrate: current tip height, difficulty adjustment progress %, estimated retarget % change, remaining blocks and time… |
| [`GET btc-mempool-network-intel.onrender.com/v1/mempool-fees`](https://btc-mempool-network-intel.onrender.com/v1/mempool-fees) | $0.01 | — | Live Bitcoin fees and mempool state: fastest, half-hour, hour, economy and minimum sat/vB fee rates, estimated sats/BTC/USD cost of a standard 140-vB… |

### CEX/DEX spreads & execution (`cex-dex-execution`, 3 endpoints)

| Endpoint | Price | Query params | What it returns |
| --- | --- | --- | --- |
| [`GET cex-dex-spread-intel.onrender.com/v1/cex-dex-spreads`](https://cex-dex-spread-intel.onrender.com/v1/cex-dex-spreads) | $0.01 | — | Live CEX vs DEX price dislocations: for 15 liquid tokens (ETH, BTC, SOL, LINK, UNI, AAVE, ARB, OP, LDO, CRV, SKY, PENDLE, AERO, SUI, AVAX) the CEX… |
| [`GET cex-dex-spread-intel.onrender.com/v1/cross-cex-arb`](https://cex-dex-spread-intel.onrender.com/v1/cross-cex-arb) | $0.01 | — | Live cross-exchange spot arbitrage: per token the bid/ask on Coinbase, Kraken, OKX, Bitstamp and Gemini, the buy-low venue (lowest ask) and sell-high… |
| [`GET cex-dex-spread-intel.onrender.com/v1/execution-venue-brief`](https://cex-dex-spread-intel.onrender.com/v1/execution-venue-brief) | $0.02 | — | To choose where to execute a spot trade: best venue to buy and to sell (CEX vs DEX, before and after assumed fees) per token, CEX-vs-DEX dislocation… |

### DeFi fundamentals (fees, revenue, DEX volume) (`defi-fundamentals`, 3 endpoints)

| Endpoint | Price | Query params | What it returns |
| --- | --- | --- | --- |
| [`GET defi-fees-dex-intel.onrender.com/v1/dex-volume-leaders`](https://defi-fees-dex-intel.onrender.com/v1/dex-volume-leaders) | $0.01 | `limit` | Live DEX spot volume leaders: 24h/7d/30d volume per DEX, market share %, 1d/7d/1m change, momentum, parent-protocol aggregation (e.g. Uniswap… |
| [`GET defi-fees-dex-intel.onrender.com/v1/fee-efficiency-screen`](https://defi-fees-dex-intel.onrender.com/v1/fee-efficiency-screen) | $0.02 | `limit`, `min_tvl_usd` | Use when you want a DeFi valuation / capital-efficiency screen: protocols joined across fees, revenue, TVL, token market cap and DEX volume, ranked… |
| [`GET defi-fees-dex-intel.onrender.com/v1/protocol-revenue`](https://defi-fees-dex-intel.onrender.com/v1/protocol-revenue) | $0.01 | `limit` | Live DeFi protocol fundamentals: 24h/7d/30d fees and protocol revenue per protocol, revenue-to-fee take rate, 1d/7d/1m fee and revenue change, 7d… |

### DeFi lending & liquidity stress (`defi-lending`, 3 endpoints)

| Endpoint | Price | Query params | What it returns |
| --- | --- | --- | --- |
| [`GET defi-lending-liq-intel.onrender.com/v1/borrow-stress-brief`](https://defi-lending-liq-intel.onrender.com/v1/borrow-stress-brief) | $0.02 | — | A DeFi lending stress brief: overall 0-100 lending stress score and level with components, aggregate utilization, borrow-cost spikes, 1d supply APY… |
| [`GET defi-lending-liq-intel.onrender.com/v1/lending-rates-top`](https://defi-lending-liq-intel.onrender.com/v1/lending-rates-top) | $0.01 | — | Current DeFi lending rates: top supply APYs, top and cheapest borrow APYs, net borrow-supply spread, TVL, total supplied/borrowed, available… |
| [`GET defi-lending-liq-intel.onrender.com/v1/utilization-spikes`](https://defi-lending-liq-intel.onrender.com/v1/utilization-spikes) | $0.01 | — | DeFi lending utilization and liquidity risk: pools at high utilization approaching kink / borrow rate-spike thresholds, ranked by utilization % and… |

### DeFi yields & funding arbitrage (`defi-yields-funding`, 3 endpoints)

| Endpoint | Price | Query params | What it returns |
| --- | --- | --- | --- |
| [`GET defi-funding-yield-intel.onrender.com/v1/defi-yields`](https://defi-funding-yield-intel.onrender.com/v1/defi-yields) | $0.01 | `chain`, `limit`, `min_tvl`, `stablecoin_only` | The best live DeFi yields on a chain (default Base): DefiLlama yield pools filtered by chain, minimum TVL, stablecoin-only and project, ranked by APY… |
| [`GET defi-funding-yield-intel.onrender.com/v1/funding-arb`](https://defi-funding-yield-intel.onrender.com/v1/funding-arb) | $0.01 | `limit`, `symbols` | Live perpetual futures funding rates and cross-venue funding-rate arbitrage: normalized 8h and annualized funding APRs across Hyperliquid, dYdX v4… |
| [`GET defi-funding-yield-intel.onrender.com/v1/yield-arb-snapshot`](https://defi-funding-yield-intel.onrender.com/v1/yield-arb-snapshot) | $0.02 | `limit` | Use when you want one combined market snapshot for yield and carry strategies: top Base stablecoin yields, top cross-venue perpetual funding-rate arb… |

### Derivatives: open interest, order books, perp DEXs (`derivatives-microstructure`, 6 endpoints)

| Endpoint | Price | Query params | What it returns |
| --- | --- | --- | --- |
| [`GET crypto-oi-orderbook-intel.onrender.com/v1/market-microstructure`](https://crypto-oi-orderbook-intel.onrender.com/v1/market-microstructure) | $0.02 | `symbol` | Use when you want one combined microstructure read for a crypto perpetual: cross-venue open interest, L2 orderbook depth and imbalance, funding… |
| [`GET crypto-oi-orderbook-intel.onrender.com/v1/oi-leaderboard`](https://crypto-oi-orderbook-intel.onrender.com/v1/oi-leaderboard) | $0.01 | `limit` | Live cross-venue crypto perpetual open interest: open interest (USD), 24h volume (USD), OI/volume ratio, mark/index basis (bps) and funding across… |
| [`GET crypto-oi-orderbook-intel.onrender.com/v1/orderbook-imbalance`](https://crypto-oi-orderbook-intel.onrender.com/v1/orderbook-imbalance) | $0.01 | `symbol` | Live L2 orderbook liquidity and imbalance for a crypto perpetual: bid/ask depth (USD) within 0.1%, 0.5% and 1.0% of mid-price, bid/ask imbalance… |
| [`GET perp-dex-intel.onrender.com/v1/hl-dydx-funding-arb`](https://perp-dex-intel.onrender.com/v1/hl-dydx-funding-arb) | $0.01 | — | Live perp funding arbitrage data: Hyperliquid vs dYdX v4 funding rates (1h, annualized %), open interest (USD), mark/oracle prices and 24h volume for… |
| [`GET perp-dex-intel.onrender.com/v1/perp-dex-brief`](https://perp-dex-intel.onrender.com/v1/perp-dex-brief) | $0.02 | — | A perp DEX market call: structured agent brief combining perp DEX volume leaders and liquidity concentration (HHI + leader share), top cross-DEX… |
| [`GET perp-dex-intel.onrender.com/v1/perp-dex-leaders`](https://perp-dex-intel.onrender.com/v1/perp-dex-leaders) | $0.01 | — | On-chain perp DEX market structure: live top perpetual DEXs by 24h, 7d and 30d volume (USD), market share %, 1d/7d volume momentum %, open interest… |

### DEX token risk & trending (`dex-token-risk`, 3 endpoints)

| Endpoint | Price | Query params | What it returns |
| --- | --- | --- | --- |
| [`GET dex-token-risk-intel.onrender.com/v1/pair-due-diligence`](https://dex-token-risk-intel.onrender.com/v1/pair-due-diligence) | $0.02 | `chain`, `address` | A full token due-diligence report before trading: DexScreener liquidity across the top pairs (TVL, 24h volume, buys/sells, FDV, market cap, pair age… |
| [`GET dex-token-risk-intel.onrender.com/v1/token-security`](https://dex-token-risk-intel.onrender.com/v1/token-security) | $0.01 | `chain`, `address` | A token rug-risk / honeypot check: GoPlus Security contract flags (honeypot, cannot sell all, buy/sell/transfer tax, open source, proxy, mintable… |
| [`GET dex-token-risk-intel.onrender.com/v1/trending-boosts`](https://dex-token-risk-intel.onrender.com/v1/trending-boosts) | $0.01 | `limit` | Currently trending DEX tokens: DexScreener top and latest boosted tokens merged and ranked, enriched with live price, top-pair and total liquidity… |

### Macro & crypto regime (`macro-regime`, 3 endpoints)

| Endpoint | Price | Query params | What it returns |
| --- | --- | --- | --- |
| [`GET macro-crypto-regime-intel.onrender.com/v1/crypto-spot-breadth`](https://macro-crypto-regime-intel.onrender.com/v1/crypto-spot-breadth) | $0.01 | — | Live crypto market breadth across 19 majors (BTC, ETH, SOL, XRP, DOGE, LINK, AAVE, SUI, AVAX, BNB, ADA, LTC, DOT, HYPE, TRX, UNI, NEAR, APT, BCH)… |
| [`GET macro-crypto-regime-intel.onrender.com/v1/macro-regime-snapshot`](https://macro-crypto-regime-intel.onrender.com/v1/macro-regime-snapshot) | $0.02 | — | A unified macro-crypto regime read: US Treasury yields/curve and yield pressure combined with crypto spot breadth and Hyperliquid funding/OI posture… |
| [`GET macro-crypto-regime-intel.onrender.com/v1/treasury-yield-curve`](https://macro-crypto-regime-intel.onrender.com/v1/treasury-yield-curve) | $0.01 | — | Live US Treasury rates and yield-curve analytics: daily par yield curve (1M, 3M, 6M, 1Y, 2Y, 5Y, 10Y, 20Y, 30Y) with latest record date and… |

### Market sentiment & sector rotation (`market-regime-sentiment`, 3 endpoints)

| Endpoint | Price | Query params | What it returns |
| --- | --- | --- | --- |
| [`GET crypto-sentiment-regime-intel.onrender.com/v1/market-regime-brief`](https://crypto-sentiment-regime-intel.onrender.com/v1/market-regime-brief) | $0.02 | — | A crypto market regime call: structured agent brief combining sentiment, dominance, sector rotation and stablecoin/TVL liquidity momentum… |
| [`GET crypto-sentiment-regime-intel.onrender.com/v1/sector-rotation`](https://crypto-sentiment-regime-intel.onrender.com/v1/sector-rotation) | $0.01 | — | Crypto sector rotation: market-cap-weighted 24h and 7d performance of L1, L2, DeFi, AI, Meme and RWA bellwether baskets plus Stablecoins (supply… |
| [`GET crypto-sentiment-regime-intel.onrender.com/v1/sentiment-dominance`](https://crypto-sentiment-regime-intel.onrender.com/v1/sentiment-dominance) | $0.01 | — | Live crypto sentiment and dominance: Fear & Greed index (current value, classification, 7d and 30d deltas and trend, 7d/30d averages, 30d min/max)… |

### Network fees & execution costs (EVM, L2, Solana) (`network-fees-execution`, 6 endpoints)

| Endpoint | Price | Query params | What it returns |
| --- | --- | --- | --- |
| [`GET evm-gas-blob-intel.onrender.com/v1/execution-cost-brief`](https://evm-gas-blob-intel.onrender.com/v1/execution-cost-brief) | $0.02 | — | An execution-cost brief before sending a transaction: combines live Ethereum L1 fees, the blob market and L2 fees (Base, Arbitrum, Optimism, Polygon)… |
| [`GET evm-gas-blob-intel.onrender.com/v1/l1-gas-blobs`](https://evm-gas-blob-intel.onrender.com/v1/l1-gas-blobs) | $0.01 | — | Live Ethereum L1 gas and blob fees: next-block base fee (gwei), priority fee percentiles p10/p25/p50/p75/p90 over the last 10 blocks, eth_gasPrice… |
| [`GET evm-gas-blob-intel.onrender.com/v1/l2-fee-comparison`](https://evm-gas-blob-intel.onrender.com/v1/l2-fee-comparison) | $0.01 | — | To compare L2 transaction costs: live gas price, base fee and priority fee on Base, Arbitrum, Optimism and Polygon, plus estimated USD cost of an ETH… |
| [`GET solana-network-fees-intel.onrender.com/v1/epoch-tps-health`](https://solana-network-fees-intel.onrender.com/v1/epoch-tps-health) | $0.01 | — | Solana network health: epoch, slotIndex, slotsInEpoch, progress %, slots remaining, absolute slot, block height and estimated time remaining in the… |
| [`GET solana-network-fees-intel.onrender.com/v1/priority-fees-jito`](https://solana-network-fees-intel.onrender.com/v1/priority-fees-jito) | $0.01 | — | Live Solana priority fees and Jito tips: getRecentPrioritizationFees percentiles (p25, p50, p75, p90, p99, max, non-zero count, sample size… |
| [`GET solana-network-fees-intel.onrender.com/v1/solana-execution-brief`](https://solana-network-fees-intel.onrender.com/v1/solana-execution-brief) | $0.02 | — | A Solana execution call: structured agent brief combining priority fees, Jito tip floor, TPS and slot-time health, classifying the congestion regime… |

### Crypto options & volatility (`options-volatility`, 3 endpoints)

| Endpoint | Price | Query params | What it returns |
| --- | --- | --- | --- |
| [`GET crypto-options-vol-intel.onrender.com/v1/futures-basis`](https://crypto-options-vol-intel.onrender.com/v1/futures-basis) | $0.01 | `currency` | The live crypto futures basis curve: Deribit dated futures with exact days-to-expiry, mark price, raw basis % vs index, annualized basis APR %, open… |
| [`GET crypto-options-vol-intel.onrender.com/v1/iv-surface`](https://crypto-options-vol-intel.onrender.com/v1/iv-surface) | $0.01 | `currency` | Live crypto implied volatility: Deribit DVOL index with 24h/7d change and range, spot index price, ATM IV term structure across every listed expiry… |
| [`GET crypto-options-vol-intel.onrender.com/v1/options-flow-summary`](https://crypto-options-vol-intel.onrender.com/v1/options-flow-summary) | $0.02 | `currency` | Crypto options positioning: total call vs put open interest and 24h volume, put/call OI and volume ratios, per-expiry breakdown with max pain, top OI… |

### Prediction markets (`prediction-markets`, 4 endpoints)

| Endpoint | Price | Query params | What it returns |
| --- | --- | --- | --- |
| [`GET polyedge-4m8z.onrender.com/v1/movers`](https://polyedge-4m8z.onrender.com/v1/movers) | $0.01 | `limit` | Polymarket 24h biggest probability movers, volume leaders, and volume-spike markets. Use when an agent needs real-time prediction market momentum and… |
| [`GET prediction-odds-arb-intel.onrender.com/v1/cross-venue-arb`](https://prediction-odds-arb-intel.onrender.com/v1/cross-venue-arb) | $0.01 | — | Cross-venue prediction market arbitrage intel: live Polymarket vs Kalshi markets matched by title/entity/keyword similarity and category, with… |
| [`GET prediction-odds-arb-intel.onrender.com/v1/event-consensus-brief`](https://prediction-odds-arb-intel.onrender.com/v1/event-consensus-brief) | $0.02 | — | A prediction market consensus brief across Polymarket and Kalshi: volume-weighted cross-venue consensus probabilities for matched markets, venue… |
| [`GET prediction-odds-arb-intel.onrender.com/v1/high-conviction-movers`](https://prediction-odds-arb-intel.onrender.com/v1/high-conviction-movers) | $0.01 | — | High-volume, high-conviction prediction markets across Polymarket and Kalshi: top markets by 24h volume, high-conviction markets (>80% or <20%)… |

### RWA & tokenized treasuries (`rwa-treasuries`, 3 endpoints)

| Endpoint | Price | Query params | What it returns |
| --- | --- | --- | --- |
| [`GET rwa-treasuries-intel.onrender.com/v1/rwa-allocation-brief`](https://rwa-treasuries-intel.onrender.com/v1/rwa-allocation-brief) | $0.02 | — | An RWA allocation call: structured agent brief combining tokenized RWA AUM inflows/outflows and leaders, tokenized T-bill vs off-chain 3M Treasury… |
| [`GET rwa-treasuries-intel.onrender.com/v1/rwa-tvl-leaders`](https://rwa-treasuries-intel.onrender.com/v1/rwa-tvl-leaders) | $0.01 | — | Live tokenized RWA market structure: top tokenized RWA platforms by active AUM (Securitize / BlackRock BUIDL, Spiko, Franklin Templeton BENJI, Ondo… |
| [`GET rwa-treasuries-intel.onrender.com/v1/tokenized-gold-tbills`](https://rwa-treasuries-intel.onrender.com/v1/tokenized-gold-tbills) | $0.01 | — | Live gold-token and tokenized T-bill pricing: PAXG vs XAUT prices, spread in USD and bps with an arb-watch flag when the spread exceeds 25 bps; USDY… |

### SEC filings (`sec-filings`, 1 endpoint)

| Endpoint | Price | Query params | What it returns |
| --- | --- | --- | --- |
| [`GET filingpulse-api-0s4g.onrender.com/v1/insider/recent`](https://filingpulse-api-0s4g.onrender.com/v1/insider/recent) | $0.01 | `days`, `limit`, `buysOnly` | Live SEC Form 4 insider buys & sells parsed from EDGAR XML with dollar values and executive roles. Use when an agent needs fresh insider trading… |

### DeFi security & DAO governance (`security-governance`, 3 endpoints)

| Endpoint | Price | Query params | What it returns |
| --- | --- | --- | --- |
| [`GET defi-security-gov-intel.onrender.com/v1/active-dao-votes`](https://defi-security-gov-intel.onrender.com/v1/active-dao-votes) | $0.01 | — | Live DAO governance votes from Snapshot across Aave, Arbitrum, Uniswap, Lido, ENS and Optimism: active proposals with title, space, start/end… |
| [`GET defi-security-gov-intel.onrender.com/v1/protocol-risk-brief`](https://defi-security-gov-intel.onrender.com/v1/protocol-risk-brief) | $0.02 | — | A protocol risk brief combining DefiLlama historical hack exposure (all-time / 365d / 90d incidents and losses, last and largest incident… |
| [`GET defi-security-gov-intel.onrender.com/v1/recent-hacks`](https://defi-security-gov-intel.onrender.com/v1/recent-hacks) | $0.01 | — | Recent DeFi hacks and exploits from DefiLlama: incident list with date, protocol, USD lost, chains, classification, technique, target type… |

### Stablecoins, bridges & chain flows (`stablecoins-flows`, 3 endpoints)

| Endpoint | Price | Query params | What it returns |
| --- | --- | --- | --- |
| [`GET stablecoin-chain-flow-intel.onrender.com/v1/bridge-flows`](https://stablecoin-chain-flow-intel.onrender.com/v1/bridge-flows) | $0.01 | `limit` | Live cross-chain bridge flows: 24h/7d/30d bridge volume per bridge and in total, volume momentum, per-chain bridge volume breakdown, and chain net… |
| [`GET stablecoin-chain-flow-intel.onrender.com/v1/chain-capital-rotation`](https://stablecoin-chain-flow-intel.onrender.com/v1/chain-capital-rotation) | $0.02 | `limit` | Use when you want a ranked capital rotation report across L1s/L2s (Base, Ethereum, Arbitrum, Solana, Optimism, ...): chain TVL, stablecoin market cap… |
| [`GET stablecoin-chain-flow-intel.onrender.com/v1/stablecoin-peg-risk`](https://stablecoin-chain-flow-intel.onrender.com/v1/stablecoin-peg-risk) | $0.01 | `limit`, `min_mcap_usd` | Live stablecoin depeg risk: price vs peg deviation in bps (USD pegs and non-USD fiat pegs via FX reference rates), peg status, 1d/7d/30d circulating… |

### ETH staking, LSTs & restaking (`staking-restaking`, 6 endpoints)

| Endpoint | Price | Query params | What it returns |
| --- | --- | --- | --- |
| [`GET eth-staking-lst-intel.onrender.com/v1/eth-staking-brief`](https://eth-staking-lst-intel.onrender.com/v1/eth-staking-brief) | $0.02 | — | An Ethereum staking call: structured agent brief combining LST peg dislocations (secondary-market discount/premium > 15 bps flagged as arb watch)… |
| [`GET eth-staking-lst-intel.onrender.com/v1/lst-pegs-yields`](https://eth-staking-lst-intel.onrender.com/v1/lst-pegs-yields) | $0.01 | — | Live Ethereum LST pegs and staking yields: USD prices and market ratio vs ETH for stETH, wstETH, rETH, cbETH, weETH, mETH and sfrxETH; canonical… |
| [`GET eth-staking-lst-intel.onrender.com/v1/staking-share-flows`](https://eth-staking-lst-intel.onrender.com/v1/staking-share-flows) | $0.01 | — | Ethereum liquid staking / restaking market structure: TVL (USD) and estimated ETH staked, 1d/7d/30d TVL change and 7d/30d ETH-denominated flows, and… |
| [`GET restaking-lrt-intel.onrender.com/v1/lrt-pegs-yields`](https://restaking-lrt-intel.onrender.com/v1/lrt-pegs-yields) | $0.01 | — | Live LRT pegs and yields: USD prices and market ratio vs ETH for weETH, ezETH, rsETH, pufETH and rswETH; canonical on-chain redemption rates… |
| [`GET restaking-lrt-intel.onrender.com/v1/restaking-risk-brief`](https://restaking-lrt-intel.onrender.com/v1/restaking-risk-brief) | $0.02 | — | A restaking risk call: structured agent brief flagging LRT depeg opportunities (discount/premium > 20 bps vs canonical redemption rate), LRT yield… |
| [`GET restaking-lrt-intel.onrender.com/v1/restaking-tvl-share`](https://restaking-lrt-intel.onrender.com/v1/restaking-tvl-share) | $0.01 | — | DeFi restaking market structure: live TVL (USD), 1d/7d growth, chain breakdown and market share for base restaking protocols (EigenLayer, Symbiotic… |

### Token unlocks & emissions (`token-unlocks`, 3 endpoints)

| Endpoint | Price | Query params | What it returns |
| --- | --- | --- | --- |
| [`GET token-unlocks-emissions-intel.onrender.com/v1/fdv-overhang-screener`](https://token-unlocks-emissions-intel.onrender.com/v1/fdv-overhang-screener) | $0.01 | — | To screen tokens for FDV overhang and emission inflation: tokens ranked by FDV-to-circulating-market-cap ratio, with circulating and fully diluted… |
| [`GET token-unlocks-emissions-intel.onrender.com/v1/unlock-shock-brief`](https://token-unlocks-emissions-intel.onrender.com/v1/unlock-shock-brief) | $0.02 | — | An unlock supply-shock brief: scheduled unlock USD vs 24h trading volume (days of volume to absorb), unlock % of circulating supply, next and largest… |
| [`GET token-unlocks-emissions-intel.onrender.com/v1/upcoming-unlocks`](https://token-unlocks-emissions-intel.onrender.com/v1/upcoming-unlocks) | $0.01 | — | Upcoming crypto token unlocks and emissions: vesting cliffs, recurring cliffs and linear emissions over the next 7/30/90 days from DeFiLlama unlock… |

### Chain ecosystems (TVL, protocols, yields, stablecoins, briefs) (`chain-ecosystem`, 120 endpoints)

| Endpoint | Price | Query params | What it returns |
| --- | --- | --- | --- |
| [`GET crypto-options-vol-intel.onrender.com/v1/algorand-ecosystem-brief`](https://crypto-options-vol-intel.onrender.com/v1/algorand-ecosystem-brief) | $0.02 | — | An Algorand ecosystem call: structured agent brief combining the Algorand capital-flow signal (inflows / outflows / neutral), TVL rank, top protocols… |
| [`GET crypto-options-vol-intel.onrender.com/v1/algorand-tvl-protocols`](https://crypto-options-vol-intel.onrender.com/v1/algorand-tvl-protocols) | $0.01 | — | Algorand ecosystem size and structure: live Algorand chain TVL, global TVL rank and share of all DeFi TVL (DefiLlama chains); top Algorand DeFi… |
| [`GET crypto-options-vol-intel.onrender.com/v1/algorand-yields-stablecoins`](https://crypto-options-vol-intel.onrender.com/v1/algorand-yields-stablecoins) | $0.01 | — | Algorand stablecoin flows and yields: live Algorand stablecoin supply breakdown (USDC, USDT, EURQ, STBL, EURS, WAD, EURE, EURD and others) with total… |
| [`GET crypto-sentiment-regime-intel.onrender.com/v1/aptos-ecosystem-brief`](https://crypto-sentiment-regime-intel.onrender.com/v1/aptos-ecosystem-brief) | $0.02 | — | An Aptos ecosystem call: structured agent brief combining the Aptos capital-flow signal (inflows / outflows / neutral), TVL rank, top protocols and… |
| [`GET crypto-sentiment-regime-intel.onrender.com/v1/aptos-tvl-protocols`](https://crypto-sentiment-regime-intel.onrender.com/v1/aptos-tvl-protocols) | $0.01 | — | Aptos ecosystem size and structure: live Aptos chain TVL, global TVL rank and share of all DeFi TVL (DefiLlama chains); top Aptos DeFi protocols by… |
| [`GET crypto-sentiment-regime-intel.onrender.com/v1/aptos-yields-stablecoins`](https://crypto-sentiment-regime-intel.onrender.com/v1/aptos-yields-stablecoins) | $0.01 | — | Aptos stablecoin flows and yields: live Aptos stablecoin supply breakdown (USDT, USDC, USD1, USDCBL, MOD, frxUSD) with total supply, 1d/7d/30d… |
| [`GET stablecoin-chain-flow-intel.onrender.com/v1/arbitrum-ecosystem-brief`](https://stablecoin-chain-flow-intel.onrender.com/v1/arbitrum-ecosystem-brief) | $0.02 | — | An Arbitrum ecosystem call: structured agent brief combining the Arbitrum capital-flow signal (inflows / outflows / neutral), TVL rank, top protocols… |
| [`GET stablecoin-chain-flow-intel.onrender.com/v1/arbitrum-tvl-protocols`](https://stablecoin-chain-flow-intel.onrender.com/v1/arbitrum-tvl-protocols) | $0.01 | — | Arbitrum ecosystem size and structure: live Arbitrum chain TVL, global TVL rank and share of all DeFi TVL (DefiLlama chains); top Arbitrum DeFi… |
| [`GET stablecoin-chain-flow-intel.onrender.com/v1/arbitrum-yields-stablecoins`](https://stablecoin-chain-flow-intel.onrender.com/v1/arbitrum-yields-stablecoins) | $0.01 | — | Arbitrum stablecoin flows and yields: live Arbitrum stablecoin supply breakdown (USDC, USDT, DAI, USDe and others) with total supply, 1d/7d/30d… |
| [`GET defi-lending-liq-intel.onrender.com/v1/avalanche-ecosystem-brief`](https://defi-lending-liq-intel.onrender.com/v1/avalanche-ecosystem-brief) | $0.02 | — | An Avalanche ecosystem call: structured agent brief combining the Avalanche capital-flow signal (inflows / outflows / neutral), TVL rank, top… |
| [`GET defi-lending-liq-intel.onrender.com/v1/avalanche-tvl-protocols`](https://defi-lending-liq-intel.onrender.com/v1/avalanche-tvl-protocols) | $0.01 | — | Avalanche ecosystem size and structure: live Avalanche chain TVL, global TVL rank and share of all DeFi TVL (DefiLlama chains); top Avalanche DeFi… |
| [`GET defi-lending-liq-intel.onrender.com/v1/avalanche-yields-stablecoins`](https://defi-lending-liq-intel.onrender.com/v1/avalanche-yields-stablecoins) | $0.01 | — | Avalanche stablecoin flows and yields: live Avalanche stablecoin supply breakdown (USDe, USDT, USDC, avUSD, USP, DAI, AUSD, GHO, EURC and others)… |
| [`GET clearca-base-intel.onrender.com/v1/base-ecosystem-brief`](https://clearca-base-intel.onrender.com/v1/base-ecosystem-brief) | $0.02 | — | A Base ecosystem call: structured agent brief combining Base TVL rank and top protocols, stablecoin supply and capital-flow signal, top Base yield… |
| [`GET clearca-base-intel.onrender.com/v1/base-tvl-protocols`](https://clearca-base-intel.onrender.com/v1/base-tvl-protocols) | $0.01 | — | Base ecosystem size and structure: live Base chain TVL, global TVL rank and share of all DeFi TVL; top Base DeFi protocols by Base TVL with category… |
| [`GET clearca-base-intel.onrender.com/v1/base-yields-stablecoins`](https://clearca-base-intel.onrender.com/v1/base-yields-stablecoins) | $0.01 | — | Base stablecoin flows and yields: live Base stablecoin supply breakdown (USDC, USDbC, DAI, EURC, USDT, USDe and others) with total supply, 1d/7d/30d… |
| [`GET crypto-oi-orderbook-intel.onrender.com/v1/berachain-ecosystem-brief`](https://crypto-oi-orderbook-intel.onrender.com/v1/berachain-ecosystem-brief) | $0.02 | — | A Berachain ecosystem call: structured agent brief combining the Berachain capital-flow signal (inflows / outflows / neutral), TVL rank, top… |
| [`GET crypto-oi-orderbook-intel.onrender.com/v1/berachain-tvl-protocols`](https://crypto-oi-orderbook-intel.onrender.com/v1/berachain-tvl-protocols) | $0.01 | — | Berachain ecosystem size and structure: live Berachain chain TVL, global TVL rank and share of all DeFi TVL (DefiLlama chains); top Berachain DeFi… |
| [`GET crypto-oi-orderbook-intel.onrender.com/v1/berachain-yields-stablecoins`](https://crypto-oi-orderbook-intel.onrender.com/v1/berachain-yields-stablecoins) | $0.01 | — | Berachain stablecoin flows and yields: live Berachain stablecoin supply breakdown (HONEY, USDC, USDT, USDe, USDA and others) with total supply… |
| [`GET clearca-base-intel.onrender.com/v1/blast-ecosystem-brief`](https://clearca-base-intel.onrender.com/v1/blast-ecosystem-brief) | $0.02 | — | A Blast ecosystem call: structured agent brief combining the Blast capital-flow signal (inflows / outflows / neutral), TVL rank, top protocols and… |
| [`GET clearca-base-intel.onrender.com/v1/blast-tvl-protocols`](https://clearca-base-intel.onrender.com/v1/blast-tvl-protocols) | $0.01 | — | Blast ecosystem size and structure: live Blast chain TVL, global TVL rank and share of all DeFi TVL (DefiLlama chains); top Blast DeFi protocols by… |
| [`GET clearca-base-intel.onrender.com/v1/blast-yields-stablecoins`](https://clearca-base-intel.onrender.com/v1/blast-yields-stablecoins) | $0.01 | — | Blast stablecoin flows and yields: live Blast stablecoin supply breakdown (USDB, USDC, USDT, USDe, frxUSD and others) with total supply, 1d/7d/30d… |
| [`GET defi-fees-dex-intel.onrender.com/v1/bsc-ecosystem-brief`](https://defi-fees-dex-intel.onrender.com/v1/bsc-ecosystem-brief) | $0.02 | — | A BNB Smart Chain (BSC) ecosystem call: structured agent brief combining the BSC capital-flow signal (inflows / outflows / neutral), TVL rank, top… |
| [`GET defi-fees-dex-intel.onrender.com/v1/bsc-tvl-protocols`](https://defi-fees-dex-intel.onrender.com/v1/bsc-tvl-protocols) | $0.01 | — | BNB Smart Chain (BSC) ecosystem size and structure: live BSC chain TVL, global TVL rank and share of all DeFi TVL (DefiLlama chains); top BSC DeFi… |
| [`GET defi-fees-dex-intel.onrender.com/v1/bsc-yields-stablecoins`](https://defi-fees-dex-intel.onrender.com/v1/bsc-yields-stablecoins) | $0.01 | — | BSC stablecoin flows and yields: live BSC stablecoin supply breakdown (USDT, USDC, U, USD1, USDX, BUSD, FDUSD, DAI, USDD and others) with total… |
| [`GET defi-funding-yield-intel.onrender.com/v1/cardano-ecosystem-brief`](https://defi-funding-yield-intel.onrender.com/v1/cardano-ecosystem-brief) | $0.02 | — | A Cardano ecosystem call: structured agent brief combining the Cardano capital-flow signal (inflows / outflows / neutral), TVL rank, top protocols… |
| [`GET defi-funding-yield-intel.onrender.com/v1/cardano-tvl-protocols`](https://defi-funding-yield-intel.onrender.com/v1/cardano-tvl-protocols) | $0.01 | — | Cardano ecosystem size and structure: live Cardano chain TVL, global TVL rank and share of all DeFi TVL (DefiLlama chains); top Cardano DeFi… |
| [`GET defi-funding-yield-intel.onrender.com/v1/cardano-yields-stablecoins`](https://defi-funding-yield-intel.onrender.com/v1/cardano-yields-stablecoins) | $0.01 | — | Cardano stablecoin flows and yields: live Cardano stablecoin supply breakdown (USDM, DJED, iUSD, USDA, USDrf, USDC and others) with total supply… |
| [`GET restaking-lrt-intel.onrender.com/v1/celo-ecosystem-brief`](https://restaking-lrt-intel.onrender.com/v1/celo-ecosystem-brief) | $0.02 | — | A Celo ecosystem call: structured agent brief combining the Celo capital-flow signal (inflows / outflows / neutral), TVL rank, top protocols and… |
| [`GET restaking-lrt-intel.onrender.com/v1/celo-tvl-protocols`](https://restaking-lrt-intel.onrender.com/v1/celo-tvl-protocols) | $0.01 | — | Celo ecosystem size and structure: live Celo chain TVL, global TVL rank and share of all DeFi TVL (DefiLlama chains); top Celo DeFi protocols by Celo… |
| [`GET restaking-lrt-intel.onrender.com/v1/celo-yields-stablecoins`](https://restaking-lrt-intel.onrender.com/v1/celo-yields-stablecoins) | $0.01 | — | Celo stablecoin flows and yields: live Celo stablecoin supply breakdown (USDT, USDC, USDm/cUSD, EURm/cEUR, BRLA and Mento FX stables) with total… |
| [`GET eth-staking-lst-intel.onrender.com/v1/cronos-ecosystem-brief`](https://eth-staking-lst-intel.onrender.com/v1/cronos-ecosystem-brief) | $0.02 | — | A Cronos ecosystem call: structured agent brief combining the Cronos capital-flow signal (inflows / outflows / neutral), TVL rank, top protocols and… |
| [`GET eth-staking-lst-intel.onrender.com/v1/cronos-tvl-protocols`](https://eth-staking-lst-intel.onrender.com/v1/cronos-tvl-protocols) | $0.01 | — | Cronos ecosystem size and structure: live Cronos chain TVL, global TVL rank and share of all DeFi TVL (DefiLlama chains); top Cronos DeFi protocols… |
| [`GET eth-staking-lst-intel.onrender.com/v1/cronos-yields-stablecoins`](https://eth-staking-lst-intel.onrender.com/v1/cronos-yields-stablecoins) | $0.01 | — | Cronos stablecoin flows and yields: live Cronos stablecoin supply breakdown (USDC, EURC, USC, DAI and others) with total supply, 1d/7d/30d change… |
| [`GET eth-staking-lst-intel.onrender.com/v1/ethereum-ecosystem-brief`](https://eth-staking-lst-intel.onrender.com/v1/ethereum-ecosystem-brief) | $0.02 | — | An Ethereum ecosystem call: structured agent brief combining the Ethereum capital-flow signal (inflows / outflows / neutral), TVL rank, top protocols… |
| [`GET eth-staking-lst-intel.onrender.com/v1/ethereum-tvl-protocols`](https://eth-staking-lst-intel.onrender.com/v1/ethereum-tvl-protocols) | $0.01 | — | Ethereum ecosystem size and structure: live Ethereum chain TVL, global TVL rank and share of all DeFi TVL (DefiLlama chains); top Ethereum DeFi… |
| [`GET eth-staking-lst-intel.onrender.com/v1/ethereum-yields-stablecoins`](https://eth-staking-lst-intel.onrender.com/v1/ethereum-yields-stablecoins) | $0.01 | — | Ethereum stablecoin flows and yields: live Ethereum stablecoin supply breakdown (USDT, USDC, USDe, USDS, DAI, PYUSD, RLUSD, FRAX and others) with… |
| [`GET defi-security-gov-intel.onrender.com/v1/fantom-ecosystem-brief`](https://defi-security-gov-intel.onrender.com/v1/fantom-ecosystem-brief) | $0.02 | — | A Fantom ecosystem call: structured agent brief combining the Fantom capital-flow signal (inflows / outflows / neutral), TVL rank, top protocols and… |
| [`GET defi-security-gov-intel.onrender.com/v1/fantom-tvl-protocols`](https://defi-security-gov-intel.onrender.com/v1/fantom-tvl-protocols) | $0.01 | — | Fantom ecosystem size and structure: live Fantom chain TVL, global TVL rank and share of all DeFi TVL (DefiLlama chains); top Fantom DeFi protocols… |
| [`GET defi-security-gov-intel.onrender.com/v1/fantom-yields-stablecoins`](https://defi-security-gov-intel.onrender.com/v1/fantom-yields-stablecoins) | $0.01 | — | Fantom stablecoin flows and yields: live Fantom stablecoin supply breakdown (FUSD, FRAX, USDC, TOR, USDT, DAI and others) with total supply… |
| [`GET btc-mempool-network-intel.onrender.com/v1/flare-ecosystem-brief`](https://btc-mempool-network-intel.onrender.com/v1/flare-ecosystem-brief) | $0.02 | — | A Flare ecosystem call: structured agent brief combining the Flare capital-flow signal (inflows / outflows / neutral), TVL rank, top protocols and… |
| [`GET btc-mempool-network-intel.onrender.com/v1/flare-tvl-protocols`](https://btc-mempool-network-intel.onrender.com/v1/flare-tvl-protocols) | $0.01 | — | Flare ecosystem size and structure: live Flare chain TVL, global TVL rank and share of all DeFi TVL (DefiLlama chains); top Flare DeFi protocols by… |
| [`GET btc-mempool-network-intel.onrender.com/v1/flare-yields-stablecoins`](https://btc-mempool-network-intel.onrender.com/v1/flare-yields-stablecoins) | $0.01 | — | Flare stablecoin flows and yields: live Flare stablecoin supply breakdown (USDT, USDX, USDC and others) with total supply, 1d/7d/30d change… |
| [`GET rwa-treasuries-intel.onrender.com/v1/gnosis-ecosystem-brief`](https://rwa-treasuries-intel.onrender.com/v1/gnosis-ecosystem-brief) | $0.02 | — | A Gnosis Chain ecosystem call: structured agent brief combining the Gnosis capital-flow signal (inflows / outflows / neutral), TVL rank, top… |
| [`GET rwa-treasuries-intel.onrender.com/v1/gnosis-tvl-protocols`](https://rwa-treasuries-intel.onrender.com/v1/gnosis-tvl-protocols) | $0.01 | — | Gnosis Chain ecosystem size and structure: live Gnosis chain TVL, global TVL rank and share of all DeFi TVL (DefiLlama chains); top Gnosis DeFi… |
| [`GET rwa-treasuries-intel.onrender.com/v1/gnosis-yields-stablecoins`](https://rwa-treasuries-intel.onrender.com/v1/gnosis-yields-stablecoins) | $0.01 | — | Gnosis stablecoin flows and yields: live Gnosis stablecoin supply breakdown (USDS, EURe, USDC, USDT, ZCHF, BREAD, DAI and others) with total supply… |
| [`GET dex-token-risk-intel.onrender.com/v1/hedera-ecosystem-brief`](https://dex-token-risk-intel.onrender.com/v1/hedera-ecosystem-brief) | $0.02 | — | A Hedera ecosystem call: structured agent brief combining the Hedera capital-flow signal (inflows / outflows / neutral), TVL rank, top protocols and… |
| [`GET dex-token-risk-intel.onrender.com/v1/hedera-tvl-protocols`](https://dex-token-risk-intel.onrender.com/v1/hedera-tvl-protocols) | $0.01 | — | Hedera ecosystem size and structure: live Hedera chain TVL, global TVL rank and share of all DeFi TVL (DefiLlama chains); top Hedera DeFi protocols… |
| [`GET dex-token-risk-intel.onrender.com/v1/hedera-yields-stablecoins`](https://dex-token-risk-intel.onrender.com/v1/hedera-yields-stablecoins) | $0.01 | — | Hedera stablecoin flows and yields: live Hedera stablecoin supply breakdown (USDC, USDT, XSGD, AUDD, HCHF and others) with total supply, 1d/7d/30d… |
| [`GET perp-dex-intel.onrender.com/v1/hyperliquid-ecosystem-brief`](https://perp-dex-intel.onrender.com/v1/hyperliquid-ecosystem-brief) | $0.02 | — | A Hyperliquid ecosystem call: structured agent brief combining the Hyperliquid capital-flow signal (inflows / outflows / neutral), TVL rank, top… |
| [`GET perp-dex-intel.onrender.com/v1/hyperliquid-tvl-protocols`](https://perp-dex-intel.onrender.com/v1/hyperliquid-tvl-protocols) | $0.01 | — | Hyperliquid ecosystem size and structure: live Hyperliquid L1 chain TVL, global TVL rank and share of all DeFi TVL (DefiLlama chains); top… |
| [`GET perp-dex-intel.onrender.com/v1/hyperliquid-yields-stablecoins`](https://perp-dex-intel.onrender.com/v1/hyperliquid-yields-stablecoins) | $0.01 | — | Hyperliquid stablecoin flows and yields: live Hyperliquid stablecoin supply breakdown (USDC, USDT, USDe, feUSD, USDH and others) with total supply… |
| [`GET macro-crypto-regime-intel.onrender.com/v1/injective-ecosystem-brief`](https://macro-crypto-regime-intel.onrender.com/v1/injective-ecosystem-brief) | $0.02 | — | An Injective ecosystem call: structured agent brief combining the Injective capital-flow signal (inflows / outflows / neutral), TVL rank, top… |
| [`GET macro-crypto-regime-intel.onrender.com/v1/injective-tvl-protocols`](https://macro-crypto-regime-intel.onrender.com/v1/injective-tvl-protocols) | $0.01 | — | Injective ecosystem size and structure: live Injective chain TVL, global TVL rank and share of all DeFi TVL (DefiLlama chains); top Injective DeFi… |
| [`GET macro-crypto-regime-intel.onrender.com/v1/injective-yields-stablecoins`](https://macro-crypto-regime-intel.onrender.com/v1/injective-yields-stablecoins) | $0.01 | — | Injective stablecoin flows and yields: live Injective stablecoin supply breakdown (USDC, USDT, BNUSD, AUSD and others) with total supply, 1d/7d/30d… |
| [`GET evm-gas-blob-intel.onrender.com/v1/ink-ecosystem-brief`](https://evm-gas-blob-intel.onrender.com/v1/ink-ecosystem-brief) | $0.02 | — | An Ink ecosystem call: structured agent brief combining the Ink capital-flow signal (inflows / outflows / neutral), TVL rank, top protocols and… |
| [`GET evm-gas-blob-intel.onrender.com/v1/ink-tvl-protocols`](https://evm-gas-blob-intel.onrender.com/v1/ink-tvl-protocols) | $0.01 | — | Ink ecosystem size and structure: live Ink chain TVL, global TVL rank and share of all DeFi TVL (DefiLlama chains); top Ink DeFi protocols by Ink TVL… |
| [`GET evm-gas-blob-intel.onrender.com/v1/ink-yields-stablecoins`](https://evm-gas-blob-intel.onrender.com/v1/ink-yields-stablecoins) | $0.01 | — | Ink stablecoin flows and yields: live Ink stablecoin supply breakdown (USDe, USDT, USDC, USDG, PYUSD, GHO and others) with total supply, 1d/7d/30d… |
| [`GET rwa-treasuries-intel.onrender.com/v1/kaia-ecosystem-brief`](https://rwa-treasuries-intel.onrender.com/v1/kaia-ecosystem-brief) | $0.02 | — | A Kaia ecosystem call: structured agent brief combining the Kaia capital-flow signal (inflows / outflows / neutral), TVL rank, top protocols and… |
| [`GET rwa-treasuries-intel.onrender.com/v1/kaia-tvl-protocols`](https://rwa-treasuries-intel.onrender.com/v1/kaia-tvl-protocols) | $0.01 | — | Kaia ecosystem size and structure: live Kaia chain TVL, global TVL rank and share of all DeFi TVL (DefiLlama chains); top Kaia DeFi protocols by Kaia… |
| [`GET rwa-treasuries-intel.onrender.com/v1/kaia-yields-stablecoins`](https://rwa-treasuries-intel.onrender.com/v1/kaia-yields-stablecoins) | $0.01 | — | Kaia stablecoin flows and yields: live Kaia stablecoin supply breakdown (USDT, DAI, USDA, USDC, JPYC and others) with total supply, 1d/7d/30d change… |
| [`GET crypto-options-vol-intel.onrender.com/v1/linea-ecosystem-brief`](https://crypto-options-vol-intel.onrender.com/v1/linea-ecosystem-brief) | $0.02 | — | A Linea ecosystem call: structured agent brief combining the Linea capital-flow signal (inflows / outflows / neutral), TVL rank, top protocols and… |
| [`GET crypto-options-vol-intel.onrender.com/v1/linea-tvl-protocols`](https://crypto-options-vol-intel.onrender.com/v1/linea-tvl-protocols) | $0.01 | — | Linea ecosystem size and structure: live Linea chain TVL, global TVL rank and share of all DeFi TVL (DefiLlama chains); top Linea DeFi protocols by… |
| [`GET crypto-options-vol-intel.onrender.com/v1/linea-yields-stablecoins`](https://crypto-options-vol-intel.onrender.com/v1/linea-yields-stablecoins) | $0.01 | — | Linea stablecoin flows and yields: live Linea stablecoin supply breakdown (USDC, USDT, MUSD, DAI, USDe, USDL and others) with total supply, 1d/7d/30d… |
| [`GET prediction-odds-arb-intel.onrender.com/v1/mantle-ecosystem-brief`](https://prediction-odds-arb-intel.onrender.com/v1/mantle-ecosystem-brief) | $0.02 | — | A Mantle ecosystem call: structured agent brief combining the Mantle capital-flow signal (inflows / outflows / neutral), TVL rank, top protocols and… |
| [`GET prediction-odds-arb-intel.onrender.com/v1/mantle-tvl-protocols`](https://prediction-odds-arb-intel.onrender.com/v1/mantle-tvl-protocols) | $0.01 | — | Mantle ecosystem size and structure: live Mantle chain TVL, global TVL rank and share of all DeFi TVL (DefiLlama chains); top Mantle DeFi protocols… |
| [`GET prediction-odds-arb-intel.onrender.com/v1/mantle-yields-stablecoins`](https://prediction-odds-arb-intel.onrender.com/v1/mantle-yields-stablecoins) | $0.01 | — | Mantle stablecoin flows and yields: live Mantle stablecoin supply breakdown (USDT, USDe, USDC, AUSD and others) with total supply, 1d/7d/30d change… |
| [`GET prediction-odds-arb-intel.onrender.com/v1/mode-ecosystem-brief`](https://prediction-odds-arb-intel.onrender.com/v1/mode-ecosystem-brief) | $0.02 | — | A Mode ecosystem call: structured agent brief combining the Mode capital-flow signal (inflows / outflows / neutral), TVL rank, top protocols and… |
| [`GET prediction-odds-arb-intel.onrender.com/v1/mode-tvl-protocols`](https://prediction-odds-arb-intel.onrender.com/v1/mode-tvl-protocols) | $0.01 | — | Mode ecosystem size and structure: live Mode chain TVL, global TVL rank and share of all DeFi TVL (DefiLlama chains); top Mode DeFi protocols by Mode… |
| [`GET prediction-odds-arb-intel.onrender.com/v1/mode-yields-stablecoins`](https://prediction-odds-arb-intel.onrender.com/v1/mode-yields-stablecoins) | $0.01 | — | Mode stablecoin flows and yields: live Mode stablecoin supply breakdown (USDC, USDT, USDe, USDA, FRXUSD and others) with total supply, 1d/7d/30d… |
| [`GET defi-lending-liq-intel.onrender.com/v1/monad-ecosystem-brief`](https://defi-lending-liq-intel.onrender.com/v1/monad-ecosystem-brief) | $0.02 | — | A Monad ecosystem call: structured agent brief combining the Monad capital-flow signal (inflows / outflows / neutral), TVL rank, top protocols and… |
| [`GET defi-lending-liq-intel.onrender.com/v1/monad-tvl-protocols`](https://defi-lending-liq-intel.onrender.com/v1/monad-tvl-protocols) | $0.01 | — | Monad ecosystem size and structure: live Monad chain TVL, global TVL rank and share of all DeFi TVL (DefiLlama chains); top Monad DeFi protocols by… |
| [`GET defi-lending-liq-intel.onrender.com/v1/monad-yields-stablecoins`](https://defi-lending-liq-intel.onrender.com/v1/monad-yields-stablecoins) | $0.01 | — | Monad stablecoin flows and yields: live Monad stablecoin supply breakdown (USDC, USDe, rwaUSDi, M, MUSD, AUSD, USDT and others) with total supply… |
| [`GET crypto-oi-orderbook-intel.onrender.com/v1/near-ecosystem-brief`](https://crypto-oi-orderbook-intel.onrender.com/v1/near-ecosystem-brief) | $0.02 | — | A Near ecosystem call: structured agent brief combining the Near capital-flow signal (inflows / outflows / neutral), TVL rank, top protocols and… |
| [`GET crypto-oi-orderbook-intel.onrender.com/v1/near-tvl-protocols`](https://crypto-oi-orderbook-intel.onrender.com/v1/near-tvl-protocols) | $0.01 | — | Near ecosystem size and structure: live Near chain TVL, global TVL rank and share of all DeFi TVL (DefiLlama chains); top Near DeFi protocols by Near… |
| [`GET crypto-oi-orderbook-intel.onrender.com/v1/near-yields-stablecoins`](https://crypto-oi-orderbook-intel.onrender.com/v1/near-yields-stablecoins) | $0.01 | — | Near stablecoin flows and yields: live Near stablecoin supply breakdown (USDC, USDT, USN, DAI, FRAX, TUSD, BUSD and others) with total supply… |
| [`GET evm-gas-blob-intel.onrender.com/v1/optimism-ecosystem-brief`](https://evm-gas-blob-intel.onrender.com/v1/optimism-ecosystem-brief) | $0.02 | — | An Optimism ecosystem call: structured agent brief combining the Optimism capital-flow signal (inflows / outflows / neutral), TVL rank, top protocols… |
| [`GET evm-gas-blob-intel.onrender.com/v1/optimism-tvl-protocols`](https://evm-gas-blob-intel.onrender.com/v1/optimism-tvl-protocols) | $0.01 | — | Optimism ecosystem size and structure: live Optimism chain TVL, global TVL rank and share of all DeFi TVL (DefiLlama chains); top Optimism DeFi… |
| [`GET evm-gas-blob-intel.onrender.com/v1/optimism-yields-stablecoins`](https://evm-gas-blob-intel.onrender.com/v1/optimism-yields-stablecoins) | $0.01 | — | Optimism stablecoin flows and yields: live Optimism stablecoin supply breakdown (USDT, USDC, sUSD, DAI, USDe, FRAX, crvUSD and others) with total… |
| [`GET cex-dex-spread-intel.onrender.com/v1/polygon-ecosystem-brief`](https://cex-dex-spread-intel.onrender.com/v1/polygon-ecosystem-brief) | $0.02 | — | A Polygon ecosystem call: structured agent brief combining the Polygon capital-flow signal (inflows / outflows / neutral), TVL rank, top protocols… |
| [`GET cex-dex-spread-intel.onrender.com/v1/polygon-tvl-protocols`](https://cex-dex-spread-intel.onrender.com/v1/polygon-tvl-protocols) | $0.01 | — | Polygon PoS ecosystem size and structure: live Polygon chain TVL, global TVL rank and share of all DeFi TVL (DefiLlama chains); top Polygon DeFi… |
| [`GET cex-dex-spread-intel.onrender.com/v1/polygon-yields-stablecoins`](https://cex-dex-spread-intel.onrender.com/v1/polygon-yields-stablecoins) | $0.01 | — | Polygon stablecoin flows and yields: live Polygon stablecoin supply breakdown (USDC, USDT, pUSD, DAI, PYUSD and others) with total supply, 1d/7d/30d… |
| [`GET dex-token-risk-intel.onrender.com/v1/scroll-ecosystem-brief`](https://dex-token-risk-intel.onrender.com/v1/scroll-ecosystem-brief) | $0.02 | — | A Scroll ecosystem call: structured agent brief combining the Scroll capital-flow signal (inflows / outflows / neutral), TVL rank, top protocols and… |
| [`GET dex-token-risk-intel.onrender.com/v1/scroll-tvl-protocols`](https://dex-token-risk-intel.onrender.com/v1/scroll-tvl-protocols) | $0.01 | — | Scroll ecosystem size and structure: live Scroll chain TVL, global TVL rank and share of all DeFi TVL (DefiLlama chains); top Scroll DeFi protocols… |
| [`GET dex-token-risk-intel.onrender.com/v1/scroll-yields-stablecoins`](https://dex-token-risk-intel.onrender.com/v1/scroll-yields-stablecoins) | $0.01 | — | Scroll stablecoin flows and yields: live Scroll stablecoin supply breakdown (USDT, USDC, USDQ, DAI, USDe and others) with total supply, 1d/7d/30d… |
| [`GET token-unlocks-emissions-intel.onrender.com/v1/sei-ecosystem-brief`](https://token-unlocks-emissions-intel.onrender.com/v1/sei-ecosystem-brief) | $0.02 | — | A Sei ecosystem call: structured agent brief combining the Sei capital-flow signal (inflows / outflows / neutral), TVL rank, top protocols and… |
| [`GET token-unlocks-emissions-intel.onrender.com/v1/sei-tvl-protocols`](https://token-unlocks-emissions-intel.onrender.com/v1/sei-tvl-protocols) | $0.01 | — | Sei ecosystem size and structure: live Sei chain TVL, global TVL rank and share of all DeFi TVL (DefiLlama chains); top Sei DeFi protocols by Sei TVL… |
| [`GET token-unlocks-emissions-intel.onrender.com/v1/sei-yields-stablecoins`](https://token-unlocks-emissions-intel.onrender.com/v1/sei-yields-stablecoins) | $0.01 | — | Sei stablecoin flows and yields: live Sei stablecoin supply breakdown (USDC, USDT, syUSD, PYUSD and others) with total supply, 1d/7d/30d change… |
| [`GET solana-network-fees-intel.onrender.com/v1/solana-ecosystem-brief`](https://solana-network-fees-intel.onrender.com/v1/solana-ecosystem-brief) | $0.02 | — | A Solana ecosystem call: structured agent brief combining the Solana capital-flow signal (inflows / outflows / neutral), TVL rank, top protocols and… |
| [`GET solana-network-fees-intel.onrender.com/v1/solana-tvl-protocols`](https://solana-network-fees-intel.onrender.com/v1/solana-tvl-protocols) | $0.01 | — | Solana ecosystem size and structure: live Solana chain TVL, global TVL rank and share of all DeFi TVL (DefiLlama chains); top Solana DeFi protocols… |
| [`GET solana-network-fees-intel.onrender.com/v1/solana-yields-stablecoins`](https://solana-network-fees-intel.onrender.com/v1/solana-yields-stablecoins) | $0.01 | — | Solana stablecoin flows and yields: live Solana stablecoin supply breakdown (USDC, USDT, PYUSD, USDS, USDe, USD1, EURC and others) with total supply… |
| [`GET cex-dex-spread-intel.onrender.com/v1/soneium-ecosystem-brief`](https://cex-dex-spread-intel.onrender.com/v1/soneium-ecosystem-brief) | $0.02 | — | A Soneium ecosystem call: structured agent brief combining the Soneium capital-flow signal (inflows / outflows / neutral), TVL rank, top protocols… |
| [`GET cex-dex-spread-intel.onrender.com/v1/soneium-tvl-protocols`](https://cex-dex-spread-intel.onrender.com/v1/soneium-tvl-protocols) | $0.01 | — | Soneium ecosystem size and structure: live Soneium chain TVL, global TVL rank and share of all DeFi TVL (DefiLlama chains); top Soneium DeFi… |
| [`GET cex-dex-spread-intel.onrender.com/v1/soneium-yields-stablecoins`](https://cex-dex-spread-intel.onrender.com/v1/soneium-yields-stablecoins) | $0.01 | — | Soneium stablecoin flows and yields: live Soneium stablecoin supply breakdown (USDSC, USDC, USDT, USR) with total supply, 1d/7d/30d change, 1d/7d/30d… |
| [`GET defi-funding-yield-intel.onrender.com/v1/sonic-ecosystem-brief`](https://defi-funding-yield-intel.onrender.com/v1/sonic-ecosystem-brief) | $0.02 | — | A Sonic ecosystem call: structured agent brief combining the Sonic capital-flow signal (inflows / outflows / neutral), TVL rank, top protocols and… |
| [`GET defi-funding-yield-intel.onrender.com/v1/sonic-tvl-protocols`](https://defi-funding-yield-intel.onrender.com/v1/sonic-tvl-protocols) | $0.01 | — | Sonic ecosystem size and structure: live Sonic chain TVL, global TVL rank and share of all DeFi TVL (DefiLlama chains); top Sonic DeFi protocols by… |
| [`GET defi-funding-yield-intel.onrender.com/v1/sonic-yields-stablecoins`](https://defi-funding-yield-intel.onrender.com/v1/sonic-yields-stablecoins) | $0.01 | — | Sonic stablecoin flows and yields: live Sonic stablecoin supply breakdown (USDC, scUSD, frxUSD, USSD, ftUSD and others) with total supply, 1d/7d/30d… |
| [`GET solana-network-fees-intel.onrender.com/v1/starknet-ecosystem-brief`](https://solana-network-fees-intel.onrender.com/v1/starknet-ecosystem-brief) | $0.02 | — | A Starknet ecosystem call: structured agent brief combining the Starknet capital-flow signal (inflows / outflows / neutral), TVL rank, top protocols… |
| [`GET solana-network-fees-intel.onrender.com/v1/starknet-tvl-protocols`](https://solana-network-fees-intel.onrender.com/v1/starknet-tvl-protocols) | $0.01 | — | Starknet ecosystem size and structure: live Starknet chain TVL, global TVL rank and share of all DeFi TVL (DefiLlama chains); top Starknet DeFi… |
| [`GET solana-network-fees-intel.onrender.com/v1/starknet-yields-stablecoins`](https://solana-network-fees-intel.onrender.com/v1/starknet-yields-stablecoins) | $0.01 | — | Starknet stablecoin flows and yields: live Starknet stablecoin supply breakdown (USDC, USDT, DAI and others) with total supply, 1d/7d/30d change… |
| [`GET defi-fees-dex-intel.onrender.com/v1/stellar-ecosystem-brief`](https://defi-fees-dex-intel.onrender.com/v1/stellar-ecosystem-brief) | $0.02 | — | A Stellar ecosystem call: structured agent brief combining the Stellar capital-flow signal (inflows / outflows / neutral), TVL rank, top protocols… |
| [`GET defi-fees-dex-intel.onrender.com/v1/stellar-tvl-protocols`](https://defi-fees-dex-intel.onrender.com/v1/stellar-tvl-protocols) | $0.01 | — | Stellar ecosystem size and structure: live Stellar chain TVL, global TVL rank and share of all DeFi TVL (DefiLlama chains); top Stellar DeFi… |
| [`GET defi-fees-dex-intel.onrender.com/v1/stellar-yields-stablecoins`](https://defi-fees-dex-intel.onrender.com/v1/stellar-yields-stablecoins) | $0.01 | — | Stellar stablecoin flows and yields: live Stellar stablecoin supply breakdown (USDC, PYUSD, MGUSD, YLDS, EURCV, EURC, EURS and others) with total… |
| [`GET btc-mempool-network-intel.onrender.com/v1/sui-ecosystem-brief`](https://btc-mempool-network-intel.onrender.com/v1/sui-ecosystem-brief) | $0.02 | — | A Sui ecosystem call: structured agent brief combining the Sui capital-flow signal (inflows / outflows / neutral), TVL rank, top protocols and… |
| [`GET btc-mempool-network-intel.onrender.com/v1/sui-tvl-protocols`](https://btc-mempool-network-intel.onrender.com/v1/sui-tvl-protocols) | $0.01 | — | Sui ecosystem size and structure: live Sui chain TVL, global TVL rank and share of all DeFi TVL (DefiLlama chains); top Sui DeFi protocols by Sui TVL… |
| [`GET btc-mempool-network-intel.onrender.com/v1/sui-yields-stablecoins`](https://btc-mempool-network-intel.onrender.com/v1/sui-yields-stablecoins) | $0.01 | — | Sui stablecoin flows and yields: live Sui stablecoin supply breakdown (USDC, USDT, USDSUI, rcUSD, BUCK, suiUSDe, FDUSD, AUSD) with total supply… |
| [`GET stablecoin-chain-flow-intel.onrender.com/v1/ton-ecosystem-brief`](https://stablecoin-chain-flow-intel.onrender.com/v1/ton-ecosystem-brief) | $0.02 | — | A TON ecosystem call: structured agent brief combining the TON capital-flow signal (inflows / outflows / neutral), TVL rank, top protocols and… |
| [`GET stablecoin-chain-flow-intel.onrender.com/v1/ton-tvl-protocols`](https://stablecoin-chain-flow-intel.onrender.com/v1/ton-tvl-protocols) | $0.01 | — | TON ecosystem size and structure: live TON chain TVL, global TVL rank and share of all DeFi TVL (DefiLlama chains); top TON DeFi protocols by TON TVL… |
| [`GET stablecoin-chain-flow-intel.onrender.com/v1/ton-yields-stablecoins`](https://stablecoin-chain-flow-intel.onrender.com/v1/ton-yields-stablecoins) | $0.01 | — | TON stablecoin flows and yields: live TON stablecoin supply breakdown (USDT, USDe, FDUSD and others) with total supply, 1d/7d/30d change, 1d/7d/30d… |
| [`GET macro-crypto-regime-intel.onrender.com/v1/tron-ecosystem-brief`](https://macro-crypto-regime-intel.onrender.com/v1/tron-ecosystem-brief) | $0.02 | — | A Tron ecosystem call: structured agent brief combining the Tron capital-flow signal (inflows / outflows / neutral), TVL rank, top protocols and… |
| [`GET macro-crypto-regime-intel.onrender.com/v1/tron-tvl-protocols`](https://macro-crypto-regime-intel.onrender.com/v1/tron-tvl-protocols) | $0.01 | — | Tron ecosystem size and structure: live Tron chain TVL, global TVL rank and share of all DeFi TVL (DefiLlama chains); top Tron DeFi protocols by Tron… |
| [`GET macro-crypto-regime-intel.onrender.com/v1/tron-yields-stablecoins`](https://macro-crypto-regime-intel.onrender.com/v1/tron-yields-stablecoins) | $0.01 | — | Tron stablecoin flows and yields: live Tron stablecoin supply breakdown (USDT, USDD, TUSD, USDJ, USD1, USDC and others) with total supply, 1d/7d/30d… |
| [`GET token-unlocks-emissions-intel.onrender.com/v1/unichain-ecosystem-brief`](https://token-unlocks-emissions-intel.onrender.com/v1/unichain-ecosystem-brief) | $0.02 | — | A Unichain ecosystem call: structured agent brief combining the Unichain capital-flow signal (inflows / outflows / neutral), TVL rank, top protocols… |
| [`GET token-unlocks-emissions-intel.onrender.com/v1/unichain-tvl-protocols`](https://token-unlocks-emissions-intel.onrender.com/v1/unichain-tvl-protocols) | $0.01 | — | Unichain ecosystem size and structure: live Unichain chain TVL, global TVL rank and share of all DeFi TVL (DefiLlama chains); top Unichain DeFi… |
| [`GET token-unlocks-emissions-intel.onrender.com/v1/unichain-yields-stablecoins`](https://token-unlocks-emissions-intel.onrender.com/v1/unichain-yields-stablecoins) | $0.01 | — | Unichain stablecoin flows and yields: live Unichain stablecoin supply breakdown (USDT (incl. USDT0), USDC, DAI, FRXUSD and others) with total supply… |
| [`GET crypto-sentiment-regime-intel.onrender.com/v1/worldchain-ecosystem-brief`](https://crypto-sentiment-regime-intel.onrender.com/v1/worldchain-ecosystem-brief) | $0.02 | — | A World Chain ecosystem call: structured agent brief combining the World Chain capital-flow signal (inflows / outflows / neutral), TVL rank, top… |
| [`GET crypto-sentiment-regime-intel.onrender.com/v1/worldchain-tvl-protocols`](https://crypto-sentiment-regime-intel.onrender.com/v1/worldchain-tvl-protocols) | $0.01 | — | World Chain ecosystem size and structure: live World Chain chain TVL, global TVL rank and share of all DeFi TVL (DefiLlama chains); top World Chain… |
| [`GET crypto-sentiment-regime-intel.onrender.com/v1/worldchain-yields-stablecoins`](https://crypto-sentiment-regime-intel.onrender.com/v1/worldchain-yields-stablecoins) | $0.01 | — | World Chain stablecoin flows and yields: live World Chain stablecoin supply breakdown (USDC, EURC, WBRL and other local-currency stables) with total… |
| [`GET defi-security-gov-intel.onrender.com/v1/zksync-ecosystem-brief`](https://defi-security-gov-intel.onrender.com/v1/zksync-ecosystem-brief) | $0.02 | — | A zkSync Era ecosystem call: structured agent brief combining the zkSync Era capital-flow signal (inflows / outflows / neutral), TVL rank, top… |
| [`GET defi-security-gov-intel.onrender.com/v1/zksync-tvl-protocols`](https://defi-security-gov-intel.onrender.com/v1/zksync-tvl-protocols) | $0.01 | — | ZkSync Era ecosystem size and structure: live zkSync Era chain TVL, global TVL rank and share of all DeFi TVL (DefiLlama chains); top zkSync Era DeFi… |
| [`GET defi-security-gov-intel.onrender.com/v1/zksync-yields-stablecoins`](https://defi-security-gov-intel.onrender.com/v1/zksync-yields-stablecoins) | $0.01 | — | ZkSync Era stablecoin flows and yields: live zkSync Era stablecoin supply breakdown (USDC, USDT, zkUSD, DAI, BUSD and others) with total supply… |

## Machine-readable files

- [`catalog.json`](catalog.json) — every live endpoint with URL, service, path, method, price (USDC and atomic units), category, pack, description, tags, and example query params.
- [`llms.txt`](llms.txt) — [llmstxt.org](https://llmstxt.org/)-style index for AI agents and crawlers.
- [OpenAPI 3.1 spec](https://git2thechoppa.github.io/public-data-desk-x402/openapi.json) ([`docs/openapi.json`](docs/openapi.json)) — all 186 endpoints with `402 Payment Required` responses, the `PAYMENT-SIGNATURE` header and `x-x402` pricing metadata. Generate: `python3 scripts/build_openapi.py`; validate: `python3 scripts/validate_openapi.py`.
- [ChatGPT Custom GPT Actions schema](https://git2thechoppa.github.io/public-data-desk-x402/gpt-actions-openapi.json) ([`docs/gpt-actions-openapi.json`](docs/gpt-actions-openapi.json)) — 30-operation OpenAPI 3.1 subset of the highest-demand DeFi, crypto, macro and chain endpoints, within the Custom GPT limit of 30 actions. Generate: `python3 scripts/build_gpt_actions.py`; validate: `python3 scripts/validate_gpt_actions.py`.
- [Postman collection v2.1](https://git2thechoppa.github.io/public-data-desk-x402/postman-collection.json) ([`docs/postman-collection.json`](docs/postman-collection.json)) — all 186 endpoints in folders by category, with a `PAYMENT_SIGNATURE` collection variable (empty for 402 inspection). Generate: `python3 scripts/build_postman.py`; validate: `python3 scripts/validate_postman.py`.
- [n8n workflow templates](workflows/n8n/) — Daily DeFi Risk & Yield Briefing, Stablecoin & L2 TVL Monitor, Crypto Funding & Open Interest Alert.
- Regenerate: `python3 scripts/build_catalog.py && python3 scripts/build_docs.py`.

## Data & disclaimer

Responses aggregate public data sources (for example DefiLlama, mempool.space, DEX and derivatives APIs, SEC EDGAR, Polymarket). Data is informational only and is not financial, investment, or legal advice.

## Security

See [SECURITY.md](SECURITY.md) to report a vulnerability privately.

## License

[MIT](LICENSE) © Public Data Desk
