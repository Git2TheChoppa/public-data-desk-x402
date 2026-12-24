#!/usr/bin/env python3
"""Regenerate catalog.json from the PayAI x402 Bazaar discovery index.
Usage: python3 scripts/build_catalog.py   (fetches live Bazaar pages)"""
import json, re, sys, urllib.request, datetime
from urllib.parse import urlparse

PAY_TO = "0xe079A87621f74467A4b3B8411cEe3a1C536245da"
NETWORK = "eip155:8453"
ASSET = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913"
BASE = "https://facilitator.payai.network/discovery/resources"

ECO = re.compile(r"^/v1/(.+)-(ecosystem-brief|tvl-protocols|yields-stablecoins)$")

def fetch_all():
    items, off = [], 0
    while True:
        with urllib.request.urlopen(f"{BASE}?limit=1000&offset={off}", timeout=120) as r:
            d = json.load(r)
        items += d["items"]
        off += 1000
        if off >= d["pagination"]["total"] or not d["items"]:
            return items

def category(host, path):
    m = ECO.match(path)
    if m:
        return "chain-ecosystem"
    h = host.split(".")[0]
    table = [
        ("btc-mempool", "bitcoin-network"), ("solana-network", "network-fees-execution"),
        ("evm-gas", "network-fees-execution"), ("clearca-base", "base-onchain"),
        ("eth-staking", "staking-restaking"), ("restaking", "staking-restaking"),
        ("stablecoin-chain-flow", "stablecoins-flows"), ("rwa-treasuries", "rwa-treasuries"),
        ("token-unlocks", "token-unlocks"), ("defi-funding", "defi-yields-funding"),
        ("defi-lending", "defi-lending"), ("defi-fees", "defi-fundamentals"),
        ("defi-security", "security-governance"), ("dex-token-risk", "dex-token-risk"),
        ("cex-dex", "cex-dex-execution"), ("crypto-oi", "derivatives-microstructure"),
        ("perp-dex", "derivatives-microstructure"), ("crypto-options", "options-volatility"),
        ("crypto-sentiment", "market-regime-sentiment"), ("macro-crypto", "macro-regime"),
        ("prediction-odds", "prediction-markets"), ("polyedge", "prediction-markets"),
        ("filingpulse", "sec-filings"), ("swarmdesk", "agent-bounties"),
    ]
    for k, v in table:
        if h.startswith(k):
            return v
    return "other"

def pack(host, path):
    m = ECO.match(path)
    return f"{m.group(1)}-ecosystem-intel" if m else host.split(".")[0]

def main():
    src = sys.argv[1] if len(sys.argv) > 1 else None
    items = json.load(open(src)) if src else fetch_all()
    if isinstance(items, dict):
        items = items["items"]
    eps = []
    for it in items:
        acc = [a for a in it.get("accepts", []) if a.get("payTo", "").lower() == PAY_TO.lower() and a.get("network") == NETWORK]
        if not acc:
            continue
        url = it["resource"]
        u = urlparse(url)
        if not u.netloc.endswith(".onrender.com"):
            continue
        a = acc[0]
        inp = ((it.get("extensions") or {}).get("bazaar") or {}).get("info", {}).get("input", {})
        e = {
            "url": url,
            "service": u.netloc,
            "path": u.path,
            "method": inp.get("method", "GET"),
            "price_usdc": int(a["amount"]) / 1_000_000,
            "price_atomic": a["amount"],
            "category": category(u.netloc, u.path),
            "pack": pack(u.netloc, u.path),
            "description": (it.get("description") or (it.get("metadata") or {}).get("description") or "").strip(),
            "tags": it.get("tags") or (it.get("metadata") or {}).get("tags") or [],
        }
        if inp.get("queryParams"):
            e["example_query_params"] = inp["queryParams"]
        eps.append(e)
    eps.sort(key=lambda e: (e["service"], e["path"]))
    cats = {}
    for e in eps:
        cats[e["category"]] = cats.get(e["category"], 0) + 1
    out = {
        "provider": "Public Data Desk",
        "name": "Public Data Desk x402 API catalog",
        "description": "Machine-readable index of live Public Data Desk pay-per-call HTTP APIs. Each call is paid in USDC on Base mainnet via the x402 protocol; no API keys or subscriptions.",
        "homepage": "https://github.com/Git2TheChoppa/public-data-desk-x402",
        "protocol": "x402",
        "x402_version": 2,
        "scheme": "exact",
        "network": NETWORK,
        "network_name": "Base mainnet",
        "asset": ASSET,
        "asset_symbol": "USDC",
        "payTo": PAY_TO,
        "facilitator": "https://facilitator.payai.network",
        "bazaar_discovery": BASE,
        "generated_at": datetime.datetime.now(datetime.timezone.utc).replace(microsecond=0).isoformat(),
        "total_endpoints": len(eps),
        "total_services": len({e["service"] for e in eps}),
        "total_packs": len({e["pack"] for e in eps}),
        "categories": dict(sorted(cats.items())),
        "endpoints": eps,
    }
    json.dump(out, open("catalog.json", "w"), indent=2, ensure_ascii=False)
    open("catalog.json", "a").write("\n")
    print(out["total_endpoints"], out["total_services"], out["total_packs"], out["categories"])

if __name__ == "__main__":
    main()
