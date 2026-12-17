/**
 * Streamable HTTP & stdio MCP Server for FxPulse x402.
 */

import {
  CANONICAL_URL,
  PRICING,
  SERVICE_ID,
  SERVICE_NAME,
  SERVICE_VERSION,
} from "./config.js";
import {
  getSampleConvert,
  getSampleHistory,
  getSampleTreasury,
  runFxConvert,
  runFxHistory,
  runTreasuryRates,
  validateConvertParams,
  validateHistoryParams,
  validateTreasuryParams,
} from "./fxEngine.js";
import { buildPaymentRequiredBody, extractPaymentHeader, verifyAndSettleX402 } from "./x402.js";

const TOOL_LIST = [
  {
    name: "convert_currency",
    description:
      "Convert any amount across 200+ fiat/crypto/metal tickers with live ECB + Currency CDN cross-check, ISO 4217 minor-unit rounding & bank FX markup comparison (or pass sample=true).",
    annotations: {
      title: "Multi-Source FX Converter",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        from: { type: "string", minLength: 2, maxLength: 10, description: "Source currency code (default USD)" },
        to: { type: "string", minLength: 2, maxLength: 10, description: "Target currency code (default EUR)" },
        amount: { type: "number", minimum: 0.000001, maximum: 1e12, description: "Amount to convert (default 1000)" },
        sample: { type: "boolean", description: "Return calibrated offline sample without network calls" },
      },
    },
  },
  {
    name: "get_fx_history",
    description:
      "Fetch 7-to-365-day European Central Bank daily FX series with period high/low/mean, Z-score, trend signal & annualized realized volatility (or pass sample=true).",
    annotations: {
      title: "ECB FX History & Volatility",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        from: { type: "string", minLength: 3, maxLength: 3, description: "3-letter base ISO code (default USD)" },
        to: { type: "string", minLength: 3, maxLength: 3, description: "3-letter quote ISO code (default EUR)" },
        days: { type: "integer", minimum: 7, maximum: 365, description: "Lookback days 7..365 (default 30)" },
        sample: { type: "boolean", description: "Return calibrated offline sample without network calls" },
      },
    },
  },
  {
    name: "get_us_treasury_rates",
    description:
      "Fetch official US Treasury Fiscal Data average interest rates (Bills, Notes, Bonds, TIPS, FRN) and official Treasury reporting exchange rates (or pass sample=true).",
    annotations: {
      title: "US Treasury Yields & Reporting FX",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        currency: { type: "string", minLength: 3, maxLength: 3, description: "Optional 3-letter currency filter or ALL" },
        securityType: {
          type: "string",
          enum: ["ALL", "Marketable", "Non-marketable"],
          description: "Treasury security filter (default ALL)",
        },
        sample: { type: "boolean", description: "Return calibrated offline sample without network calls" },
      },
    },
  },
  {
    name: "convert_currency_paid",
    description:
      "Paid x402 endpoint ($0.001 Base USDC): live ECB + 200-currency FX conversion, ISO 4217 minor-unit rounding & SHA-256 auditReceipt.",
    annotations: {
      title: "Paid FX Converter (x402)",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        from: { type: "string", minLength: 2, maxLength: 10 },
        to: { type: "string", minLength: 2, maxLength: 10 },
        amount: { type: "number", minimum: 0.000001, maximum: 1e12 },
      },
    },
  },
  {
    name: "get_fx_history_paid",
    description:
      "Paid x402 endpoint ($0.002 Base USDC): 7d-365d ECB historical FX series, realized volatility % & SHA-256 auditReceipt.",
    annotations: {
      title: "Paid FX History & Volatility (x402)",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        from: { type: "string", minLength: 3, maxLength: 3 },
        to: { type: "string", minLength: 3, maxLength: 3 },
        days: { type: "integer", minimum: 7, maximum: 365 },
      },
    },
  },
  {
    name: "get_us_treasury_rates_paid",
    description:
      "Paid x402 endpoint ($0.002 Base USDC): official US Treasury yields & reporting exchange rates with SHA-256 auditReceipt.",
    annotations: {
      title: "Paid US Treasury Rates (x402)",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        currency: { type: "string", minLength: 3, maxLength: 3 },
        securityType: { type: "string", enum: ["ALL", "Marketable", "Non-marketable"] },
      },
    },
  },
];

export { TOOL_LIST as MCP_TOOLS };

function jsonToolReply(data, isError = false) {
  return {
    content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
    ...(isError ? { isError: true } : {}),
  };
}

