# n8n workflow templates

Ready-to-import [n8n](https://n8n.io/) workflows that call live **Public Data Desk** x402 endpoints (pay-per-call in USDC on Base mainnet). Every URL used here is listed verbatim in [`catalog.json`](../../catalog.json).

| Template | Schedule | Endpoints called | Output |
| --- | --- | --- | --- |
| [`daily-defi-risk-yield-briefing.json`](daily-defi-risk-yield-briefing.json) | Daily at 08:00 | `/v1/defi-yields`, `/v1/yield-arb-snapshot`, `/v1/lending-rates-top`, `/v1/borrow-stress-brief`, `/v1/protocol-risk-brief`, `/v1/recent-hacks` | Merged briefing JSON + `summary_text` |
| [`stablecoin-l2-tvl-monitor.json`](stablecoin-l2-tvl-monitor.json) | Every 6 hours | `/v1/stablecoin-peg-risk`, `/v1/bridge-flows`, `/v1/chain-capital-rotation`, `/v1/base-tvl-protocols`, `/v1/arbitrum-tvl-protocols`, `/v1/optimism-tvl-protocols` | Monitor payload with stablecoin, bridge, rotation and Base/Arbitrum/Optimism TVL sections |
| [`crypto-funding-oi-alert.json`](crypto-funding-oi-alert.json) | Hourly | `/v1/funding-arb`, `/v1/oi-leaderboard`, `/v1/perp-dex-brief`, `/v1/hl-dydx-funding-arb` | Threshold scan → IF node → **Alert Output** or **No Alert** |

## Import (1-click)

1. Download a template JSON file (or copy its contents).
2. In n8n, open a new workflow and choose **⋯ → Import from File…** (or just paste the JSON onto the canvas with Ctrl/Cmd+V).
3. Open the **Payment Settings** node and configure payment (see below).
4. Click **Execute workflow** to test, then activate the schedule.

From the CLI: `n8n import:workflow --input=daily-defi-risk-yield-briefing.json`.

## How payment works

Each endpoint answers `HTTP 402 Payment Required` until the request carries a valid x402 `PAYMENT-SIGNATURE` header. In these templates every HTTP Request node sends:

```
PAYMENT-SIGNATURE: {{ $('Payment Settings').item.json.paymentSignature }}
```

- The HTTP Request nodes use **full response** and **never error** on non-2xx, so a 402 does not stop the workflow. The Code node records unpaid calls under `unpaid`, including the decoded payment requirements (`accepts`) from the `PAYMENT-REQUIRED` header.
- x402 payment payloads are signed per request (they bind to the resource, amount and a validity window), so a single static header value cannot pay several different endpoints. To pay automatically, replace the header expression with an x402-capable signer or signing proxy/credential that produces a fresh `PAYMENT-SIGNATURE` for each request, for example from the x402 client SDKs shown in the [root README](../../README.md).
- With `paymentSignature` left empty, the workflows still run end to end and show which calls need payment, which is useful for a dry run.

## Cost

Each paid call costs $0.01 or $0.02 USDC. A full run costs at most $0.09 (daily briefing), $0.07 (stablecoin monitor) or $0.05 (funding alert).

## Threshold (funding alert)

`fundingAprThresholdPct` in **Payment Settings** (default `30`) sets the absolute funding/APR value that triggers **Alert Output**. Connect that output to Slack, email, Telegram or any other n8n node.

## Validate

```bash
python3 scripts/validate_n8n.py
```

Data is informational only and is not financial advice.
