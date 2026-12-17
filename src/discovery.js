/**
 * Discovery descriptors for FxPulse x402:
 * /.well-known/x402.json, /.well-known/mcp.json, /openapi.json, /llms.txt
 */

import {
  BASE_USDC_ADDRESS,
  CANONICAL_URL,
  CURATED_CURRENCIES,
  DEFAULT_FROM,
  DEFAULT_TO,
  GITHUB_REPO_URL,
  HUB_URL,
  PAYMENT_PORTAL,
  PAY_TO_ADDRESS,
  PRICING,
  SERVICE_ID,
  SERVICE_NAME,
  SERVICE_VERSION,
} from "./config.js";
import { getSampleConvert, getSampleHistory, getSampleTreasury } from "./fxEngine.js";

function buildAccept(amountAtomic, description, resourceUrl) {
  return [
    {
      scheme: "exact",
      network: "eip155:8453",
      amount: String(amountAtomic),
      asset: BASE_USDC_ADDRESS,
      payTo: PAY_TO_ADDRESS,
      maxTimeoutSeconds: 120,
      extra: {
        name: "USD Coin",
        version: "2",
        resource: resourceUrl,
        description,
      },
    },
  ];
}

export function buildX402Catalog(baseUrl = CANONICAL_URL) {
  const endpoints = [
    {
      method: "GET",
      url: `${baseUrl}/api/fx/convert`,
      pricing: "$0.001 USDC (Base)",
      description:
        "Zero-key live ECB + 200+ currency FX conversion, ISO 4217 minor-unit rounding & bank fee leakage ($0.001 Base USDC)",
      accepts: buildAccept(
        PRICING.convertAtomic,
        "Live ECB + 200-currency FX conversion & ISO 4217 minor-unit rounding ($0.001 Base USDC)",
        `${baseUrl}/api/fx/convert`
      ),
    },
    {
      method: "GET",
      url: `${baseUrl}/api/fx/history`,
      pricing: "$0.002 USDC (Base)",
      description:
        "7-to-365-day ECB historical FX series, min/max/mean, Z-score & annualized volatility ($0.002 Base USDC)",
      accepts: buildAccept(
        PRICING.historyAtomic,
        "ECB historical FX series & annualized realized volatility ($0.002 Base USDC)",
        `${baseUrl}/api/fx/history`
      ),
    },
    {
      method: "GET",
      url: `${baseUrl}/api/fx/treasury-rates`,
      pricing: "$0.002 USDC (Base)",
      description:
        "Official US Treasury average interest rates (Bills/Notes/Bonds/TIPS/FRN) & reporting exchange rates ($0.002 Base USDC)",
      accepts: buildAccept(
        PRICING.treasuryAtomic,
        "US Treasury Fiscal Data average yields & official reporting FX rates ($0.002 Base USDC)",
        `${baseUrl}/api/fx/treasury-rates`
      ),
    },
  ];

  return {
    version: "x402/2",
    x402Version: 2,
    service: `${SERVICE_NAME} — ECB & 200+ Currency FX, Volatility & US Treasury Rates`,
    payTo: PAY_TO_ADDRESS,
    network: "eip155:8453",
    sampleUrl: `${baseUrl}/api/sample/convert`,
    resources: [
      `${baseUrl}/api/fx/convert`,
      `${baseUrl}/api/fx/history`,
      `${baseUrl}/api/fx/treasury-rates`,
    ],
    accepts: endpoints[0].accepts,
    endpoints,
    discovery: {
      mcp: `${baseUrl}/mcp`,
      mcpManifest: `${baseUrl}/.well-known/mcp.json`,
      openapi: `${baseUrl}/openapi.json`,
      llms: `${baseUrl}/llms.txt`,
    },
    hub: HUB_URL,
  };
}

export function buildMcpManifest(baseUrl = CANONICAL_URL) {
  return {
    name: SERVICE_ID,
    displayName: SERVICE_NAME,
    version: SERVICE_VERSION,
    description:
      "Zero-API-key ECB & 200+ currency FX converter, ISO 4217 minor-unit rounding, realized FX volatility & US Treasury yields/reporting FX.",
    url: baseUrl,
    remotes: [{ type: "streamable-http", url: `${baseUrl}/mcp` }],
    x402: {
      network: "eip155:8453",
      asset: BASE_USDC_ADDRESS,
      payTo: PAY_TO_ADDRESS,
      endpoints: [
        { path: "/api/fx/convert", method: "GET", priceUsd: "0.001", amountAtomic: PRICING.convertAtomic },
        { path: "/api/fx/history", method: "GET", priceUsd: "0.002", amountAtomic: PRICING.historyAtomic },
        { path: "/api/fx/treasury-rates", method: "GET", priceUsd: "0.002", amountAtomic: PRICING.treasuryAtomic },
      ],
    },
    freeEndpoints: [
      "/api/health",
      "/api/currencies",
      "/api/sample/convert",
      "/api/sample/history",
      "/api/sample/treasury",
      "/api/sample-kit",
      "/mcp",
    ],
    repository: GITHUB_REPO_URL,
  };
}

