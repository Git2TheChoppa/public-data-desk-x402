"""PublicDataDeskClient: inspect and call Public Data Desk x402 endpoints.

Payment modes for PublicDataDeskClient.call:

* no payment configured: returns the structured HTTP 402 payment requirements
  (nothing is paid);
* an x402-enabled httpx client (e.g. x402.http.clients.x402HttpxClient) or an
  async httpx client whose transport handles 402 automatically: pays in USDC;
* an explicit base64 payment_signature: sent as the PAYMENT-SIGNATURE header.
"""

from __future__ import annotations

import base64
import binascii
import inspect
import json
from typing import Any, Mapping

import httpx

from .catalog import Catalog, Endpoint, load_catalog, resolve_endpoint, search_endpoints

USER_AGENT = "public-data-desk-x402-python/0.1.0"
MAX_BODY_CHARS = 200_000


class EndpointNotAllowedError(ValueError):
    """Raised when a URL or path is not a catalogued Public Data Desk endpoint."""


def _b64_json(value: str | None) -> Any:
    if not value:
        return None
    value = value.strip()
    for decoder in (base64.b64decode, base64.urlsafe_b64decode):
        try:
            return json.loads(decoder(value + "=" * (-len(value) % 4)).decode("utf-8"))
        except (binascii.Error, UnicodeDecodeError, json.JSONDecodeError, ValueError):
            continue
    try:
        return json.loads(value)
    except json.JSONDecodeError:
        return None


def decode_payment_header(headers: Mapping[str, str]) -> Any:
    """Decode the base64 PAYMENT-REQUIRED header (x402 v2) from response headers."""
    get = getattr(headers, "get", None)
    if get is None:
        return None
    return _b64_json(get("payment-required") or get("PAYMENT-REQUIRED"))


def _parse_body(text: str) -> Any:
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        return text[:MAX_BODY_CHARS] + ("...[truncated]" if len(text) > MAX_BODY_CHARS else "")


def _summary(reqs: Any) -> dict[str, Any] | None:
    """Pull the key fields out of decoded payment requirements."""
    if not isinstance(reqs, dict):
        return None
    accepts = reqs.get("accepts")
    if not isinstance(accepts, list) or not accepts or not isinstance(accepts[0], dict):
        return None
    a = accepts[0]
    amount = a.get("amount", a.get("maxAmountRequired"))
    out = {
        "scheme": a.get("scheme"),
        "network": a.get("network"),
        "asset": a.get("asset"),
        "pay_to": a.get("payTo"),
        "amount_atomic": amount,
    }
    try:
        out["amount_usdc"] = int(amount) / 1_000_000
    except (TypeError, ValueError):
        pass
    return out


