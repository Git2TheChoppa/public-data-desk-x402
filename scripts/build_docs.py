#!/usr/bin/env python3
"""Regenerate llms.txt and the README endpoint tables from catalog.json."""
import json, re
from collections import defaultdict

c = json.load(open("catalog.json"))
eps = c["endpoints"]
REPO = "https://github.com/Git2TheChoppa/public-data-desk-x402"
RAW = "https://raw.githubusercontent.com/Git2TheChoppa/public-data-desk-x402/main"

CAT_TITLES = {
    "agent-bounties": "AI agent bounties",
    "base-onchain": "Base on-chain (gas, tokens, wallets)",
    "bitcoin-network": "Bitcoin network (mempool, fees, hashrate)",
    "cex-dex-execution": "CEX/DEX spreads & execution",
    "chain-ecosystem": "Chain ecosystems (TVL, protocols, yields, stablecoins, briefs)",
    "defi-fundamentals": "DeFi fundamentals (fees, revenue, DEX volume)",
    "defi-lending": "DeFi lending & liquidity stress",
    "defi-yields-funding": "DeFi yields & funding arbitrage",
    "derivatives-microstructure": "Derivatives: open interest, order books, perp DEXs",
    "dex-token-risk": "DEX token risk & trending",
    "macro-regime": "Macro & crypto regime",
    "market-regime-sentiment": "Market sentiment & sector rotation",
    "network-fees-execution": "Network fees & execution costs (EVM, L2, Solana)",
    "options-volatility": "Crypto options & volatility",
    "prediction-markets": "Prediction markets",
    "rwa-treasuries": "RWA & tokenized treasuries",
    "sec-filings": "SEC filings",
    "security-governance": "DeFi security & DAO governance",
    "stablecoins-flows": "Stablecoins, bridges & chain flows",
    "staking-restaking": "ETH staking, LSTs & restaking",
    "token-unlocks": "Token unlocks & emissions",
}
ORDER = ["chain-ecosystem"]  # placed last
cats = [k for k in sorted(c["categories"]) if k not in ORDER] + [k for k in ORDER if k in c["categories"]]

def short(d, n=150):
    d = re.sub(r"\s+", " ", d).strip()
    d = re.sub(r"^Use when (you need|an agent needs|an autonomous agent needs)\s*", "", d)
    d = d[0].upper() + d[1:] if d else d
    if len(d) > n:
        d = d[:n].rsplit(" ", 1)[0].rstrip(",;:") + "…"
    return d.replace("|", "\\|")

def params(e):
    q = e.get("example_query_params")
    return ", ".join(f"`{k}`" for k in q) if q else "—"

by_cat = defaultdict(list)
for e in eps:
    by_cat[e["category"]].append(e)

# ---------- README tables ----------
tables = []
for cat in cats:
    items = sorted(by_cat[cat], key=lambda e: (e["pack"], e["path"]))
    tables.append(f"### {CAT_TITLES.get(cat, cat)} (`{cat}`, {len(items)} endpoint{"" if len(items) == 1 else "s"})\n")
    tables.append("| Endpoint | Price | Query params | What it returns |")
    tables.append("| --- | --- | --- | --- |")
    for e in items:
        tables.append(f"| [`{e['method']} {e['service']}{e['path']}`]({e['url']}) | ${e['price_usdc']:.2f} | {params(e)} | {short(e['description'])} |")
    tables.append("")
tables_md = "\n".join(tables)

cat_summary = "\n".join(f"| `{k}` | {CAT_TITLES.get(k, k)} | {c['categories'][k]} |" for k in cats)

