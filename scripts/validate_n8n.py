#!/usr/bin/env python3
"""Validate workflows/n8n/*.json: valid JSON, nodes/connections/settings/meta present,
unique node ids/names, connections reference existing nodes, Code node JS parses,
and every HTTP Request URL exists verbatim in catalog.json.

Usage: python3 scripts/validate_n8n.py
"""
import glob
import json
import os
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EXPECTED = ["daily-defi-risk-yield-briefing.json", "stablecoin-l2-tvl-monitor.json", "crypto-funding-oi-alert.json"]


def main():
    cat = json.load(open(os.path.join(ROOT, "catalog.json")))
    urls = {e["url"] for e in cat["endpoints"]}
    errors = []
    files = sorted(glob.glob(os.path.join(ROOT, "workflows", "n8n", "*.json")))
    for name in EXPECTED:
        if not any(os.path.basename(f) == name for f in files):
            errors.append(f"missing {name}")
    for f in files:
        fn = os.path.basename(f)
        errs = []
        try:
            w = json.load(open(f))
        except Exception as ex:  # noqa: BLE001
            errors.append(f"{fn}: invalid JSON: {ex}")
            continue
        for k in ("nodes", "connections", "settings", "meta"):
            if k not in w:
                errs.append(f"missing {k}")
        nodes = w.get("nodes", [])
        names = [n.get("name") for n in nodes]
        ids = [n.get("id") for n in nodes]
        if len(set(names)) != len(names):
            errs.append("duplicate node names")
        if len(set(ids)) != len(ids) or None in ids:
            errs.append("duplicate or missing node ids")
        for n in nodes:
            for k in ("parameters", "name", "type", "typeVersion", "position"):
                if k not in n:
                    errs.append(f"node {n.get('name')}: missing {k}")
        for src, outs in w.get("connections", {}).items():
            if src not in names:
                errs.append(f"connection from unknown node {src}")
            for out in outs.get("main", []):
                for c in out:
                    if c.get("node") not in names:
                        errs.append(f"connection to unknown node {c.get('node')}")
        types = [n.get("type") for n in nodes]
        if "n8n-nodes-base.scheduleTrigger" not in types:
            errs.append("no Schedule Trigger")
        http = [n for n in nodes if n.get("type") == "n8n-nodes-base.httpRequest"]
        used = []
        for n in http:
            u = n["parameters"].get("url")
            used.append(u)
            if u not in urls:
                errs.append(f"{n['name']}: URL not in catalog.json: {u}")
            hdrs = [h.get("name") for h in n["parameters"].get("headerParameters", {}).get("parameters", [])]
            if "PAYMENT-SIGNATURE" not in hdrs:
                errs.append(f"{n['name']}: no PAYMENT-SIGNATURE header")
        for n in nodes:
            if n.get("type") == "n8n-nodes-base.code":
                with tempfile.NamedTemporaryFile("w", suffix=".js", delete=False) as t:
                    t.write("(async () => {\n" + n["parameters"].get("jsCode", "") + "\n})")
                r = subprocess.run(["node", "--check", t.name], capture_output=True, text=True)
                os.unlink(t.name)
                if r.returncode:
                    errs.append(f"{n['name']}: JS syntax error: {r.stderr.strip()[:200]}")
        if fn == "crypto-funding-oi-alert.json" and "n8n-nodes-base.if" not in types:
            errs.append("no IF threshold node")
        status = "OK" if not errs else "FAILED"
        print(f"{fn}: {status} · {len(nodes)} nodes · {len(http)} HTTP requests · {len(set(used))} catalog URLs")
        errors += [f"{fn}: {e}" for e in errs]
    if errors:
        print(f"FAILED ({len(errors)})")
        for e in errors:
            print("  -", e)
        sys.exit(1)
    print("OK")


if __name__ == "__main__":
    main()