class PublicDataDeskClient:
    """Discover, inspect and call the 186 Public Data Desk x402 endpoints.

    Args:
        http_client: optional httpx.AsyncClient or httpx.Client. Pass an
            x402-enabled async client (x402HttpxClient / wrapHttpxWithPayment)
            to pay automatically in USDC on Base.
        x402_client: optional x402 client object; if given (and http_client is
            not), an x402 httpx client is built from it lazily.
        catalog: optional pre-loaded Catalog (defaults to the bundled one).
        timeout: request timeout in seconds.
    """

    def __init__(
        self,
        http_client: Any | None = None,
        *,
        x402_client: Any | None = None,
        catalog: Catalog | None = None,
        timeout: float = 90.0,
    ) -> None:
        self.catalog = catalog if catalog is not None else load_catalog()
        self.timeout = timeout
        self._http = http_client
        self._owns_http = False
        if http_client is None and x402_client is not None:
            from x402.http.clients import x402HttpxClient  # lazy optional import

            self._http = x402HttpxClient(x402_client, timeout=timeout)
            self._owns_http = True
        self.auto_pay = self._http is not None and (
            x402_client is not None or type(self._http).__module__.startswith("x402")
        )

    # ---------------------------------------------------------------- catalog
    @property
    def endpoints(self) -> tuple[Endpoint, ...]:
        return self.catalog.endpoints

    def list_categories(self) -> dict[str, int]:
        """Category slug -> endpoint count."""
        return self.catalog.categories

    def list_endpoints(self) -> list[dict[str, Any]]:
        return [e.to_dict() for e in self.catalog.endpoints]

    def search_endpoints(
        self,
        query: str | None = None,
        category: str | None = None,
        max_price_usdc: float | None = None,
        limit: int = 20,
    ) -> list[dict[str, Any]]:
        return [e.to_dict() for e in search_endpoints(query, category, max_price_usdc, limit, catalog=self.catalog)]

    def get_endpoint(self, url_or_path: str) -> dict[str, Any] | None:
        r = resolve_endpoint(url_or_path, self.catalog)
        return r.endpoint.to_dict() if r.ok and r.endpoint else None

    def _resolve(self, url_or_path: str) -> tuple[Endpoint, str]:
        r = resolve_endpoint(url_or_path, self.catalog)
        if not r.ok or r.endpoint is None or r.url is None:
            raise EndpointNotAllowedError(r.error or "Endpoint not allowed")
        return r.endpoint, r.url

    # ------------------------------------------------------------------- http
    async def _request(self, method: str, url: str, params: Mapping[str, Any] | None, headers: dict[str, str]) -> httpx.Response:
        client = self._http
        if client is None:
            client = httpx.AsyncClient(timeout=self.timeout, follow_redirects=False)
            self._http = client
            self._owns_http = True
        if isinstance(client, httpx.Client):  # sync client
            return client.request(method, url, params=params, headers=headers, timeout=self.timeout)
        resp = client.request(method, url, params=params, headers=headers, timeout=self.timeout)
        if inspect.isawaitable(resp):
            resp = await resp
        return resp

    def _shape(self, endpoint: Endpoint, url: str, resp: httpx.Response, paid_attempt: bool) -> dict[str, Any]:
        body = _parse_body(resp.text)
        try:
            req_url = str(resp.request.url)
        except RuntimeError:
            req_url = url
        base: dict[str, Any] = {
            "url": req_url,
            "status": resp.status_code,
            "endpoint": {"path": endpoint.path, "price_usdc": endpoint.price_usdc, "category": endpoint.category},
        }
        if resp.status_code == 402:
            reqs = decode_payment_header(resp.headers)
            if reqs is None and isinstance(body, dict) and "accepts" in body:
                reqs = body
            return {
                "ok": False,
                "payment_required": True,
                **base,
                "paid_attempt": paid_attempt,
                "payment_requirements": reqs,
                "payment_summary": _summary(reqs),
                "body": body,
                "next_step": (
                    "The payment was not accepted. Re-sign against payment_requirements and retry."
                    if paid_attempt
                    else "Pay with an x402 client on Base (USDC), or pass the base64 payment payload as payment_signature."
                ),
            }
        out: dict[str, Any] = {"ok": resp.is_success, "payment_required": False, **base, "paid_attempt": paid_attempt, "data": body}
        settlement = _b64_json(resp.headers.get("payment-response") or resp.headers.get("x-payment-response"))
        if settlement is not None:
            out["payment_settlement"] = settlement
        return out

    async def inspect_402(self, url_or_path: str, params: Mapping[str, Any] | None = None) -> dict[str, Any]:
        """Fetch the endpoint WITHOUT payment and decode its 402 requirements.

        Always uses a plain (non-paying) httpx client, so nothing is ever paid.
        """
        try:
            endpoint, url = self._resolve(url_or_path)
        except EndpointNotAllowedError as e:
            return {"ok": False, "error": str(e)}
        headers = {"Accept": "application/json", "User-Agent": USER_AGENT}
        try:
            async with httpx.AsyncClient(timeout=self.timeout, follow_redirects=False) as plain:
                resp = await plain.request(endpoint.method or "GET", url, params=params, headers=headers)
        except httpx.HTTPError as e:
            return {"ok": False, "url": url, "error": f"Request failed: {e}"}
        out = self._shape(endpoint, url, resp, paid_attempt=False)
        out["price_usdc"] = endpoint.price_usdc
        return out

    async def call(
        self,
        url_or_path: str,
        params: Mapping[str, Any] | None = None,
        payment_signature: str | None = None,
    ) -> dict[str, Any]:
        """Call a catalogued endpoint.

        Returns a dict with ok, status, and either data (success) or
        payment_required + payment_requirements (HTTP 402).
        """
        try:
            endpoint, url = self._resolve(url_or_path)
        except EndpointNotAllowedError as e:
            return {"ok": False, "error": str(e)}
        headers = {"Accept": "application/json", "User-Agent": USER_AGENT}
        sig = (payment_signature or "").strip()
        if sig:
            headers["PAYMENT-SIGNATURE"] = sig
        try:
            resp = await self._request(endpoint.method or "GET", url, params, headers)
        except Exception as e:  # network errors and x402 payment errors
            return {"ok": False, "url": url, "error": f"Request failed: {type(e).__name__}: {e}"}
        return self._shape(endpoint, url, resp, paid_attempt=bool(sig) or self.auto_pay)

    async def aclose(self) -> None:
        if self._http is not None and self._owns_http:
            close = getattr(self._http, "aclose", None) or getattr(self._http, "close", None)
            if close:
                r = close()
                if inspect.isawaitable(r):
                    await r
        self._http = None

    async def __aenter__(self) -> "PublicDataDeskClient":
        return self

    async def __aexit__(self, *exc: Any) -> None:
        await self.aclose()
