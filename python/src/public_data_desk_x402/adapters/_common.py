"""Shared tool implementations used by the framework adapters."""

from __future__ import annotations

import json
from typing import Any

from ..client import PublicDataDeskClient

SEARCH_NAME = "search_public_data_desk"
CALL_NAME = "call_public_data_desk"

SEARCH_DESCRIPTION = (
    "Search the Public Data Desk catalog of 186 pay-per-call x402 APIs (crypto, DeFi, "
    "chain ecosystems, markets, on-chain data; $0.01-$0.02 USDC per call on Base). "
    "Returns matching endpoints with url, price_usdc, category and description. Free."
)
CALL_DESCRIPTION = (
    "Call a Public Data Desk x402 endpoint by full URL or /v1/... path. If the client has "
    "an x402 wallet configured the call is paid automatically in USDC on Base; otherwise "
    "the HTTP 402 payment requirements are returned. Only catalogued endpoints are allowed."
)


def _client(client: PublicDataDeskClient | None) -> PublicDataDeskClient:
    return client if client is not None else PublicDataDeskClient()


def to_json(obj: Any) -> str:
    return json.dumps(obj, ensure_ascii=False, default=str)


async def run_search(
    client: PublicDataDeskClient | None,
    query: str | None = None,
    category: str | None = None,
    max_price_usdc: float | None = None,
    limit: int = 10,
) -> dict[str, Any]:
    c = _client(client)
    results = c.search_endpoints(query, category, max_price_usdc, limit)
    return {"count": len(results), "results": results}


async def run_call(
    client: PublicDataDeskClient | None,
    url_or_path: str,
    params: dict[str, Any] | None = None,
    payment_signature: str | None = None,
) -> dict[str, Any]:
    return await _client(client).call(url_or_path, params=params, payment_signature=payment_signature)