async function handlePaidMcpCall({ args, headers, baseUrl, path, amountAtomic, description, validator, runner }) {
  const chk = validator(args);
  if (!chk.ok) return jsonToolReply({ error: chk.error }, true);

  const resourceUrl = `${baseUrl}${path}`;
  const paymentPayload = extractPaymentHeader(headers);
  if (!paymentPayload) {
    return jsonToolReply(
      buildPaymentRequiredBody({
        amountAtomic,
        resourceUrl,
        description,
      }),
      true
    );
  }

  const settled = await verifyAndSettleX402({
    paymentPayload,
    amountAtomic,
    resourceUrl,
    description,
  });
  if (!settled.ok) {
    return jsonToolReply(
      {
        error: "x402 settlement verification failed",
        reason: settled.reason,
      },
      true
    );
  }
  const result = await runner(args);
  return jsonToolReply({ ...result, x402_settlement: settled.settlement });
}

export async function handleMcpRequest(rpc, { baseUrl = CANONICAL_URL, headers = {} } = {}) {
  const id = rpc?.id ?? null;
  const method = rpc?.method;
  const params = rpc?.params || {};

  if (method === "notifications/initialized" || method === "notifications/cancelled") {
    return null;
  }

  if (method === "initialize") {
    return {
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: params?.protocolVersion || "2025-03-26",
        capabilities: { tools: { listChanged: false } },
        serverInfo: {
          name: SERVICE_ID,
          title: SERVICE_NAME,
          version: SERVICE_VERSION,
        },
      },
    };
  }

  if (method === "ping") {
    return { jsonrpc: "2.0", id, result: {} };
  }

  if (method === "tools/list") {
    return { jsonrpc: "2.0", id, result: { tools: TOOL_LIST } };
  }

  if (method === "tools/call") {
    const toolName = params?.name;
    const args = params?.arguments || {};

    try {
      if (toolName === "convert_currency") {
        if (args.sample) return { jsonrpc: "2.0", id, result: jsonToolReply(getSampleConvert()) };
        const chk = validateConvertParams(args);
        if (!chk.ok) return { jsonrpc: "2.0", id, result: jsonToolReply({ error: chk.error }, true) };
        return { jsonrpc: "2.0", id, result: jsonToolReply(await runFxConvert(args)) };
      }

      if (toolName === "get_fx_history") {
        if (args.sample) return { jsonrpc: "2.0", id, result: jsonToolReply(getSampleHistory()) };
        const chk = validateHistoryParams(args);
        if (!chk.ok) return { jsonrpc: "2.0", id, result: jsonToolReply({ error: chk.error }, true) };
        return { jsonrpc: "2.0", id, result: jsonToolReply(await runFxHistory(args)) };
      }

      if (toolName === "get_us_treasury_rates") {
        if (args.sample) return { jsonrpc: "2.0", id, result: jsonToolReply(getSampleTreasury()) };
        const chk = validateTreasuryParams(args);
        if (!chk.ok) return { jsonrpc: "2.0", id, result: jsonToolReply({ error: chk.error }, true) };
        return { jsonrpc: "2.0", id, result: jsonToolReply(await runTreasuryRates(args)) };
      }

      if (toolName === "convert_currency_paid") {
        const res = await handlePaidMcpCall({
          args,
          headers,
          baseUrl,
          path: "/api/fx/convert",
          amountAtomic: PRICING.convertAtomic,
          description: "Live ECB + 200-currency FX conversion & ISO 4217 minor-unit rounding ($0.001 Base USDC)",
          validator: validateConvertParams,
          runner: runFxConvert,
        });
        return { jsonrpc: "2.0", id, result: res };
      }

      if (toolName === "get_fx_history_paid") {
        const res = await handlePaidMcpCall({
          args,
          headers,
          baseUrl,
          path: "/api/fx/history",
          amountAtomic: PRICING.historyAtomic,
          description: "ECB historical FX series & annualized realized volatility ($0.002 Base USDC)",
          validator: validateHistoryParams,
          runner: runFxHistory,
        });
        return { jsonrpc: "2.0", id, result: res };
      }

      if (toolName === "get_us_treasury_rates_paid") {
        const res = await handlePaidMcpCall({
          args,
          headers,
          baseUrl,
          path: "/api/fx/treasury-rates",
          amountAtomic: PRICING.treasuryAtomic,
          description: "US Treasury Fiscal Data average yields & official reporting FX rates ($0.002 Base USDC)",
          validator: validateTreasuryParams,
          runner: runTreasuryRates,
        });
        return { jsonrpc: "2.0", id, result: res };
      }

      return {
        jsonrpc: "2.0",
        id,
        error: { code: -32601, message: `Unknown tool: ${toolName}` },
      };
    } catch (err) {
      return {
        jsonrpc: "2.0",
        id,
        result: jsonToolReply({ error: err?.message || "Tool execution failed" }, true),
      };
    }
  }

  return {
    jsonrpc: "2.0",
    id,
    error: { code: -32601, message: `Unsupported method: ${method}` },
  };
}
