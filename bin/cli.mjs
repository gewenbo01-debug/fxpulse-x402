#!/usr/bin/env node
/**
 * FxPulse x402 CLI & local stdio MCP server.
 */

import readline from "node:readline";
import { CANONICAL_URL, DEFAULT_FROM, DEFAULT_TO } from "../src/config.js";
import { handleMcpRequest } from "../src/mcp.js";
import {
  getSampleConvert,
  getSampleHistory,
  getSampleTreasury,
  runFxConvert,
  runFxHistory,
  runTreasuryRates,
} from "../src/fxEngine.js";

function runStdioMcp() {
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on("line", async (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    try {
      const rpc = JSON.parse(trimmed);
      const res = await handleMcpRequest(rpc, { baseUrl: CANONICAL_URL, headers: {} });
      if (res !== null) process.stdout.write(`${JSON.stringify(res)}\n`);
    } catch (err) {
      process.stdout.write(
        `${JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: err.message } })}\n`
      );
    }
  });
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes("--stdio")) {
    runStdioMcp();
    return;
  }

  if (args.includes("--sample")) {
    console.log(
      JSON.stringify(
        {
          convert: getSampleConvert(),
          history: getSampleHistory(),
          treasury: getSampleTreasury(),
        },
        null,
        2
      )
    );
    return;
  }

  const cIdx = args.indexOf("--convert");
  if (cIdx >= 0) {
    const from = args[cIdx + 1] && !args[cIdx + 1].startsWith("--") ? args[cIdx + 1] : DEFAULT_FROM;
    const to = args[cIdx + 2] && !args[cIdx + 2].startsWith("--") ? args[cIdx + 2] : DEFAULT_TO;
    const amount = args[cIdx + 3] && !args[cIdx + 3].startsWith("--") ? Number(args[cIdx + 3]) : 1000;
    console.log(JSON.stringify(await runFxConvert({ from, to, amount }), null, 2));
    return;
  }

  const hIdx = args.indexOf("--history");
  if (hIdx >= 0) {
    const from = args[hIdx + 1] && !args[hIdx + 1].startsWith("--") ? args[hIdx + 1] : DEFAULT_FROM;
    const to = args[hIdx + 2] && !args[hIdx + 2].startsWith("--") ? args[hIdx + 2] : DEFAULT_TO;
    const days = args[hIdx + 3] && !args[hIdx + 3].startsWith("--") ? Number(args[hIdx + 3]) : 30;
    console.log(JSON.stringify(await runFxHistory({ from, to, days }), null, 2));
    return;
  }

  const tIdx = args.indexOf("--treasury");
  if (tIdx >= 0) {
    const currency = args[tIdx + 1] && !args[tIdx + 1].startsWith("--") ? args[tIdx + 1] : "ALL";
    console.log(JSON.stringify(await runTreasuryRates({ currency }), null, 2));
    return;
  }

  console.log(`FxPulse x402 CLI (${CANONICAL_URL})
Usage:
  fxpulse-x402 --sample
  fxpulse-x402 --convert [from] [to] [amount]
  fxpulse-x402 --history [from] [to] [days]
  fxpulse-x402 --treasury [currency|ALL]
  fxpulse-x402 --stdio`);
}

main().catch((err) => {
  console.error(JSON.stringify({ error: err.message }));
  process.exit(1);
});
