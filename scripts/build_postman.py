#!/usr/bin/env python3
"""Generate docs/postman-collection.json (Postman Collection v2.1.0) from catalog.json.

Usage: python3 scripts/build_postman.py
Validate: python3 scripts/validate_postman.py
"""
import json
import os
import sys
import uuid

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_openapi import CAT_TITLES  # noqa: E402  (shared category titles)

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CATALOG = os.path.join(ROOT, "catalog.json")
OUT = os.path.join(ROOT, "docs", "postman-collection.json")
PAGES = "https://git2thechoppa.github.io/public-data-desk-x402/"
REPO = "https://github.com/Git2TheChoppa/public-data-desk-x402"
SCHEMA = "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
NS = uuid.UUID("6f1c2a8e-3b4d-4e5f-9a6b-7075626c6963")  # stable ids so rebuilds are deterministic


def sid(*parts):
    return str(uuid.uuid5(NS, "|".join(parts)))


def qval(v):
    if isinstance(v, bool):
        return "true" if v else "false"
    return str(v)


def request_item(c, e):
    price = "$%.2f" % e["price_usdc"]
    qp = e.get("example_query_params") or {}
    query = [
        {"key": k, "value": qval(v), "description": "Example value from the catalog."}
        for k, v in qp.items()
    ]
    raw = e["url"] + ("?" + "&".join("%s=%s" % (q["key"], q["value"]) for q in query) if query else "")
    url = {
        "raw": raw,
        "protocol": "https",
        "host": e["service"].split("."),
        "path": [p for p in e["path"].split("/") if p],
    }
    if query:
        url["query"] = query
    desc = (
        "%s\n\n**Price:** %s USDC per call (%s atomic units) on %s.\n"
        "**Pack:** `%s` - **Service:** `%s`\n\n"
        "Leave `PAYMENT_SIGNATURE` empty to inspect the HTTP 402 challenge (the `PAYMENT-REQUIRED` header holds the "
        "base64 x402 v2 payment requirements). To make a paid call, set the collection variable "
        "`PAYMENT_SIGNATURE` to a signed base64 x402 PaymentPayload and resend."
    ) % (e["description"].strip(), price, e["price_atomic"], c["network_name"], e["pack"], e["service"])
    return {
        "name": "%s %s (%s)" % (e["method"], e["path"], price),
        "id": sid("req", e["url"]),
        "request": {
            "method": e["method"],
            "header": [
                {
                    "key": "PAYMENT-SIGNATURE",
                    "value": "{{PAYMENT_SIGNATURE}}",
                    "description": "Base64 x402 v2 PaymentPayload. Empty = 402 inspection.",
                },
                {"key": "Accept", "value": "application/json"},
            ],
            "url": url,
            "description": desc,
        },
        "response": [],
    }


def build(c):
    eps = c["endpoints"]
    cats = sorted({e["category"] for e in eps})
    folders = []
    for cat in cats:
        items = [request_item(c, e) for e in sorted((x for x in eps if x["category"] == cat), key=lambda x: x["path"])]
        folders.append({
            "name": "%s (%d)" % (CAT_TITLES.get(cat, cat), len(items)),
            "id": sid("folder", cat),
            "description": "Category `%s`: %d pay-per-call x402 endpoints." % (cat, len(items)),
            "item": items,
        })
    desc = (
        "Public Data Desk x402 API: all %d live pay-per-call endpoints across %d data packs, grouped by category.\n\n"
        "Every request is paid per call in %s on %s (%s) via x402 v2.\n\n"
        "**How to use**\n"
        "1. Send any request with the collection variable `PAYMENT_SIGNATURE` left empty. The server answers "
        "**HTTP 402 Payment Required**; decode the `PAYMENT-REQUIRED` response header to see the price, asset and payTo.\n"
        "2. Sign the x402 payment with an x402 client and put the base64 `PAYMENT-SIGNATURE` value into the "
        "`PAYMENT_SIGNATURE` collection variable.\n"
        "3. Resend. The server returns HTTP 200 JSON and a `PAYMENT-RESPONSE` header with the settlement result.\n\n"
        "- payTo: `%s`\n- Asset: `%s` (%s)\n- Facilitator: %s\n\n"
        "Directory: %s\nOpenAPI 3.1: %sopenapi.json\nSource: %s\n\n"
        "Data is informational only and is not financial, investment, or legal advice."
    ) % (len(eps), c["total_packs"], c["asset_symbol"], c["network_name"], c["network"], c["payTo"],
         c["asset"], c["asset_symbol"], c["facilitator"], PAGES, PAGES, REPO)
    return {
        "info": {
            "_postman_id": sid("collection", "public-data-desk-x402"),
            "name": "Public Data Desk x402 API",
            "description": desc,
            "schema": SCHEMA,
        },
        "item": folders,
        "variable": [
            {
                "key": "PAYMENT_SIGNATURE",
                "value": "",
                "type": "string",
                "description": "Base64 x402 v2 PaymentPayload. Empty by default (402 inspection); set for paid calls.",
            }
        ],
    }


def main():
    with open(CATALOG) as f:
        c = json.load(f)
    col = build(c)
    with open(OUT, "w") as f:
        json.dump(col, f, indent=2, ensure_ascii=False)
        f.write("\n")
    n = sum(len(f["item"]) for f in col["item"])
    print("wrote %s: %d folders, %d requests" % (os.path.relpath(OUT, ROOT), len(col["item"]), n))


if __name__ == "__main__":
    main()
