# public-data-desk-x402 (Python SDK)

Python client and AI-agent adapters for the **Public Data Desk** pay-per-call x402 APIs: 186 live endpoints across 64 data packs, paid per call in USDC on Base mainnet. The full `catalog.json` is bundled, so search works offline.

```bash
pip install "public-data-desk-x402[x402]"        # from ./python in this repo: pip install "./python[x402]"
```

## Quickstart

```python
import asyncio
from public_data_desk_x402 import PublicDataDeskClient

async def main():
    client = PublicDataDeskClient()
    print(client.list_categories())
    hits = client.search_endpoints("bitcoin mempool fees", max_price_usdc=0.02, limit=5)
    # Inspect the HTTP 402 payment requirements (free, never pays)
    print(await client.inspect_402(hits[0]["url"]))
    # Without a wallet configured, call() returns the structured 402 requirements
    print(await client.call(hits[0]["url"]))

asyncio.run(main())
```

## Pay automatically with x402

```python
import asyncio, os
from eth_account import Account
from x402 import x402Client
from x402.mechanisms.evm import EthAccountSigner
from x402.mechanisms.evm.exact.register import register_exact_evm_client
from public_data_desk_x402 import PublicDataDeskClient

x402c = x402Client()
register_exact_evm_client(x402c, EthAccountSigner(Account.from_key(os.environ["EVM_PRIVATE_KEY"])))  # your own wallet

async def main():
    async with PublicDataDeskClient(x402_client=x402c) as client:
        print(await client.call("/v1/mempool-fees"))

asyncio.run(main())
```

You can also pass a pre-signed base64 payload: `await client.call(url, payment_signature=payload)`.

Only catalogued `https://*.onrender.com` endpoints are accepted; any other URL is rejected before a request is sent.

## LangChain / LangGraph

```python
from public_data_desk_x402 import PublicDataDeskClient
from public_data_desk_x402.adapters.langchain import get_langchain_tools

tools = get_langchain_tools(PublicDataDeskClient(x402_client=x402c))
# tools: search_public_data_desk, call_public_data_desk -> pass to create_agent / ToolNode
```

## CrewAI

```python
from public_data_desk_x402.adapters.crewai import get_crewai_tools

agent = Agent(role="Market analyst", goal="...", tools=get_crewai_tools())
```

## OpenAI Agents SDK

```python
from agents import Agent
from public_data_desk_x402.adapters.openai_agents import get_openai_agent_tools

agent = Agent(name="Researcher", tools=get_openai_agent_tools())
```

## Development

```bash
cd python
pip install -e ".[dev]"
pytest
```

MIT License. Data is informational only, not financial advice.
