"""OpenAI Agents SDK adapter for Public Data Desk x402."""

from __future__ import annotations

from typing import Any

from ..client import PublicDataDeskClient
from ._common import CALL_DESCRIPTION, CALL_NAME, SEARCH_DESCRIPTION, SEARCH_NAME, run_call, run_search, to_json


def get_openai_agent_tools(client: PublicDataDeskClient | None = None) -> list[Any]:
    """Return OpenAI Agents SDK FunctionTools: search_public_data_desk, call_public_data_desk.

    Requires openai-agents (pip install "public-data-desk-x402[openai]").
    """
    try:
        from agents import function_tool
    except ImportError as e:  # pragma: no cover - depends on environment
        raise ImportError('OpenAI Agents adapter requires openai-agents. Install with: pip install "public-data-desk-x402[openai]"') from e

    @function_tool(name_override=SEARCH_NAME, description_override=SEARCH_DESCRIPTION)
    async def search_public_data_desk(
        query: str | None = None,
        category: str | None = None,
        max_price_usdc: float | None = None,
        limit: int = 10,
    ) -> str:
        """Search Public Data Desk x402 endpoints."""
        return to_json(await run_search(client, query, category, max_price_usdc, limit))

    @function_tool(name_override=CALL_NAME, description_override=CALL_DESCRIPTION)
    async def call_public_data_desk(
        url_or_path: str,
        params: dict[str, Any] | None = None,
        payment_signature: str | None = None,
    ) -> str:
        """Call a Public Data Desk x402 endpoint."""
        return to_json(await run_call(client, url_or_path, params, payment_signature))

    return [search_public_data_desk, call_public_data_desk]