readme = f"""# Public Data Desk x402 APIs

**{c['total_endpoints']} live pay-per-call HTTP APIs** across **{c['total_packs']} data packs** ({c['total_services']} Render services) for crypto, DeFi, chain-ecosystem, market, and on-chain intelligence — built for developers and autonomous AI agents.

- **Pay per call in USDC on Base mainnet** via the open [x402](https://www.x402.org/) protocol (`exact` scheme, x402 v2).
- **No API keys, no accounts, no subscriptions.** Your wallet signs each payment.
- **Prices:** $0.01 or $0.02 USDC per call.
- **Discovery:** indexed in the [PayAI x402 Bazaar](https://facilitator.payai.network/discovery/resources) · machine-readable [`catalog.json`](catalog.json) · [`llms.txt`](llms.txt).
- **MCP server** included ([`mcp/`](mcp/)) so any MCP client can search and call every endpoint.

| | |
| --- | --- |
| Network | `{c['network']}` (Base mainnet) |
| Asset | `{c['asset']}` (USDC, 6 decimals) |
| payTo | `{c['payTo']}` |
| Facilitator | `{c['facilitator']}` |
| Live endpoints | {c['total_endpoints']} |
| Data packs | {c['total_packs']} |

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
curl -s -D - -o /dev/null https://btc-mempool-network-intel.onrender.com/v1/mempool-fees | grep -i '^payment-required:' | cut -d' ' -f2 | tr -d '\\r' | base64 -d | jq .accepts
```

### TypeScript (`@x402/fetch`)

```bash
npm install @x402/fetch @x402/evm viem
```

```ts
import {{ x402Client }} from "@x402/core/client";
import {{ wrapFetchWithPayment }} from "@x402/fetch";
import {{ ExactEvmScheme }} from "@x402/evm/exact/client";
import {{ privateKeyToAccount }} from "viem/accounts";

// Load your key from your own secret store; never commit it.
const account = privateKeyToAccount(process.env.EVM_PRIVATE_KEY as `0x${{string}}`);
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

## MCP server

[`mcp/`](mcp/) contains `public-data-desk-x402-mcp`, a lightweight stdio MCP server that bundles `catalog.json`, so discovery needs no network calls. It exposes two tools:

| Tool | Purpose |
| --- | --- |
| `search_endpoints` | Search/filter all live endpoints by `query`, `category`, `max_price_usdc`, `limit`. |
| `call_x402_endpoint` | Call a catalogued endpoint. Without `payment_signature` it returns the decoded HTTP 402 x402 payment requirements; with a base64 `payment_signature` (sent as `PAYMENT-SIGNATURE`) it makes the paid call. Only `https://*.onrender.com` URLs listed in `catalog.json` are allowed. |

```bash
git clone {REPO}.git
cd public-data-desk-x402/mcp
npm install && npm run build
```

**Claude Desktop** (`claude_desktop_config.json`) / **Cursor** (`.cursor/mcp.json`):

```json
{{
  "mcpServers": {{
    "public-data-desk-x402": {{
      "command": "node",
      "args": ["/absolute/path/to/public-data-desk-x402/mcp/dist/src/index.js"]
    }}
  }}
}}
```

Test it from a terminal:

```bash
cat <<'EOF' | node mcp/dist/src/index.js
{{"jsonrpc":"2.0","id":1,"method":"initialize","params":{{"protocolVersion":"2025-06-18","capabilities":{{}},"clientInfo":{{"name":"cli","version":"0"}}}}}}
{{"jsonrpc":"2.0","method":"notifications/initialized"}}
{{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{{"name":"search_endpoints","arguments":{{"query":"stablecoin yields","max_price_usdc":0.01,"limit":5}}}}}}
EOF
```

The MCP server never holds a private key: it returns payment requirements, and your agent or wallet signs them.

## Categories

| Category | Description | Endpoints |
| --- | --- | --- |
{cat_summary}

## Endpoints

All endpoints are `GET` and return JSON. Prices are per call in USDC on Base. Full descriptions, tags, and example query parameters are in [`catalog.json`](catalog.json).

{tables_md}
## Machine-readable files

- [`catalog.json`](catalog.json) — every live endpoint with URL, service, path, method, price (USDC and atomic units), category, pack, description, tags, and example query params.
- [`llms.txt`](llms.txt) — [llmstxt.org](https://llmstxt.org/)-style index for AI agents and crawlers.
- Regenerate: `python3 scripts/build_catalog.py && python3 scripts/build_docs.py`.

## Data & disclaimer

Responses aggregate public data sources (for example DefiLlama, mempool.space, DEX and derivatives APIs, SEC EDGAR, Polymarket). Data is informational only and is not financial, investment, or legal advice.

## License

[MIT](LICENSE) © Public Data Desk
"""
import os

