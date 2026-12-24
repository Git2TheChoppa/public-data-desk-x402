#!/usr/bin/env python3
"""Validate docs/postman-collection.json against catalog.json.

Usage: python3 scripts/validate_postman.py [path] [--schema postman-v2.1-schema.json]
Checks: valid JSON, v2.1.0 schema URL, folders by category, every catalog endpoint present
exactly once, PAYMENT-SIGNATURE: {{PAYMENT_SIGNATURE}} header, query params from
example_query_params, price in each description, PAYMENT_SIGNATURE collection variable.
Optionally runs the official Postman collection JSON schema if given via --schema.
"""
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SCHEMA = "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"


def qval(v):
    if isinstance(v, bool):
        return "true" if v else "false"
    return str(v)


def main():
    argv = sys.argv[1:]
    schema_file = None
    if "--schema" in argv:
        i = argv.index("--schema")
        schema_file = argv[i + 1]
        argv = argv[:i] + argv[i + 2:]
    path = argv[0] if argv else os.path.join(ROOT, "docs", "postman-collection.json")
    errors = []
    col = json.load(open(path))
    cat = json.load(open(os.path.join(ROOT, "catalog.json")))

    if col.get("info", {}).get("schema") != SCHEMA:
        errors.append("info.schema is not the Postman v2.1.0 schema URL")
    if not isinstance(col.get("item"), list):
        errors.append("item is not a list")
    vars_ = {v.get("key"): v for v in col.get("variable", [])}
    if "PAYMENT_SIGNATURE" not in vars_ or vars_["PAYMENT_SIGNATURE"].get("value") != "":
        errors.append("collection variable PAYMENT_SIGNATURE missing or not empty")

    reqs = []
    folders = 0
    for f in col.get("item", []):
        if "item" not in f:
            errors.append("top-level item %r is not a folder" % f.get("name"))
            continue
        folders += 1
        for it in f["item"]:
            reqs.append((f["name"], it))

    by_url = {e["url"]: e for e in cat["endpoints"]}
    seen = {}
    for fname, it in reqs:
        r = it.get("request", {})
        url = r.get("url", {})
        base = "https://" + ".".join(url.get("host", [])) + "/" + "/".join(url.get("path", []))
        e = by_url.get(base)
        if not e:
            errors.append("%s: %s not in catalog" % (fname, base))
            continue
        seen[base] = seen.get(base, 0) + 1
        if r.get("method") != e["method"]:
            errors.append("%s: method mismatch" % base)
        hdrs = {h.get("key", "").upper(): h.get("value") for h in r.get("header", [])}
        if hdrs.get("PAYMENT-SIGNATURE") != "{{PAYMENT_SIGNATURE}}":
            errors.append("%s: PAYMENT-SIGNATURE header missing" % base)
        want = {k: qval(v) for k, v in (e.get("example_query_params") or {}).items()}
        got = {q.get("key"): q.get("value") for q in url.get("query", [])}
        if want != got:
            errors.append("%s: query params %r != %r" % (base, got, want))
        if ("$%.2f" % e["price_usdc"]) not in r.get("description", ""):
            errors.append("%s: price missing from description" % base)
    for u in by_url:
        if seen.get(u, 0) != 1:
            errors.append("%s present %d times" % (u, seen.get(u, 0)))

    if schema_file:
        try:
            import jsonschema
            jsonschema.validate(col, json.load(open(schema_file)))
            print("official Postman v2.1.0 JSON schema: OK")
        except ImportError:
            print("jsonschema not installed; skipped official schema check")
        except Exception as ex:
            errors.append("official schema: %s" % str(ex)[:300])

    print("folders: %d; requests: %d; catalog endpoints: %d" % (folders, len(reqs), len(by_url)))
    for f in col.get("item", []):
        print("  %-60s %d" % (f.get("name"), len(f.get("item", []))))
    if errors:
        print("ERRORS:")
        for e in errors:
            print("  -", e)
        sys.exit(1)
    print("postman-collection.json: VALID")


if __name__ == "__main__":
    main()
