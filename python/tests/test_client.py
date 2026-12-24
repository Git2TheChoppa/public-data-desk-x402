import base64
import json

import httpx
import pytest

from public_data_desk_x402 import PublicDataDeskClient, decode_payment_header, load_catalog
from public_data_desk_x402.client import EndpointNotAllowedError

EP = load_catalog().endpoints[0]
REQS = {
    "x402Version": 2,
    "accepts": [
        {
            "scheme": "exact",
            "network": "eip155:8453",
            "asset": "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
            "amount": EP.price_atomic,
            "payTo": "0xe079A87621f74467A4b3B8411cEe3a1C536245da",
        }
    ],
}
REQS_B64 = base64.b64encode(json.dumps(REQS).encode()).decode()
SETTLE_B64 = base64.b64encode(json.dumps({"success": True, "transaction": "0xabc"}).encode()).decode()


def test_decode_payment_header():
    assert decode_payment_header({"payment-required": REQS_B64}) == REQS
    assert decode_payment_header(httpx.Headers({"PAYMENT-REQUIRED": REQS_B64})) == REQS
    assert decode_payment_header({"payment-required": REQS_B64.rstrip("=")}) == REQS
    assert decode_payment_header({}) is None
    assert decode_payment_header({"payment-required": "!!!not-json!!!"}) is None


def make_client(handler, **kw):
    return PublicDataDeskClient(http_client=httpx.AsyncClient(transport=httpx.MockTransport(handler)), **kw)


@pytest.mark.asyncio
async def test_call_returns_structured_402():
    seen = {}

    def handler(req):
        seen["sig"] = req.headers.get("payment-signature")
        return httpx.Response(402, headers={"PAYMENT-REQUIRED": REQS_B64}, json={})

    async with make_client(handler) as c:
        out = await c.call(EP.url)
    assert out["ok"] is False and out["payment_required"] is True and out["status"] == 402
    assert out["payment_requirements"] == REQS
    assert out["payment_summary"]["pay_to"].lower() == "0xe079a87621f74467a4b3b8411cee3a1c536245da"
    assert out["payment_summary"]["amount_usdc"] == EP.price_usdc
    assert out["paid_attempt"] is False
    assert seen["sig"] is None


@pytest.mark.asyncio
async def test_call_402_falls_back_to_body():
    def handler(req):
        return httpx.Response(402, json=REQS)

    async with make_client(handler) as c:
        out = await c.call(EP.path if sum(e.path == EP.path for e in load_catalog().endpoints) == 1 else EP.url)
    assert out["payment_requirements"] == REQS


@pytest.mark.asyncio
async def test_call_with_payment_signature_success():
    seen = {}

    def handler(req):
        seen["sig"] = req.headers.get("payment-signature")
        seen["query"] = dict(req.url.params)
        return httpx.Response(200, headers={"PAYMENT-RESPONSE": SETTLE_B64}, json={"hello": "world"})

    async with make_client(handler) as c:
        out = await c.call(EP.url, params={"a": 1}, payment_signature="c2ln")
    assert out["ok"] is True and out["data"] == {"hello": "world"}
    assert out["payment_settlement"] == {"success": True, "transaction": "0xabc"}
    assert out["paid_attempt"] is True
    assert seen["sig"] == "c2ln" and seen["query"] == {"a": "1"}


@pytest.mark.asyncio
async def test_call_with_rejected_signature():
    def handler(req):
        return httpx.Response(402, headers={"PAYMENT-REQUIRED": REQS_B64}, json={})

    async with make_client(handler) as c:
        out = await c.call(EP.url, payment_signature="bad")
    assert out["paid_attempt"] is True and "not accepted" in out["next_step"]


@pytest.mark.asyncio
async def test_call_rejects_non_catalog_urls_without_request():
    calls = []

    def handler(req):
        calls.append(req)
        return httpx.Response(200, json={})

    async with make_client(handler) as c:
        for bad in ["https://example.com/", "http://btc-mempool-network-intel.onrender.com/v1/btc-network-brief", "/etc/passwd"]:
            out = await c.call(bad)
            assert out["ok"] is False and "error" in out
        with pytest.raises(EndpointNotAllowedError):
            c._resolve("https://example.com/")
    assert calls == []


@pytest.mark.asyncio
async def test_call_network_error():
    def handler(req):
        raise httpx.ConnectError("boom")

    async with make_client(handler) as c:
        out = await c.call(EP.url)
    assert out["ok"] is False and "ConnectError" in out["error"]


@pytest.mark.asyncio
async def test_inspect_402_never_uses_paying_client(monkeypatch):
    paying_calls = []

    def paying(req):
        paying_calls.append(req)
        return httpx.Response(200, json={"paid": True})

    def plain(req):
        assert req.headers.get("payment-signature") is None
        return httpx.Response(402, headers={"PAYMENT-REQUIRED": REQS_B64}, json={})

    real_async_client = httpx.AsyncClient
    monkeypatch.setattr(httpx, "AsyncClient", lambda *a, **kw: real_async_client(transport=httpx.MockTransport(plain)))
    c = PublicDataDeskClient(http_client=real_async_client(transport=httpx.MockTransport(paying)))
    out = await c.inspect_402(EP.url)
    await c.aclose()
    assert out["status"] == 402 and out["payment_requirements"] == REQS
    assert out["price_usdc"] == EP.price_usdc
    assert paying_calls == []


@pytest.mark.asyncio
async def test_inspect_402_rejects_bad_url():
    out = await PublicDataDeskClient().inspect_402("https://example.com/x")
    assert out["ok"] is False and "error" in out


@pytest.mark.asyncio
async def test_auto_pay_client_marks_paid_attempt():
    def handler(req):
        return httpx.Response(200, json={"ok": 1})

    fake = httpx.AsyncClient(transport=httpx.MockTransport(handler))
    type(fake).__module__  # sanity
    c = PublicDataDeskClient(http_client=fake)
    assert c.auto_pay is False
    out = await c.call(EP.url)
    assert out["ok"] is True and out["paid_attempt"] is False
