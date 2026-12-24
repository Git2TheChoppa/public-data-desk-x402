"""LangChain / LangGraph adapter for Public Data Desk x402."""

from __future__ import annotations

from typing import Any

from ..client import PublicDataDeskClient
from ._common import CALL_DESCRIPTION, CALL_NAME, SEARCH_DESCRIPTION, SEARCH_NAME, run_call, run_search


def get_langchain_tools(client: PublicDataDeskClient | None = None) -> list[Any]:
    """Return LangChain StructuredTools: search_public_data_desk, call_public_data_desk.

    Requires langchain-core (pip install "public-data-desk-x402[langchain]").
    """
    try:
        from langchain_core.tools import StructuredTool
    except ImportError as e:  # pragma: no cover - depends on environment
        raise ImportError('LangChain adapter requires langchain-core. Install with: pip install "public-data-desk-x402[langchain]"') from e

    async def search_public_data_desk(
        query: str | None = None,
        category: str | None = None,
        max_price_usdc: float | None = None,
        limit: int = 10,
    ) -> dict[str, Any]:
        return await run_search(client, query, category, max_price_usdc, limit)

    async def call_public_data_desk(
        url_or_path: str,
        params: dict[str, Any] | None = None,
        payment_signature: str | None = None,
    ) -> dict[str, Any]:
        return await run_call(client, url_or_path, params, payment_signature)

    return [
        StructuredTool.from_function(coroutine=search_public_data_desk, name=SEARCH_NAME, description=SEARCH_DESCRIPTION),
        StructuredTool.from_function(coroutine=call_public_data_desk, name=CALL_NAME, description=CALL_DESCRIPTION),
    ]
