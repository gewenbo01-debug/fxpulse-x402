# FxPulse x402 · 实时多源汇率与美债利率 MCP

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-gewenbo01-debug-fxpulse-x402-f287319d/badge.svg)](https://www.tensorblock.co/mcp/servers/github-gewenbo01-debug-fxpulse-x402-f287319d)

Zero-API-key ECB & 200+ currency FX converter, ISO 4217 minor-unit rounding, realized FX volatility history, and official US Treasury average interest rates & reporting exchange rates via Base USDC x402 & Streamable HTTP/stdio MCP.

## Links

- **Live:** [fx.psyverse.fun](https://fx.psyverse.fun)
- **GitHub:** [github.com/gewenbo01-debug/fxpulse-x402](https://github.com/gewenbo01-debug/fxpulse-x402)
- **MCP Endpoint:** `https://fx.psyverse.fun/mcp`
- **Sovereign AI Bundle ($59):** [sovereign-ai.psyverse.fun](https://sovereign-ai.psyverse.fun)

## Paid x402 Endpoints (Base USDC `eip155:8453`)

- `GET/POST /api/fx/convert` — `$0.001` (ECB + 200-currency CDN spread, ISO 4217 minor units & bank fee leakage)
- `GET/POST /api/fx/history` — `$0.002` (7d–365d ECB time series, min/max/mean, realized volatility & trend)
- `GET/POST /api/fx/treasury-rates` — `$0.002` (US Treasury Fiscal Data average interest rates & official reporting FX)

## Quickstart CLI & stdio MCP

```bash
npx -y github:gewenbo01-debug/fxpulse-x402 --sample
npx -y github:gewenbo01-debug/fxpulse-x402 --convert USD EUR 1000
npx -y github:gewenbo01-debug/fxpulse-x402 --history USD JPY 30
npx -y github:gewenbo01-debug/fxpulse-x402 --treasury EUR
npx -y github:gewenbo01-debug/fxpulse-x402 --stdio
```
