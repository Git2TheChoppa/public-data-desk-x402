"""Public Data Desk x402: discover and call pay-per-call Public Data Desk APIs from Python."""

from .catalog import (
    Catalog,
    Endpoint,
    get_endpoint,
    list_categories,
    load_catalog,
    resolve_endpoint,
    search_endpoints,
)
from .client import (
    EndpointNotAllowedError,
    PublicDataDeskClient,
    decode_payment_header,
)

__version__ = "0.1.0"

__all__ = [
    "Catalog",
    "Endpoint",
    "EndpointNotAllowedError",
    "PublicDataDeskClient",
    "decode_payment_header",
    "get_endpoint",
    "list_categories",
    "load_catalog",
    "resolve_endpoint",
    "search_endpoints",
    "__version__",
]
