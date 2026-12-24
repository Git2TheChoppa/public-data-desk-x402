#!/usr/bin/env python3
"""Generate docs/openapi.json (OpenAPI 3.1.0) from catalog.json.

Usage: python3 scripts/build_openapi.py
"""
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CATALOG = os.path.join(ROOT, "catalog.json")
OUT = os.path.join(ROOT, "docs", "openapi.json")
PAGES = "https://git2thechoppa.github.io/public-data-desk-x402/"
REPO = "https://github.com/Git2TheChoppa/public-data-desk-x402"
METHODS = ("get", "post", "put", "patch", "delete")

CAT_TITLES = {
    "agent-bounties": "AI agent bounties",
    "base-onchain": "Base on-chain (gas, tokens, wallets)",
    "bitcoin-network": "Bitcoin network (mempool, fees, hashrate)",
    "cex-dex-execution": "CEX/DEX spreads & execution",
    "chain-ecosystem": "Chain ecosystems (TVL, protocols, yields, stablecoins, briefs)",
    "defi-fundamentals": "DeFi fundamentals (fees, revenue, DEX volume)",
    "defi-lending": "DeFi lending & liquidity stress",
    "defi-yields-funding": "DeFi yields & funding arbitrage",
    "derivatives-microstructure": "Derivatives: open interest, order books, perp DEXs",
    "dex-token-risk": "DEX token risk & trending",
    "macro-regime": "Macro & crypto regime",
    "market-regime-sentiment": "Market sentiment & sector rotation",
    "network-fees-execution": "Network fees & execution costs (EVM, L2, Solana)",
    "options-volatility": "Crypto options & volatility",
    "prediction-markets": "Prediction markets",
    "rwa-treasuries": "RWA & tokenized treasuries",
    "sec-filings": "SEC filings",
    "security-governance": "DeFi security & DAO governance",
    "stablecoins-flows": "Stablecoins, bridges & chain flows",
    "staking-restaking": "ETH staking, LSTs & restaking",
    "token-unlocks": "Token unlocks & emissions",
}


def op_id(method, path):
    slug = re.sub(r"[^A-Za-z0-9]+", "_", path).strip("_")
    return f"{method.lower()}_{slug}"


def summary_of(e):
    d = re.sub(r"\s+", " ", e["description"]).strip()
    first = re.split(r"(?<=[.!?])\s", d, maxsplit=1)[0]
    if len(first) > 140:
        first = first[:140].rsplit(" ", 1)[0].rstrip(",;:") + "…"
    return first


def qtype(v):
    if isinstance(v, bool):
        return {"type": "boolean"}
    if isinstance(v, int):
        return {"type": "integer"}
    if isinstance(v, float):
        return {"type": "number"}
    return {"type": "string"}


