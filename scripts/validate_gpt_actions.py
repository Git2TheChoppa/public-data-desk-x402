#!/usr/bin/env python3
"""Validate docs/gpt-actions-openapi.json.

Usage: python3 scripts/validate_gpt_actions.py [path]
Checks: valid JSON, OpenAPI 3.1.0 (official openapi-spec-validator when installed),
exactly 30 operations, unique operationIds, every operation maps to a catalog endpoint,
path-level servers match the endpoint host, PAYMENT-SIGNATURE parameter, 200/402 responses,
x-x402 metadata, resolvable $refs.
"""
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
METHODS = ("get", "post", "put", "patch", "delete")


def walk_refs(node, out):
    if isinstance(node, dict):
        if "$ref" in node:
            out.append(node["$ref"])
        for v in node.values():
            walk_refs(v, out)
    elif isinstance(node, list):
        for v in node:
            walk_refs(v, out)


def resolve(spec, ref):
    node = spec
    for part in ref[2:].split("/"):
        node = node[part.replace("~1", "/").replace("~0", "~")]
    return node


def main():
    path = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "docs", "gpt-actions-openapi.json")
    errors = []
    spec = json.load(open(path))
    cat = json.load(open(os.path.join(ROOT, "catalog.json")))
    by_path = {e["path"]: e for e in cat["endpoints"]}

    if spec.get("openapi") != "3.1.0":
        errors.append("openapi is %r" % spec.get("openapi"))
    if "Public Data Desk" not in spec.get("info", {}).get("title", ""):
        errors.append("info.title missing Public Data Desk")

    try:
        from openapi_spec_validator import validate
        validate(spec)
        osv = "openapi-spec-validator: OK"
    except ImportError:
        osv = "openapi-spec-validator not installed; structural checks only"
    except Exception as ex:
        osv = "openapi-spec-validator FAILED"
        errors.append("openapi-spec-validator: %s" % ex)

    ops, ids = [], []
    for p, item in spec.get("paths", {}).items():
        for m in METHODS:
            if m in item:
                ops.append((p, m, item[m], item.get("servers")))
                ids.append(item[m].get("operationId"))
    if len(ops) != 30:
        errors.append("%d operations, expected 30" % len(ops))
    if len(ids) != len(set(ids)) or None in ids:
        errors.append("operationIds not unique or missing")
    for p, m, op, servers in ops:
        e = by_path.get(p)
        if not e:
            errors.append("%s not in catalog" % p)
            continue
        if not servers or servers[0].get("url") != "https://" + e["service"]:
            errors.append("%s: path-level servers mismatch" % p)
        names = [x.get("name") or x.get("$ref", "") for x in op.get("parameters", [])]
        if not any("PAYMENT-SIGNATURE" in n or n.endswith("PaymentSignature") for n in names):
            errors.append("%s: missing PAYMENT-SIGNATURE parameter" % p)
        if "200" not in op.get("responses", {}) or "402" not in op.get("responses", {}):
            errors.append("%s: missing 200/402 response" % p)
        x = op.get("x-x402", {})
        if x.get("payTo") != cat["payTo"] or x.get("price_usdc") != e["price_usdc"]:
            errors.append("%s: x-x402 metadata mismatch" % p)
    refs = []
    walk_refs(spec, refs)
    for r in refs:
        try:
            resolve(spec, r)
        except Exception:
            errors.append("unresolvable $ref %s" % r)

    print(osv)
    print("operations: %d; unique operationIds: %d; refs: %d" % (len(ops), len(set(ids)), len(refs)))
    for p, m, op, servers in ops:
        print("  %-4s %-36s %s  $%.2f" % (m.upper(), p, servers[0]["url"] if servers else "-", op["x-x402"]["price_usdc"]))
    if errors:
        print("ERRORS:")
        for e in errors:
            print("  -", e)
        sys.exit(1)
    print("gpt-actions-openapi.json: VALID")


if __name__ == "__main__":
    main()