export function buildOpenApiSpec(baseUrl = CANONICAL_URL) {
  const currencyCodes = Object.keys(CURATED_CURRENCIES).join(", ");
  return {
    openapi: "3.1.0",
    info: {
      title: SERVICE_NAME,
      version: SERVICE_VERSION,
      description:
        "Zero-API-key ECB + 200+ currency FX converter, ISO 4217 minor-unit rounding, realized FX volatility, and official US Treasury yields & reporting exchange rates via Base USDC x402 & MCP.",
      contact: {
        name: "Psyverse",
        url: PAYMENT_PORTAL,
      },
      "x-guidance":
        `1. Test FREE /api/currencies, /api/sample/convert, /api/sample/history, /api/sample/treasury, or /mcp first. 2. Paid x402 routes require EIP-3009 USDC on Base (eip155:8453) to ${PAY_TO_ADDRESS} via PAYMENT-SIGNATURE ($0.001-$0.002). 3. Curated hubs: ${currencyCodes} (+ 200+ CDN tickers). 4. Unlock the $19 FxPulse Treasury & FX Kit ZIP via POST /api/verify-tx.`,
    },
    servers: [{ url: baseUrl }],
    paths: {
      "/api/health": {
        get: {
          operationId: "getHealth",
          summary: "Service health & paid endpoint metadata",
          security: [],
          responses: { "200": { description: "Healthy" } },
        },
      },
      "/api/currencies": {
        get: {
          operationId: "listCurrencies",
          summary: "List curated currencies, ISO 4217 minor units & 200+ CDN support",
          security: [],
          responses: { "200": { description: "Supported currencies" } },
        },
      },
      "/api/sample/convert": {
        get: {
          operationId: "sampleConvert",
          summary: "Free calibrated USD->EUR FX conversion sample",
          security: [],
          responses: {
            "200": {
              description: "Sample conversion JSON",
              content: { "application/json": { example: getSampleConvert() } },
            },
          },
        },
      },
      "/api/sample/history": {
        get: {
          operationId: "sampleHistory",
          summary: "Free calibrated 30-day ECB FX history & volatility sample",
          security: [],
          responses: {
            "200": {
              description: "Sample history JSON",
              content: { "application/json": { example: getSampleHistory() } },
            },
          },
        },
      },
      "/api/sample/treasury": {
        get: {
          operationId: "sampleTreasury",
          summary: "Free calibrated US Treasury yields & reporting FX sample",
          security: [],
          responses: {
            "200": {
              description: "Sample treasury JSON",
              content: { "application/json": { example: getSampleTreasury() } },
            },
          },
        },
      },
      "/api/fx/convert": {
        get: {
          operationId: "getFxConvertX402",
          summary: "Live ECB + 200-currency FX convert with ISO 4217 rounding ($0.001 Base USDC)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: "0.001", currency: "USD" },
          },
          parameters: [
            { name: "from", in: "query", required: false, schema: { type: "string", default: DEFAULT_FROM } },
            { name: "to", in: "query", required: false, schema: { type: "string", default: DEFAULT_TO } },
            { name: "amount", in: "query", required: false, schema: { type: "string", default: "1000" } },
          ],
          responses: {
            "200": {
              description: "Normalized multi-source FX conversion",
              content: { "application/json": { example: getSampleConvert() } },
            },
            "402": { description: "Payment Required (Base USDC x402)" },
          },
        },
        post: {
          operationId: "postFxConvertX402",
          summary: "Live ECB + 200-currency FX convert via POST ($0.001 Base USDC)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: "0.001", currency: "USD" },
          },
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    from: { type: "string", default: DEFAULT_FROM },
                    to: { type: "string", default: DEFAULT_TO },
                    amount: { type: "number", default: 1000 },
                  },
                },
              },
            },
          },
          responses: {
            "200": {
              description: "Normalized multi-source FX conversion",
              content: { "application/json": { example: getSampleConvert() } },
            },
            "402": { description: "Payment Required (Base USDC x402)" },
          },
        },
      },
      "/api/fx/history": {
        get: {
          operationId: "getFxHistoryX402",
          summary: "7d-365d ECB historical FX series & realized volatility ($0.002 Base USDC)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: "0.002", currency: "USD" },
          },
          parameters: [
            { name: "from", in: "query", required: false, schema: { type: "string", default: DEFAULT_FROM } },
            { name: "to", in: "query", required: false, schema: { type: "string", default: DEFAULT_TO } },
            { name: "days", in: "query", required: false, schema: { type: "string", default: "30" } },
          ],
          responses: {
            "200": {
              description: "Historical ECB FX series and volatility telemetry",
              content: { "application/json": { example: getSampleHistory() } },
            },
            "402": { description: "Payment Required (Base USDC x402)" },
          },
        },
        post: {
          operationId: "postFxHistoryX402",
          summary: "7d-365d ECB historical FX series via POST ($0.002 Base USDC)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: "0.002", currency: "USD" },
          },
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    from: { type: "string", default: DEFAULT_FROM },
                    to: { type: "string", default: DEFAULT_TO },
                    days: { type: "number", default: 30 },
                  },
                },
              },
            },
          },
          responses: {
            "200": {
              description: "Historical ECB FX series and volatility telemetry",
              content: { "application/json": { example: getSampleHistory() } },
            },
            "402": { description: "Payment Required (Base USDC x402)" },
          },
        },
      },
      "/api/fx/treasury-rates": {
        get: {
          operationId: "getTreasuryRatesX402",
          summary: "US Treasury average interest rates & reporting FX ($0.002 Base USDC)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: "0.002", currency: "USD" },
          },
          parameters: [
            { name: "currency", in: "query", required: false, schema: { type: "string", default: "ALL" } },
            { name: "securityType", in: "query", required: false, schema: { type: "string", default: "ALL" } },
          ],
          responses: {
            "200": {
              description: "US Treasury yields and official reporting exchange rates",
              content: { "application/json": { example: getSampleTreasury() } },
            },
            "402": { description: "Payment Required (Base USDC x402)" },
          },
        },
        post: {
          operationId: "postTreasuryRatesX402",
          summary: "US Treasury average interest rates & reporting FX via POST ($0.002 Base USDC)",
          "x-payment-info": {
            protocols: [{ x402: { network: "eip155:8453", asset: "USDC" } }],
            price: { mode: "fixed", amount: "0.002", currency: "USD" },
          },
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    currency: { type: "string", default: "ALL" },
                    securityType: { type: "string", default: "ALL" },
                  },
                },
              },
            },
          },
          responses: {
            "200": {
              description: "US Treasury yields and official reporting exchange rates",
              content: { "application/json": { example: getSampleTreasury() } },
            },
            "402": { description: "Payment Required (Base USDC x402)" },
          },
        },
      },
      "/mcp": {
        post: {
          operationId: "mcpRpc",
          summary: "Streamable HTTP MCP JSON-RPC endpoint (6 read-only tools)",
          security: [],
          responses: { "200": { description: "JSON-RPC 2.0 response" } },
        },
      },
    },
  };
}

