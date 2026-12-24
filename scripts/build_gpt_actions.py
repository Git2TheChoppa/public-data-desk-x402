#!/usr/bin/env python3
"""Generate docs/gpt-actions-openapi.json: a 30-operation OpenAPI 3.1.0 subset of
docs/openapi.json sized for ChatGPT Custom GPT Actions (max 30 operations per schema).

Usage: python3 scripts/build_openapi.py && python3 scripts/build_gpt_actions.py
Validate: python3 scripts/validate_gpt_actions.py
"""
import copy
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CATALOG = os.path.join(ROOT, "catalog.json")
FULL = os.path.join(ROOT, "docs", "openapi.json")
OUT = os.path.join(ROOT, "docs", "gpt-actions-openapi.json")
PAGES = "https://git2thechoppa.github.io/public-data-desk-x402/"
MAX_OPS = 30
METHODS = ("get", "post", "put", "patch", "delete")

# The 30 highest-demand endpoints, in display order. Matched on catalog path.
SELECTED = [
    # Bitcoin network
    "/v1/btc-network-brief",
    "/v1/mempool-fees",
    # Ethereum / EVM / L2 / Solana fees
    "/v1/l1-gas-blobs",
    "/v1/l2-fee-comparison",
    "/v1/execution-cost-brief",
    "/v1/priority-fees-jito",
    "/v1/solana-execution-brief",
    # ETH staking & restaking
    "/v1/eth-staking-brief",
    "/v1/restaking-risk-brief",
    # DeFi yields, funding, lending, fundamentals
    "/v1/defi-yields",
    "/v1/funding-arb",
    "/v1/lending-rates-top",
    "/v1/borrow-stress-brief",
    "/v1/protocol-revenue",
    # Security & token risk
    "/v1/protocol-risk-brief",
    "/v1/token-security",
    # RWA, stablecoins & flows
    "/v1/rwa-allocation-brief",
    "/v1/stablecoin-peg-risk",
    "/v1/chain-capital-rotation",
    # Perp DEXs & derivatives
    "/v1/perp-dex-brief",
    "/v1/oi-leaderboard",
    # Macro, sentiment, prediction markets, unlocks
    "/v1/macro-regime-snapshot",
    "/v1/market-regime-brief",
    "/v1/event-consensus-brief",
    "/v1/upcoming-unlocks",
    # Top L1/L2 ecosystem briefs
    "/v1/base-ecosystem-brief",
    "/v1/ethereum-ecosystem-brief",
    "/v1/solana-ecosystem-brief",
    "/v1/arbitrum-ecosystem-brief",
    "/v1/hyperliquid-ecosystem-brief",
]
assert len(SELECTED) == MAX_OPS and len(set(SELECTED)) == MAX_OPS


def shorten(text, limit):
    text = " ".join(text.split())
    if len(text) <= limit:
        return text
    return text[: limit - 1].rsplit(" ", 1)[0].rstrip(",;:.") + "\u2026"


def build(c, full):
    by_path = {e["path"]: e for e in c["endpoints"]}
    missing = [p for p in SELECTED if p not in by_path]
    if missing:
        raise SystemExit("selected paths missing from catalog: %s" % missing)

    spec = copy.deepcopy(full)
    spec["info"]["title"] = "Public Data Desk x402 API (GPT Actions)"
    spec["info"]["summary"] = (
        "%d top pay-per-call crypto, DeFi and macro endpoints paid in USDC on Base mainnet via x402." % MAX_OPS
    )
    spec["info"]["description"] = (
        "Curated %d-operation subset of the Public Data Desk x402 API for ChatGPT Custom GPT Actions "
        "(Custom GPTs allow at most %d operations per schema).\n\n"
        "Each endpoint is pay-per-call over x402 v2: a request without payment gets HTTP 402 Payment Required "
        "with the payment requirements in the PAYMENT-REQUIRED header; retrying with a signed base64 "
        "PAYMENT-SIGNATURE header returns HTTP 200 JSON.\n\n"
        "Full %d-endpoint spec: %sopenapi.json\n"
        "Catalog: %scatalog.json \u00b7 Directory: %s\n\n"
        "Data is informational only and is not financial, investment, or legal advice."
    ) % (MAX_OPS, MAX_OPS, len(c["endpoints"]), PAGES, PAGES, PAGES)

    paths = {}
    hosts = []
    for p in SELECTED:
        e = by_path[p]
        m = e["method"].lower()
        src = full["paths"].get(p)
        if not src or m not in src:
            raise SystemExit("%s not found in docs/openapi.json; run scripts/build_openapi.py first" % p)
        item = copy.deepcopy(src)
        op = item[m]
        # Keep descriptions compact for GPT action context limits.
        op["description"] = shorten(
            e["description"].strip()
            + " Price: $%.2f USDC per call on %s (x402)." % (e["price_usdc"], c["network_name"]),
            300,
        )
        op["summary"] = shorten(op.get("summary", ""), 120)
        paths[p] = item
        if e["service"] not in hosts:
            hosts.append(e["service"])
    spec["paths"] = paths
    spec["servers"] = [{"url": "https://" + h, "description": h.split(".")[0]} for h in hosts]
    used_tags = {t for item in paths.values() for m in METHODS if m in item for t in item[m].get("tags", [])}
    spec["tags"] = [t for t in spec.get("tags", []) if t["name"] in used_tags]
    spec["x-gpt-actions"] = {
        "max_operations": MAX_OPS,
        "selected_operations": len(paths),
        "selection": "highest-demand DeFi, crypto, macro and chain endpoints",
        "full_spec": PAGES + "openapi.json",
    }
    return spec


def main():
    with open(CATALOG) as f:
        c = json.load(f)
    with open(FULL) as f:
        full = json.load(f)
    spec = build(c, full)
    with open(OUT, "w") as f:
        json.dump(spec, f, indent=2, ensure_ascii=False)
        f.write("\n")
    n = sum(1 for it in spec["paths"].values() for m in METHODS if m in it)
    print("wrote %s: %d paths, %d operations" % (os.path.relpath(OUT, ROOT), len(spec["paths"]), n))


if __name__ == "__main__":
    main()