def build(c):
    eps = c["endpoints"]
    services = sorted({e["service"] for e in eps})
    cats = sorted({e["category"] for e in eps})
    B = "`"

    spec = {
        "openapi": "3.1.0",
        "info": {
            "title": "Public Data Desk x402 API",
            "version": "1.0.0",
            "summary": f"{len(eps)} pay-per-call HTTP APIs paid in USDC on Base mainnet via x402.",
            "description": (
                f"{c['description']}\n\n"
                f"**{len(eps)} live endpoints** across {c['total_packs']} data packs on {len(services)} services.\n\n"
                "## Payment (x402 v2)\n\n"
                "1. Call an endpoint with no payment. The server answers **HTTP 402 Payment Required** with a base64-encoded "
                f"{B}PAYMENT-REQUIRED{B} header holding the x402 v2 payment requirements.\n"
                f"2. Sign a USDC payment authorization on Base mainnet ({B}{c['network']}{B}, {B}exact{B} scheme) for the requested amount.\n"
                f"3. Retry the same request with the base64 {B}PAYMENT-SIGNATURE{B} header. The facilitator verifies and settles the payment, "
                f"and the server returns **HTTP 200** with JSON and a {B}PAYMENT-RESPONSE{B} header.\n\n"
                f"- Network: {B}{c['network']}{B} ({c['network_name']})\n"
                f"- Asset: {B}{c['asset']}{B} ({c['asset_symbol']}, 6 decimals)\n"
                f"- payTo: {B}{c['payTo']}{B}\n"
                f"- Facilitator: {c['facilitator']}\n"
                f"- Bazaar discovery: {c['bazaar_discovery']}\n\n"
                "Each path is served by exactly one host; the path-level `servers` entry names that host. "
                "Per-endpoint pricing and payment metadata live in the `x-x402` extension on every operation.\n\n"
                f"Catalog: {PAGES}catalog.json · Directory: {PAGES} · Source: {REPO}\n\n"
                "Data is informational only and is not financial, investment, or legal advice."
            ),
            "termsOfService": REPO + "/blob/main/LICENSE",
            "contact": {"name": "Public Data Desk", "url": REPO},
            "license": {"name": "MIT", "identifier": "MIT"},
        },
        "servers": [
            {"url": "https://" + s, "description": s.split(".")[0]} for s in services
        ],
        "tags": [
            {"name": cat, "description": f"{CAT_TITLES.get(cat, cat)} ({c['categories'].get(cat, 0)} endpoints)"}
            for cat in cats
        ],
        "externalDocs": {"description": "Public Data Desk x402 directory", "url": PAGES},
        "paths": {},
        "components": {
            "parameters": {
                "PaymentSignature": {
                    "name": "PAYMENT-SIGNATURE",
                    "in": "header",
                    "required": False,
                    "description": (
                        "Base64-encoded x402 v2 PaymentPayload signed by the payer's wallet. Omit it to receive the HTTP 402 "
                        "challenge; send it on the retry to pay and receive HTTP 200."
                    ),
                    "schema": {"type": "string"},
                }
            },
            "headers": {
                "PaymentRequired": {
                    "description": "Base64-encoded x402 v2 PaymentRequired object (see the PaymentRequired schema).",
                    "schema": {"type": "string", "contentEncoding": "base64"},
                },
                "PaymentResponse": {
                    "description": "Base64-encoded x402 settlement response (success, transaction hash, network, payer).",
                    "schema": {"type": "string", "contentEncoding": "base64"},
                },
            },
            "schemas": {
                "PaymentRequirements": {
                    "type": "object",
                    "description": "One acceptable payment option (x402 v2).",
                    "required": ["scheme", "network", "asset", "amount", "payTo"],
                    "properties": {
                        "scheme": {"type": "string", "const": "exact"},
                        "network": {"type": "string", "description": "CAIP-2 network id", "examples": ["eip155:8453"]},
                        "asset": {"type": "string", "description": "Token contract address"},
                        "amount": {"type": "string", "description": "Price in atomic units (USDC has 6 decimals)"},
                        "payTo": {"type": "string", "description": "Recipient address"},
                        "maxTimeoutSeconds": {"type": "integer"},
                        "extra": {"type": "object", "additionalProperties": True},
                    },
                },
                "PaymentRequired": {
                    "type": "object",
                    "description": "x402 v2 PaymentRequired object, base64-encoded in the PAYMENT-REQUIRED response header.",
                    "required": ["x402Version", "accepts"],
                    "properties": {
                        "x402Version": {"type": "integer", "const": 2},
                        "error": {"type": "string"},
                        "resource": {
                            "type": "object",
                            "properties": {
                                "url": {"type": "string", "format": "uri"},
                                "description": {"type": "string"},
                                "mimeType": {"type": "string"},
                                "serviceName": {"type": "string"},
                                "tags": {"type": "array", "items": {"type": "string"}},
                            },
                        },
                        "accepts": {"type": "array", "items": {"$ref": "#/components/schemas/PaymentRequirements"}},
                        "extensions": {"type": "object", "additionalProperties": True},
                    },
                },
                "PaymentRequiredBody": {
                    "type": "object",
                    "properties": {"error": {"type": "string", "examples": ["Payment required"]}},
                    "additionalProperties": True,
                },
                "JsonResponse": {
                    "type": "object",
                    "description": "Endpoint-specific JSON payload.",
                    "additionalProperties": True,
                },
                "ErrorResponse": {
                    "type": "object",
                    "properties": {"error": {"type": "string"}, "detail": {}},
                    "additionalProperties": True,
                },
            },
            "responses": {
                "PaymentRequired": {
                    "description": "Payment Required. Decode the PAYMENT-REQUIRED header to get the x402 v2 payment requirements, sign, and retry with PAYMENT-SIGNATURE.",
                    "headers": {"PAYMENT-REQUIRED": {"$ref": "#/components/headers/PaymentRequired"}},
                    "content": {
                        "application/json": {"schema": {"$ref": "#/components/schemas/PaymentRequiredBody"}}
                    },
                }
            },
        },
        "x-x402": {
            "x402Version": c["x402_version"],
            "scheme": c["scheme"],
            "network": c["network"],
            "network_name": c["network_name"],
            "asset": c["asset"],
            "asset_symbol": c["asset_symbol"],
            "payTo": c["payTo"],
            "facilitator": c["facilitator"],
            "bazaar_discovery": c["bazaar_discovery"],
        },
        "x-catalog-generated-at": c.get("generated_at"),
    }

    for e in sorted(eps, key=lambda x: (x["path"], x["service"])):
        path = e["path"]
        method = e["method"].lower()
        params = [{"$ref": "#/components/parameters/PaymentSignature"}]
        for k, v in (e.get("example_query_params") or {}).items():
            sch = qtype(v)
            sch["examples"] = [v]
            params.append({
                "name": k,
                "in": "query",
                "required": False,
                "description": f"Optional query parameter. Example: {json.dumps(v)}",
                "schema": sch,
                "example": v,
            })
        price = f"${e['price_usdc']:.2f}"
        op = {
            "operationId": op_id(method, path),
            "tags": [e["category"]],
            "summary": summary_of(e),
            "description": (
                e["description"].strip()
                + f"\n\n**Price:** {price} USDC per call ({e['price_atomic']} atomic units) on {c['network_name']}."
                + f"\n**Pack:** `{e['pack']}` · **Service:** `{e['service']}`"
                + ("\n**Tags:** " + ", ".join(f"`{t}`" for t in e.get("tags") or []) if e.get("tags") else "")
            ),
            "parameters": params,
            "responses": {
                "200": {
                    "description": "Payment verified and settled. JSON result.",
                    "headers": {"PAYMENT-RESPONSE": {"$ref": "#/components/headers/PaymentResponse"}},
                    "content": {"application/json": {"schema": {"$ref": "#/components/schemas/JsonResponse"}}},
                },
                "402": {"$ref": "#/components/responses/PaymentRequired"},
                "400": {
                    "description": "Invalid query parameters.",
                    "content": {"application/json": {"schema": {"$ref": "#/components/schemas/ErrorResponse"}}},
                },
            },
            "x-x402": {
                "x402Version": c["x402_version"],
                "scheme": c["scheme"],
                "network": c["network"],
                "asset": c["asset"],
                "asset_symbol": c["asset_symbol"],
                "payTo": c["payTo"],
                "price_usdc": e["price_usdc"],
                "price_atomic": e["price_atomic"],
                "facilitator": c["facilitator"],
                "resource": e["url"],
            },
            "x-pack": e["pack"],
            "x-service": e["service"],
        }
        if e.get("tags"):
            op["x-tags"] = e["tags"]
        entry = spec["paths"].setdefault(path, {})
        # Each catalog path is unique today. If a path ever repeats on another host,
        # disambiguate with a host-prefixed path so no operation is lost.
        if method in entry:
            host = e["service"].split(".")[0]
            path = "/" + host + e["path"]
            entry = spec["paths"].setdefault(path, {})
            op["operationId"] = op_id(method, path)
        entry["servers"] = [{"url": "https://" + e["service"], "description": e["service"].split(".")[0]}]
        entry[method] = op
    return spec


def main():
    with open(CATALOG) as f:
        c = json.load(f)
    spec = build(c)
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w") as f:
        json.dump(spec, f, indent=2, ensure_ascii=False)
        f.write("\n")
    n = sum(1 for p in spec["paths"].values() for m in p if m in METHODS)
    print(f"wrote {os.path.relpath(OUT, ROOT)}: {len(spec['paths'])} paths, {n} operations")


if __name__ == "__main__":
    main()