export function buildLlmsTxt(baseUrl = CANONICAL_URL) {
  return `# ${SERVICE_NAME}
> Zero-API-key ECB & 200+ currency FX converter, ISO 4217 minor-unit rounding, realized FX volatility & US Treasury yields/reporting FX via Base USDC x402 & MCP.

## Quick Links
- Web UI & Interactive FX Sandbox: ${baseUrl}/
- OpenAPI 3.1 Spec: ${baseUrl}/openapi.json
- x402 Discovery Catalog: ${baseUrl}/.well-known/x402.json
- Streamable HTTP MCP: ${baseUrl}/mcp
- Free Samples: ${baseUrl}/api/sample/convert | ${baseUrl}/api/sample/history | ${baseUrl}/api/sample/treasury
- Self-Hosted Kit ($19 via 5-chain USDC/USDT or PayPal): ${baseUrl}/#kit
- Sovereign AI All-64-Kit Bundle ($59): ${HUB_URL}

## Paid x402 Routes (Base Mainnet USDC eip155:8453)
- GET/POST ${baseUrl}/api/fx/convert — $0.001 USDC
- GET/POST ${baseUrl}/api/fx/history — $0.002 USDC
- GET/POST ${baseUrl}/api/fx/treasury-rates — $0.002 USDC

## Local CLI & stdio MCP
\`\`\`bash
npx -y github:gewenbo01-debug/fxpulse-x402 --sample
npx -y github:gewenbo01-debug/fxpulse-x402 --convert USD EUR 1000
npx -y github:gewenbo01-debug/fxpulse-x402 --history USD JPY 30
npx -y github:gewenbo01-debug/fxpulse-x402 --treasury EUR
npx -y github:gewenbo01-debug/fxpulse-x402 --stdio
\`\`\`
`;
}
