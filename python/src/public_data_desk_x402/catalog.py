"""Catalog loading, search and URL allowlisting for Public Data Desk x402 endpoints.

The full catalog.json is bundled inside the package, so this works offline
and from an installed wheel.
"""

from __future__ import annotations

import json
from dataclasses import dataclass, field
from importlib import resources
from pathlib import Path
from typing import Any, Mapping
from urllib.parse import urlsplit, urlunsplit

ALLOWED_HOST_SUFFIX = ".onrender.com"


@dataclass(frozen=True)
class Endpoint:
    url: str
    service: str
    path: str
    method: str
    price_usdc: float
    price_atomic: str
    category: str
    pack: str
    description: str
    tags: tuple[str, ...] = field(default_factory=tuple)
    example_query_params: Mapping[str, Any] | None = None

    @classmethod
    def from_dict(cls, d: Mapping[str, Any]) -> "Endpoint":
        return cls(
            url=d["url"],
            service=d["service"],
            path=d["path"],
            method=d.get("method", "GET"),
            price_usdc=float(d["price_usdc"]),
            price_atomic=str(d["price_atomic"]),
            category=d["category"],
            pack=d["pack"],
            description=d.get("description", ""),
            tags=tuple(d.get("tags", [])),
            example_query_params=d.get("example_query_params"),
        )

    def to_dict(self) -> dict[str, Any]:
        out: dict[str, Any] = {
            "url": self.url,
            "service": self.service,
            "path": self.path,
            "method": self.method,
            "price_usdc": self.price_usdc,
            "price_atomic": self.price_atomic,
            "category": self.category,
            "pack": self.pack,
            "description": self.description,
            "tags": list(self.tags),
        }
        if self.example_query_params is not None:
            out["example_query_params"] = dict(self.example_query_params)
        return out


@dataclass(frozen=True)
class Catalog:
    provider: str
    network: str
    asset: str
    pay_to: str
    facilitator: str
    generated_at: str
    endpoints: tuple[Endpoint, ...]
    raw: Mapping[str, Any] = field(repr=False, default_factory=dict)

    @property
    def categories(self) -> dict[str, int]:
        counts: dict[str, int] = {}
        for e in self.endpoints:
            counts[e.category] = counts.get(e.category, 0) + 1
        return dict(sorted(counts.items()))

    def __len__(self) -> int:
        return len(self.endpoints)


_DEFAULT: Catalog | None = None


def _parse(data: Mapping[str, Any]) -> Catalog:
    return Catalog(
        provider=data.get("provider", "Public Data Desk"),
        network=data.get("network", "eip155:8453"),
        asset=data.get("asset", ""),
        pay_to=data.get("payTo", ""),
        facilitator=data.get("facilitator", ""),
        generated_at=data.get("generated_at", ""),
        endpoints=tuple(Endpoint.from_dict(e) for e in data["endpoints"]),
        raw=data,
    )


def load_catalog(path: str | Path | None = None) -> Catalog:
    """Load a catalog from path, or the bundled catalog.json when omitted."""
    global _DEFAULT
    if path is not None:
        return _parse(json.loads(Path(path).read_text(encoding="utf-8")))
    if _DEFAULT is None:
        text = resources.files(__package__).joinpath("catalog.json").read_text(encoding="utf-8")
        _DEFAULT = _parse(json.loads(text))
    return _DEFAULT


def _catalog(catalog: Catalog | None) -> Catalog:
    return catalog if catalog is not None else load_catalog()


def list_categories(catalog: Catalog | None = None) -> list[str]:
    """Sorted list of category slugs."""
    return list(_catalog(catalog).categories)