# Preserve hand-maintained setup, directory links, and conversion sections.
# Only the catalog-derived category and endpoint tables are regenerated.
if os.path.exists("README.md"):
    with open("README.md", encoding="utf-8") as f:
        existing = f.read()
    start_marker = "## Categories" + chr(10)
    end_marker = "## Machine-readable files" + chr(10)
    if start_marker in existing and end_marker in existing:
        a = existing.index(start_marker)
        b = existing.index(end_marker, a)
        ga = readme.index(start_marker)
        gb = readme.index(end_marker, ga)
        readme = existing[:a] + readme[ga:gb] + existing[b:]
    else:
        raise SystemExit("README.md is missing generated table markers; refusing to overwrite it.")

with open("README.md", "w", encoding="utf-8") as f:
    f.write(readme)

# ---------- llms.txt ----------
L = []
L.append("# Public Data Desk x402 APIs\n")
L.append(f"> {c['total_endpoints']} live pay-per-call HTTP APIs ({c['total_packs']} data packs on {c['total_services']} services) for crypto, DeFi, chain-ecosystem, market and on-chain intelligence. Each call is paid in USDC on Base mainnet ({c['network']}) with the x402 protocol: no API keys, no accounts, no subscriptions. Prices are $0.01 or $0.02 USDC per call.\n")
L.append("## Payment\n")
L.append(f"- Protocol: x402 v2, scheme `exact`")
L.append(f"- Network: `{c['network']}` (Base mainnet)")
L.append(f"- Asset: `{c['asset']}` (USDC)")
L.append(f"- payTo: `{c['payTo']}`")
L.append(f"- Facilitator: {c['facilitator']}")
L.append(f"- Bazaar discovery: {c['bazaar_discovery']}")
L.append("- Flow: GET endpoint -> HTTP 402 with base64 `PAYMENT-REQUIRED` header -> sign payment -> retry with `PAYMENT-SIGNATURE` header -> HTTP 200 JSON + `PAYMENT-RESPONSE` header.\n")
L.append("## Quickstart\n")
L.append("- TypeScript: `npm i @x402/fetch @x402/evm viem`, then `wrapFetchWithPayment(fetch, client)` with `ExactEvmScheme` registered for `eip155:8453`.")
L.append("- Python: `pip install \"x402[evm,requests]\" eth-account`, then `x402_requests(client)` with `register_exact_evm_client`.")
L.append("- Inspect: `curl -i <endpoint>` returns the 402 payment requirements.")
L.append(f"- MCP: `{REPO}/tree/main/mcp` (tools: `search_endpoints`, `call_x402_endpoint`).\n")
L.append("## Resources\n")
L.append(f"- [catalog.json]({RAW}/catalog.json): full machine-readable catalog")
L.append(f"- [README]({REPO}): developer and agent quickstart with code examples")
L.append(f"- [MCP server]({REPO}/tree/main/mcp): stdio MCP server with bundled catalog")
L.append(f"- [PayAI x402 Bazaar]({c['bazaar_discovery']}): discovery index\n")
for cat in cats:
    items = sorted(by_cat[cat], key=lambda e: (e["pack"], e["path"]))
    L.append(f"## {CAT_TITLES.get(cat, cat)}\n")
    for e in items:
        q = e.get("example_query_params")
        qp = f" Query params: {', '.join(q)}." if q else ""
        L.append(f"- [{e['method']} {e['path']}]({e['url']}): ${e['price_usdc']:.2f} USDC. {short(e['description'], 220)}{qp}")
    L.append("")
L.append("## Notes\n")
L.append("- All endpoints are GET and return JSON. Hosted on Render free instances; a cold start can take up to a minute.")
L.append("- Informational data only; not financial advice.\n")
open("llms.txt", "w").write("\n".join(L))
print("wrote README.md and llms.txt")
