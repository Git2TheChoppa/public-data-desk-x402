# public-data-desk-x402-mcp

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-git2thechoppa-public-data-desk-x402-b4653fbe/badge.svg)](https://www.tensorblock.co/mcp/servers/github-git2thechoppa-public-data-desk-x402-b4653fbe)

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

Claude Desktop (`claude_desktop_config.json`), Cursor (`.cursor/mcp.json`) or any stdio MCP client:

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

## Payment details

- Network: `eip155:8453` (Base mainnet)
- Asset: `0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913` (USDC)
- payTo: `0xe079A87621f74467A4b3B8411cEe3a1C536245da`
- Facilitator: `https://facilitator.payai.network`

## License

MIT © Public Data Desk
