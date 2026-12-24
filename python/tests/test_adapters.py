import importlib
import json
import sys
import types

import httpx
import pytest

from public_data_desk_x402 import load_catalog
from public_data_desk_x402.client import PublicDataDeskClient

EP = load_catalog().endpoints[0]


def mock_client():
    def handler(req):
        if req.headers.get("payment-signature"):
            return httpx.Response(200, json={"paid": True})
        import base64

        reqs = base64.b64encode(json.dumps({"accepts": [{"payTo": "0x1", "amount": "10000"}]}).encode()).decode()
        return httpx.Response(402, headers={"PAYMENT-REQUIRED": reqs}, json={})

    return PublicDataDeskClient(http_client=httpx.AsyncClient(transport=httpx.MockTransport(handler)))


# ------------------------------------------------------------- fake frameworks
class FakeStructuredTool:
    def __init__(self, coroutine, name, description):
        self.coroutine, self.name, self.description = coroutine, name, description

    @classmethod
    def from_function(cls, coroutine=None, name=None, description=None, **kw):
        return cls(coroutine, name, description)


class FakeBaseTool:
    name: str = ""
    description: str = ""

    def run(self, **kw):
        return self._run(**kw)


def fake_function_tool(name_override=None, description_override=None, **kw):
    def deco(fn):
        fn.name = name_override or fn.__name__
        fn.description = description_override or (fn.__doc__ or "")
        return fn

    return deco


@pytest.fixture
def fake_frameworks(monkeypatch):
    lc = types.ModuleType("langchain_core")
    lc_tools = types.ModuleType("langchain_core.tools")
    lc_tools.StructuredTool = FakeStructuredTool
    lc.tools = lc_tools
    crew = types.ModuleType("crewai")
    crew_tools = types.ModuleType("crewai.tools")
    crew_tools.BaseTool = FakeBaseTool
    crew.tools = crew_tools
    agents = types.ModuleType("agents")
    agents.function_tool = fake_function_tool
    for name, mod in {"langchain_core": lc, "langchain_core.tools": lc_tools, "crewai": crew, "crewai.tools": crew_tools, "agents": agents}.items():
        monkeypatch.setitem(sys.modules, name, mod)
    for m in ["public_data_desk_x402.adapters.langchain", "public_data_desk_x402.adapters.crewai", "public_data_desk_x402.adapters.openai_agents"]:
        importlib.import_module(m)
    yield


def _real_installed(name):
    return name in sys.modules and not isinstance(getattr(sys.modules[name], "__getattr__", None), types.FunctionType) and getattr(sys.modules[name], "__file__", None) is None


# ----------------------------------------------------------------- langchain
@pytest.mark.asyncio
async def test_langchain_tools(fake_frameworks):
    from public_data_desk_x402.adapters.langchain import get_langchain_tools

    tools = get_langchain_tools(mock_client())
    assert [t.name for t in tools] == ["search_public_data_desk", "call_public_data_desk"]
    res = await tools[0].coroutine(query="bitcoin", limit=3)
    assert res["count"] <= 3 and res["results"]
    out = await tools[1].coroutine(url_or_path=EP.url)
    assert out["status"] == 402 and out["payment_required"] is True
    paid = await tools[1].coroutine(url_or_path=EP.url, payment_signature="sig")
    assert paid["ok"] is True


# -------------------------------------------------------------------- crewai
def test_crewai_tools(fake_frameworks):
    from public_data_desk_x402.adapters.crewai import get_crewai_tools

    tools = get_crewai_tools(mock_client())
    assert [t.name for t in tools] == ["search_public_data_desk", "call_public_data_desk"]
    res = json.loads(tools[0].run(query="flare", category="chain-ecosystem", limit=5))
    assert res["count"] >= 1 and all(r["category"] == "chain-ecosystem" for r in res["results"])
    out = json.loads(tools[1].run(url_or_path=EP.url))
    assert out["status"] == 402
    bad = json.loads(tools[1].run(url_or_path="https://example.com/"))
    assert bad["ok"] is False


@pytest.mark.asyncio
async def test_crewai_tools_inside_running_loop(fake_frameworks):
    from public_data_desk_x402.adapters.crewai import get_crewai_tools

    tools = get_crewai_tools(mock_client())
    out = json.loads(tools[1].run(url_or_path=EP.url, payment_signature="sig"))
    assert out["ok"] is True


# -------------------------------------------------------------- openai agents
@pytest.mark.asyncio
async def test_openai_agents_tools(fake_frameworks):
    from public_data_desk_x402.adapters.openai_agents import get_openai_agent_tools

    tools = get_openai_agent_tools(mock_client())
    assert [t.name for t in tools] == ["search_public_data_desk", "call_public_data_desk"]
    res = json.loads(await tools[0](query="mempool"))
    assert res["results"]
    out = json.loads(await tools[1](url_or_path=EP.url))
    assert out["status"] == 402


# --------------------------------------------------------- lazy import errors
@pytest.mark.parametrize(
    "module,func,pkg",
    [
        ("public_data_desk_x402.adapters.langchain", "get_langchain_tools", "langchain_core"),
        ("public_data_desk_x402.adapters.crewai", "get_crewai_tools", "crewai"),
        ("public_data_desk_x402.adapters.openai_agents", "get_openai_agent_tools", "agents"),
    ],
)
def test_missing_framework_raises_helpful_error(monkeypatch, module, func, pkg):
    try:
        importlib.import_module(pkg)
        pytest.skip(f"{pkg} installed")
    except ImportError:
        pass
    for k in [k for k in sys.modules if k == pkg or k.startswith(pkg + ".")]:
        monkeypatch.delitem(sys.modules, k)
    monkeypatch.setitem(sys.modules, pkg, None)  # forces ImportError
    mod = importlib.import_module(module)
    with pytest.raises(ImportError, match="pip install"):
        getattr(mod, func)()


def test_adapters_package_imports_without_frameworks():
    import public_data_desk_x402.adapters as a

    assert set(a.__all__) == {"get_crewai_tools", "get_langchain_tools", "get_openai_agent_tools"}
