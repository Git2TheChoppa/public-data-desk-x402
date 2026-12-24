#!/usr/bin/env python3
"""Validate docs/openapi.json against catalog.json.

Usage: python3 scripts/validate_openapi.py [path/to/openapi.json]
Runs the official openapi-spec-validator if it is installed, plus structural checks:
valid JSON, openapi == 3.1.0, every catalog endpoint present, unique operationIds,
resolvable $refs, PAYMENT-SIGNATURE parameter, 200/402 responses, x-x402 metadata.
"""
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
METHODS = ("get", "post", "put", "patch", "delete")


def resolve(spec, ref):
    if not ref.startswith("#/"):
        raise KeyError(ref)
    node = spec
    for part in ref[2:].split("/"):
        part = part.replace("~1", "/").replace("~0", "~")
        node = node[part]
    return node


def walk_refs(node, out):
    if isinstance(node, dict):
        if "$ref" in node:
            out.append(node["$ref"])
        for v in node.values():
            walk_refs(v, out)
    elif isinstance(node, list):
        for v in node:
            walk_refs(v, out)


def main():
    path = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "docs", "openapi.json")
    errors = []
    with open(path) as f:
        spec = json.load(f)
    with open(os.path.join(ROOT, "catalog.json")) as f:
        cat = json.load(f)

    if spec.get("openapi") != "3.1.0":
        errors.append(f"openapi is {spec.get('openapi')!r}, expected '3.1.0'")
    for k in ("info", "paths"):
        if k not in spec:
            errors.append(f"missing {k}")
    if spec.get("info", {}).get("title") != "Public Data Desk x402 API":
        errors.append("info.title mismatch")

    ops = []
    for p, item in spec.get("paths", {}).items():
        for m in METHODS:
            if m in item:
                ops.append((p, m, item[m], item.get("servers")))
    expected = len(cat["endpoints"])
    if len(ops) != expected:
        errors.append(f"{len(ops)} operations, expected {expected}")

    ids = [op.get("operationId") for _, _, op, _ in ops]
    if None in ids:
        errors.append("operation without operationId")
    if len(set(ids)) != len(ids):
        errors.append("duplicate operationIds")

    by_url = {}
    for p, m, op, servers in ops:
        res = op.get("x-x402", {}).get("resource")
        by_url[res] = (p, m, op, servers)

    for e in cat["endpoints"]:
        hit = by_url.get(e["url"])
        if not hit:
            errors.append(f"missing endpoint {e['url']}")
            continue
        p, m, op, servers = hit
        if m != e["method"].lower():
            errors.append(f"{e['url']}: method mismatch")
        host = (servers or spec.get("servers") or [{}])[0].get("url", "")
        if host.rstrip("/") + p.split("/" + e["service"].split(".")[0], 1)[-1] != e["url"] and host + e["path"] != e["url"]:
            errors.append(f"{e['url']}: server {host} + path {p} mismatch")
        names = []
        for prm in op.get("parameters", []):
            if "$ref" in prm:
                prm = resolve(spec, prm["$ref"])
            names.append((prm.get("name"), prm.get("in")))
        if ("PAYMENT-SIGNATURE", "header") not in names:
            errors.append(f"{e['url']}: no PAYMENT-SIGNATURE header parameter")
        for q in (e.get("example_query_params") or {}):
            if (q, "query") not in names:
                errors.append(f"{e['url']}: missing query param {q}")
        if "200" not in op.get("responses", {}) or "402" not in op.get("responses", {}):
            errors.append(f"{e['url']}: missing 200/402 response")
        else:
            r402 = op["responses"]["402"]
            if "$ref" in r402:
                r402 = resolve(spec, r402["$ref"])
            if "PAYMENT-REQUIRED" not in r402.get("headers", {}):
                errors.append(f"{e['url']}: 402 lacks PAYMENT-REQUIRED header")
        x = op.get("x-x402", {})
        for k, v in (("network", cat["network"]), ("asset", cat["asset"]), ("payTo", cat["payTo"]),
                     ("price_usdc", e["price_usdc"]), ("price_atomic", e["price_atomic"]),
                     ("facilitator", cat["facilitator"])):
            if x.get(k) != v:
                errors.append(f"{e['url']}: x-x402.{k} = {x.get(k)!r}, expected {v!r}")
        if e["category"] not in op.get("tags", []):
            errors.append(f"{e['url']}: category tag missing")

    refs = []
    walk_refs(spec, refs)
    for ref in set(refs):
        try:
            resolve(spec, ref)
        except Exception:
            errors.append(f"unresolvable $ref {ref}")

    official = "skipped (openapi-spec-validator not installed)"
    try:
        from openapi_spec_validator import validate
        from openapi_spec_validator.readers import read_from_filename
        d, _ = read_from_filename(path)
        validate(d)
        official = "passed"
    except ImportError:
        pass
    except Exception as ex:  # noqa: BLE001
        official = "FAILED"
        errors.append(f"openapi-spec-validator: {ex}")

    print(f"file: {path}")
    print(f"openapi: {spec.get('openapi')}  paths: {len(spec.get('paths', {}))}  operations: {len(ops)}  unique operationIds: {len(set(ids))}")
    print(f"servers: {len(spec.get('servers', []))}  tags: {len(spec.get('tags', []))}  $refs checked: {len(set(refs))}")
    print(f"openapi-spec-validator: {official}")
    if errors:
        print(f"FAILED ({len(errors)} errors)")
        for x in errors[:50]:
            print("  -", x)
        sys.exit(1)
    print("OK")


if __name__ == "__main__":
    main()
