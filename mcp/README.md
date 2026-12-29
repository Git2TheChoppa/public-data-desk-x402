# public-data-desk-x402-mcp

Lightweight stdio [MCP](https://modelcontextprotocol.io/) server for the **Public Data Desk** pay-per-call x402 APIs: crypto, DeFi, chain-ecosystem, market and on-chain intelligence, paid per call in USDC on Base mainnet. No API keys or subscriptions.

The live catalog (`catalog.json`) is bundled, so endpoint discovery needs no network calls.

## Install & build

```bash
git clone https://github.com/Git2TheChoppa/public-data-desk-x402.git
cd public-data-desk-x402/mcp
npm install
npm run build
npm test
```

## Configure

Cursor (`~/.cursor/mcp.json` or `.cursor/mcp.json`), Claude Desktop (`claude_desktop_config.json`) or any stdio MCP client:

```json
{
  "mcpServers": {
    "public-data-desk-x402": {
      "command": "node",
      "args": ["/absolute/path/to/public-data-desk-x402/mcp/dist/src/index.js"]
    }
  }
}
```

## Tools

### `search_endpoints`

Search/filter all live endpoints. Arguments (all optional):

| Argument | Type | Description |
| --- | --- | --- |
| `query` | string | Free-text keywords, e.g. `"base tvl"`, `"funding arbitrage"` |
| `category` | string | Category (e.g. `chain-ecosystem`, `prediction-markets`) or pack name |
| `max_price_usdc` | number | Only endpoints priced at or below this USDC amount |
| `limit` | integer | Max results (default 20, max 200) |

### `call_x402_endpoint`

| Argument | Type | Description |
| --- | --- | --- |
| `url` | string | Full endpoint URL from `search_endpoints` |
| `query` | object | Optional query parameters |
| `payment_signature` | string | Optional base64 x402 payment payload, sent as the `PAYMENT-SIGNATURE` header |

- Only `https://` URLs on `*.onrender.com` whose host and path exactly match an entry in `catalog.json` are allowed; anything else is rejected before any request is made.
- Without `payment_signature`: the endpoint returns HTTP 402 and the tool returns the decoded `PAYMENT-REQUIRED` x402 payment requirements (`accepts[]` with amount, asset, network, `payTo`) so your agent or wallet can sign.
- With `payment_signature`: the paid request is sent and the JSON data is returned, along with the decoded `PAYMENT-RESPONSE` settlement receipt when present.

The server never stores or reads private keys.

### When a live host is unavailable

The server always tries the live `*.onrender.com` endpoint first. If the host is unavailable (HTTP 503 with `x-render-routing: suspend`, HTTP 429/502/504, or a network error), the tool still returns clean JSON, never the host's HTML error page:

- **Without `payment_signature`:** returns `source: "catalog-fallback"` with `payment_required: true` and the x402 v2 `payment_requirements` (`accepts[]` with `scheme: exact`, `network: eip155:8453`, Base USDC asset, `payTo`, and the endpoint's exact atomic price) built from the bundled `catalog.json`, plus `payment_requirements_b64` (the same object, base64-encoded like the live `PAYMENT-REQUIRED` header).
- **With `payment_signature`:** the signature is not submitted anywhere else, so nothing is verified, settled, or charged. Where a direct public upstream exists (DefiLlama chain TVL / yields / stablecoins for the chain packs, mempool.space for Bitcoin fees, SEC EDGAR Form 4 feed for FilingPulse, Polymarket Gamma for PolyEdge movers, DexScreener, Hyperliquid, CoinGecko / alternative.me, public Ethereum and Solana RPCs), the tool returns `source: "upstream-fallback"` with a simplified fresh snapshot and `payment_settled: false`. Otherwise it returns the catalog payment requirements with an explanatory note.

## Payment details

- Network: `eip155:8453` (Base mainnet)
- Asset: `0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913` (USDC)
- payTo: `0xe079A87621f74467A4b3B8411cEe3a1C536245da`
- Facilitator: `https://facilitator.payai.network`

## License

MIT © Public Data Desk
