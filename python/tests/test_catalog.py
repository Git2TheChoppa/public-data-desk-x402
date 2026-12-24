import json
from pathlib import Path

import pytest

from public_data_desk_x402 import catalog as cat_mod
from public_data_desk_x402 import get_endpoint, list_categories, load_catalog, resolve_endpoint, search_endpoints
from public_data_desk_x402.client import PublicDataDeskClient

ROOT = Path(__file__).resolve().parents[2]
PKG_CATALOG = Path(cat_mod.__file__).with_name("catalog.json")


def test_bundled_catalog_loads_186_endpoints():
    c = load_catalog()
    assert len(c) == 186
    assert c.provider == "Public Data Desk"
    assert c.network == "eip155:8453"
    assert c.pay_to.lower() == "0xe079a87621f74467a4b3b8411cee3a1c536245da"
    assert len({e.url for e in c.endpoints}) == 186


def test_bundled_catalog_matches_repo_root():
    root = ROOT / "catalog.json"
    if not root.exists():
        pytest.skip("repo root catalog not present (installed package)")
    assert json.loads(PKG_CATALOG.read_text()) == json.loads(root.read_text())


def test_load_catalog_from_path():
    c = load_catalog(PKG_CATALOG)
    assert len(c) == 186


def test_list_categories():
    cats = list_categories()
    assert cats == sorted(cats)
    assert "chain-ecosystem" in cats
    assert sum(load_catalog().categories.values()) == 186
    assert PublicDataDeskClient().list_categories()["chain-ecosystem"] == 120


def test_search_default_limit():
    assert len(search_endpoints()) == 20
    assert len(search_endpoints(limit=500)) == 186
    assert len(search_endpoints(limit=0)) == 1


def test_search_query_matches_all_terms():
    res = search_endpoints("bitcoin mempool", limit=50)
    assert res
    for e in res:
        blob = " ".join([e.path, e.pack, " ".join(e.tags), e.category, e.description]).lower()
        assert "bitcoin" in blob and "mempool" in blob


def test_search_category_filter():
    res = search_endpoints(category="bitcoin-network", limit=200)
    assert len(res) == 3
    assert all(e.category == "bitcoin-network" for e in res)
    # pack name also accepted, case-insensitive
    pack = load_catalog().endpoints[0].pack
    assert all(e.pack == pack for e in search_endpoints(category=pack.upper(), limit=200))
    assert search_endpoints(category="no-such-category") == []


def test_search_max_price():
    res = search_endpoints(max_price_usdc=0.01, limit=200)
    assert res and all(e.price_usdc <= 0.01 for e in res)
    assert len(res) < 186


def test_search_no_match():
    assert search_endpoints("zzzzqqqxxx") == []


def test_search_ranking_prefers_path():
    res = search_endpoints("flare", limit=10)
    assert res and all("flare" in e.path for e in res[:3])


def test_client_search_returns_dicts():
    out = PublicDataDeskClient().search_endpoints("stablecoin", limit=3)
    assert len(out) <= 3 and all(isinstance(x, dict) and "url" in x for x in out)


def test_get_endpoint_by_url_and_path():
    e = load_catalog().endpoints[0]
    assert get_endpoint(e.url) == e
    same_path = [x for x in load_catalog().endpoints if x.path == e.path]
    if len(same_path) == 1:
        assert get_endpoint(e.path) == e
    assert get_endpoint("https://example.com/v1/nope") is None


@pytest.mark.parametrize(
    "bad",
    [
        "http://btc-mempool-network-intel.onrender.com/v1/btc-network-brief",
        "https://evil.example.com/v1/btc-network-brief",
        "https://btc-mempool-network-intel.onrender.com.evil.com/v1/btc-network-brief",
        "https://onrender.com/v1/btc-network-brief",
        "https://user:pw@btc-mempool-network-intel.onrender.com/v1/btc-network-brief",
        "https://btc-mempool-network-intel.onrender.com:8443/v1/btc-network-brief",
        "https://btc-mempool-network-intel.onrender.com/v1/not-listed",
        "https://btc-mempool-network-intel.onrender.com/",
        "ftp://btc-mempool-network-intel.onrender.com/v1/btc-network-brief",
        "/v1/not-listed",
        "v1/btc-network-brief",
        "",
        "   ",
    ],
)
def test_allowlist_rejects(bad):
    r = resolve_endpoint(bad)
    assert not r.ok and r.error


def test_allowlist_accepts_every_catalog_url():
    for e in load_catalog().endpoints:
        r = resolve_endpoint(e.url)
        assert r.ok and r.endpoint == e and r.url == e.url


def test_allowlist_normalizes_trailing_slash_case_and_keeps_query():
    r = resolve_endpoint("https://BTC-mempool-network-intel.onrender.com/v1/btc-network-brief/?x=1")
    assert r.ok
    assert r.url == "https://btc-mempool-network-intel.onrender.com/v1/btc-network-brief?x=1"


def test_bare_path_resolution():
    paths = [e.path for e in load_catalog().endpoints]
    unique = next(p for p in paths if paths.count(p) == 1)
    assert resolve_endpoint(unique).ok
    dup = next((p for p in paths if paths.count(p) > 1), None)
    if dup:
        r = resolve_endpoint(dup)
        assert not r.ok and "several services" in r.error
