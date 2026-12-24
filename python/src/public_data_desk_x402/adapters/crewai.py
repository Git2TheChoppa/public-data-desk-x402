"""CrewAI adapter for Public Data Desk x402."""

from __future__ import annotations

import asyncio
import concurrent.futures
from typing import Any

from ..client import PublicDataDeskClient
from ._common import CALL_DESCRIPTION, CALL_NAME, SEARCH_DESCRIPTION, SEARCH_NAME, run_call, run_search, to_json


def _run(coro: Any) -> Any:
    """Run a coroutine from sync code, even if an event loop is already running."""
    try:
        asyncio.get_running_loop()
    except RuntimeError:
        return asyncio.run(coro)
    with concurrent.futures.ThreadPoolExecutor(max_workers=1) as pool:
        return pool.submit(asyncio.run, coro).result()


def get_crewai_tools(client: PublicDataDeskClient | None = None) -> list[Any]:
    """Return CrewAI BaseTool instances: search_public_data_desk, call_public_data_desk.

    Requires crewai (pip install "public-data-desk-x402[crewai]").
    """
    try:
        from crewai.tools import BaseTool
    except ImportError as e:  # pragma: no cover - depends on environment
        raise ImportError('CrewAI adapter requires crewai. Install with: pip install "public-data-desk-x402[crewai]"') from e

    from pydantic import BaseModel, Field

    class SearchInput(BaseModel):
        query: str | None = Field(None, description="Keywords, e.g. 'bitcoin mempool fees'")
        category: str | None = Field(None, description="Category slug or pack name")
        max_price_usdc: float | None = Field(None, description="Maximum price per call in USDC")
        limit: int = Field(10, description="Maximum results (1-200)")

    class CallInput(BaseModel):
        url_or_path: str = Field(..., description="Full endpoint URL or unique /v1/... path")
        params: dict[str, Any] | None = Field(None, description="Query parameters")
        payment_signature: str | None = Field(None, description="Optional base64 x402 payment payload")

    class SearchPublicDataDesk(BaseTool):
        name: str = SEARCH_NAME
        description: str = SEARCH_DESCRIPTION
        args_schema: type[BaseModel] = SearchInput

        def _run(self, query: str | None = None, category: str | None = None, max_price_usdc: float | None = None, limit: int = 10) -> str:
            return to_json(_run(run_search(client, query, category, max_price_usdc, limit)))

    class CallPublicDataDesk(BaseTool):
        name: str = CALL_NAME
        description: str = CALL_DESCRIPTION
        args_schema: type[BaseModel] = CallInput

        def _run(self, url_or_path: str, params: dict[str, Any] | None = None, payment_signature: str | None = None) -> str:
            return to_json(_run(run_call(client, url_or_path, params, payment_signature)))

    return [SearchPublicDataDesk(), CallPublicDataDesk()]