def search_endpoints(
    query: str | None = None,
    category: str | None = None,
    max_price_usdc: float | None = None,
    limit: int = 20,
    *,
    catalog: Catalog | None = None,
) -> list[Endpoint]:
    """Keyword search over path, pack, tags, category and description.

    All whitespace-separated terms must match somewhere. category matches a
    category slug or a pack name (case-insensitive). Results are ranked by
    relevance (path/pack > tags > category > description).
    """
    cat = _catalog(catalog)
    terms = [t for t in (query or "").lower().split() if t]
    want = (category or "").strip().lower()
    limit = max(1, min(int(limit), 200))
    scored: list[tuple[int, str, Endpoint]] = []
    for e in cat.endpoints:
        if want and e.category.lower() != want and e.pack.lower() != want:
            continue
        if max_price_usdc is not None and e.price_usdc > float(max_price_usdc) + 1e-12:
            continue
        score = 0
        if terms:
            path = (e.path + " " + e.pack).lower()
            tags = " ".join(e.tags).lower()
            desc = e.description.lower()
            ok = True
            for t in terms:
                s = 0
                if t in path:
                    s += 5
                if t in tags:
                    s += 3
                if t in e.category.lower():
                    s += 2
                if t in desc:
                    s += 1
                if s == 0:
                    ok = False
                    break
                score += s
            if not ok:
                continue
        scored.append((score, e.url, e))
    scored.sort(key=lambda x: (-x[0], x[1]))
    return [e for _, _, e in scored[:limit]]


@dataclass(frozen=True)
class Resolved:
    ok: bool
    endpoint: Endpoint | None = None
    url: str | None = None
    error: str | None = None


def resolve_endpoint(url_or_path: str, catalog: Catalog | None = None) -> Resolved:
    """Validate that url_or_path is a catalogued Public Data Desk endpoint.

    Accepts a full https://<service>.onrender.com/v1/... URL or a bare path
    such as /v1/mempool-fees (only if that path is unique across services).
    Only https URLs on *.onrender.com hosts listed in the catalog are allowed.
    """
    cat = _catalog(catalog)
    raw = (url_or_path or "").strip()
    if not raw:
        return Resolved(False, error="Empty URL or path")

    if raw.startswith("/"):
        head, _, query = raw.partition("?")
        query = query.split("#", 1)[0]
        path = head.split("#", 1)[0].rstrip("/") or "/"
        matches = [e for e in cat.endpoints if e.path == path]
        if not matches:
            return Resolved(False, error=f"{path} is not a listed Public Data Desk x402 endpoint. Use search_endpoints to find valid paths.")
        if len(matches) > 1:
            return Resolved(False, error=f"{path} exists on several services; pass the full URL: " + ", ".join(m.url for m in matches))
        e = matches[0]
        return Resolved(True, e, e.url + ("?" + query if query else ""))

    try:
        parts = urlsplit(raw)
        port = parts.port
    except ValueError:
        return Resolved(False, error=f"Invalid URL: {raw}")
    if not parts.scheme or not parts.netloc:
        return Resolved(False, error=f"Invalid URL: {raw} (use a full https URL or a /v1/... path)")
    if parts.scheme != "https":
        return Resolved(False, error="Only https:// URLs are allowed")
    if parts.username or parts.password or port is not None:
        return Resolved(False, error="Credentials and custom ports are not allowed")
    host = (parts.hostname or "").lower()
    if not host.endswith(ALLOWED_HOST_SUFFIX):
        return Resolved(False, error=f"Host {host} is not an allowed *.onrender.com Public Data Desk service")
    path = parts.path.rstrip("/") or "/"
    for e in cat.endpoints:
        if e.service.lower() == host and e.path == path:
            return Resolved(True, e, urlunsplit(("https", host, path, parts.query, "")))
    return Resolved(False, error=f"{host}{path} is not a listed Public Data Desk x402 endpoint. Use search_endpoints to find valid URLs.")


def get_endpoint(url_or_path: str, catalog: Catalog | None = None) -> Endpoint | None:
    """Return the catalog entry for a URL or path, or None if not listed."""
    r = resolve_endpoint(url_or_path, catalog)
    return r.endpoint if r.ok else None
