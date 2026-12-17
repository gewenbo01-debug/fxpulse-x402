import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import http from "node:http";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import {
  analyzeFxSeries,
  computeConversionMetrics,
  getMinorUnits,
  roundToMinorUnits,
  validateConvertParams,
  validateHistoryParams,
  validateTreasuryParams,
} from "../src/fxEngine.js";
import { PAY_TO_ADDRESS } from "../src/config.js";
import { routeRequest } from "../src/router.js";
import {
  buildSampleZipBuffer,
  buildZipBuffer,
  inspectStablecoinLogs,
  issueKitToken,
  verifyKitToken,
} from "../src/txVerifier.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

test("validation and ISO 4217 minor-unit rounding handle edge cases", () => {
  assert.equal(validateConvertParams({ from: "USD", to: "JPY", amount: 100 }).ok, true);
  assert.equal(validateConvertParams({ from: "USD", to: "EUR", amount: -5 }).ok, false);
  assert.equal(validateConvertParams({ from: "U", to: "EUR", amount: 10 }).ok, false);

  assert.equal(validateHistoryParams({ from: "USD", to: "EUR", days: 30 }).ok, true);
  assert.equal(validateHistoryParams({ from: "USD", to: "USD", days: 30 }).ok, false);
  assert.equal(validateHistoryParams({ from: "USD", to: "EUR", days: 2 }).ok, false);

  assert.equal(validateTreasuryParams({ currency: "EUR", securityType: "Marketable" }).ok, true);
  assert.equal(validateTreasuryParams({ currency: "EURO" }).ok, false);
  assert.equal(validateTreasuryParams({ securityType: "Junk" }).ok, false);

  assert.equal(getMinorUnits("JPY"), 0);
  assert.equal(getMinorUnits("KWD"), 3);
  assert.equal(getMinorUnits("EUR"), 2);
  assert.equal(roundToMinorUnits(16201.49, "JPY"), 16201);
  assert.equal(roundToMinorUnits(934.236, "EUR"), 934.24);
});

test("conversion metrics and FX volatility engine compute deterministic outputs", () => {
  const conv = computeConversionMetrics({
    from: "USD",
    to: "EUR",
    amount: 1000,
    ecbRate: 0.93423,
    cdnRate: 0.9345,
    date: "2026-12-16",
    sourceMode: "live_dual_source",
  });
  assert.equal(conv.convertedAmount, 934.23);
  assert.equal(conv.minorUnits, 2);
  assert.ok(conv.sourceSpreadBps > 0);
  assert.equal(conv.feeLeakageEstimate.legacyBankMarkup350Pct, 32.7);
  assert.equal(conv.auditReceipt.length, 64);

  const hist = analyzeFxSeries({
    from: "USD",
    to: "EUR",
    days: 30,
    seriesPoints: [
      { date: "2026-12-10", rate: 0.91 },
      { date: "2026-12-11", rate: 0.915 },
      { date: "2026-12-12", rate: 0.92 },
      { date: "2026-12-15", rate: 0.925 },
      { date: "2026-12-16", rate: 0.93 },
    ],
    sourceMode: "live_ecb",
  });
  assert.equal(hist.trendSignal, "UPTREND");
  assert.ok(hist.annualizedVolPct > 0);
  assert.equal(hist.pointsCount, 5);
});

test("txVerifier ZIP builders, HMAC tokens, and Arbitrum USDT verification work", () => {
  const proZip = buildZipBuffer();
  assert.equal(proZip.readUInt32LE(0), 0x04034b50);
  const sampleZip = buildSampleZipBuffer();
  assert.equal(sampleZip.readUInt32LE(0), 0x04034b50);

  const tok = issueKitToken({ payer: "0xabc", chain: "arbitrum", tokenSymbol: "USDT", txHash: "0x1", amountUsd: 19 });
  assert.equal(verifyKitToken(tok).valid, true);
  assert.equal(verifyKitToken(`${tok}x`).valid, false);

  const transferTopic = "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";
  const logs = [
    {
      address: "0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9",
      topics: [
        transferTopic,
        "0x0000000000000000000000001111111111111111111111111111111111111111",
        `0x000000000000000000000000${PAY_TO_ADDRESS.slice(2).toLowerCase()}`,
      ],
      data: "0x" + (19_000_000).toString(16).padStart(64, "0"),
    },
  ];
  const res = inspectStablecoinLogs({ chainKey: "arbitrum", logs });
  assert.equal(res.matched, true);
  assert.equal(res.tokenSymbol, "USDT");
  assert.equal(res.amountUsd, 19);
});

test("HTTP router serves HTML/discovery/402-first/MCP/CLI endpoints cleanly", async () => {
  const srv = http.createServer((req, res) => routeRequest(req, res));
  await new Promise((resolve) => srv.listen(0, "127.0.0.1", resolve));
  const { port } = srv.address();
  const base = `http://127.0.0.1:${port}`;

  try {
    for (const p of [
      "/",
      "/report",
      "/badge.svg",
      "/icon.svg",
      "/robots.txt",
      "/sitemap.xml",
      "/llms.txt",
      "/.well-known/x402.json",
      "/.well-known/mcp.json",
      "/openapi.json",
      "/api/health",
      "/api/currencies",
      "/api/sample/convert",
      "/api/sample/history",
      "/api/sample/treasury",
      "/api/kit-manifest",
      "/api/sample-kit",
      "/guides/zero-key-ecb-currency-converter-api",
    ]) {
      const r = await fetch(`${base}${p}`);
      assert.equal(r.status, 200, `Expected 200 for ${p}, got ${r.status}`);
    }

    const headRoot = await fetch(`${base}/`, { method: "HEAD" });
    assert.equal(headRoot.status, 200);

    const paidConvert = await fetch(`${base}/api/fx/convert`);
    assert.equal(paidConvert.status, 402);
    assert.ok(paidConvert.headers.get("payment-required"));
    const paidBody = await paidConvert.json();
    assert.equal(paidBody.accepts[0].amount, "1000");

    const paidHistory = await fetch(`${base}/api/fx/history`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ from: "USD", to: "JPY", days: 30 }),
    });
    assert.equal(paidHistory.status, 402);

    const paidTreasury = await fetch(`${base}/api/fx/treasury-rates`);
    assert.equal(paidTreasury.status, 402);

    const mcpList = await fetch(`${base}/mcp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
    }).then((r) => r.json());
    assert.equal(mcpList.result.tools.length, 6);
    assert.ok(mcpList.result.tools.every((t) => t.annotations?.readOnlyHint === true));

    const mcpSample = await fetch(`${base}/mcp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 2,
        method: "tools/call",
        params: { name: "convert_currency", arguments: { sample: true } },
      }),
    }).then((r) => r.json());
    assert.ok(mcpSample.result.content[0].text.includes("934.23"));

    // Stdio MCP roundtrip
    const cliPath = path.resolve(__dirname, "..", "bin", "cli.mjs");
    const stdioOut = await new Promise((resolve, reject) => {
      const child = spawn("node", [cliPath, "--stdio"], { stdio: ["pipe", "pipe", "pipe"] });
      let buf = "";
      child.stdout.on("data", (d) => {
        buf += d.toString();
        if (buf.includes("\n")) child.kill();
      });
      child.on("close", () => resolve(buf));
      child.on("error", reject);
      child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: 9, method: "tools/list" }) + "\n");
    });
    const parsedStdio = JSON.parse(stdioOut.trim().split("\n")[0]);
    assert.equal(parsedStdio.result.tools.length, 6);
  } finally {
    srv.close();
  }
});
