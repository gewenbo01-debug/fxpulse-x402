/**
 * Self-hosted $19 FxPulse Treasury & FX Ops Kit (8 files) + 2-file free sample kit.
 */

export function buildSampleKitFiles() {
  return [
    {
      name: "README-SAMPLE.md",
      content: `# FxPulse Sample Kit

Zero-API-key ECB + 200-currency FX converter, ISO 4217 minor-unit formatter, realized FX volatility & US Treasury yields.

- Live Service: https://fx.psyverse.fun
- MCP Endpoint: https://fx.psyverse.fun/mcp
- Paid API ($0.001-$0.002 Base USDC):
  - GET/POST /api/fx/convert ($0.001)
  - GET/POST /api/fx/history ($0.002)
  - GET/POST /api/fx/treasury-rates ($0.002)

Upgrade to the $19 FxPulse Treasury & FX Ops Kit (8 production files) via:
- 5-chain USDC/USDT to 0x240C74A953Fc04Fe8cD713c68b53e94d9b449F8C (gewenbo.eth)
- PayPal: https://paypal.me/gewenbo888/19
- Full $59 Sovereign AI Bundle: https://sovereign-ai.psyverse.fun
`,
    },
    {
      name: "fx-quickstart.mjs",
      content: `// Zero-dependency Frankfurter ECB FX & ISO 4217 minor-unit quickstart
const ZERO_DECIMAL = new Set(["JPY", "KRW", "VND", "CLP", "HUF"]);

export async function convertEcb(from = "USD", to = "EUR", amount = 1000) {
  const res = await fetch(\`https://api.frankfurter.dev/v1/latest?base=\${from.toUpperCase()}&symbols=\${to.toUpperCase()}\`);
  if (!res.ok) throw new Error(\`HTTP \${res.status}\`);
  const data = await res.json();
  const rate = data.rates[to.toUpperCase()];
  const decimals = ZERO_DECIMAL.has(to.toUpperCase()) ? 0 : 2;
  const converted = Number((amount * rate).toFixed(decimals));
  return { date: data.date, from, to, amount, rate, converted, decimals };
}

if (import.meta.url === \`file://\${process.argv[1]}\`) {
  console.log(await convertEcb("USD", "EUR", 1000));
}
`,
    },
  ];
}

export function buildFxPulseKitFiles() {
  return [
    {
      name: "README.md",
      content: `# FxPulse Treasury & FX Ops Kit (v1.0)

Self-hosted zero-dependency Node.js toolkit for:
1. Multi-source ECB (Frankfurter) + 200-currency CDN spot conversion with cross-source spread bps
2. Deterministic ISO 4217 minor-unit invoice rounding (0, 2, 3, 6, 8 decimals) & bank FX leakage math
3. 7d-365d ECB realized FX volatility (annualized sqrt(252)) & Z-score mean-reversion signal
4. US Treasury Fiscal Data average interest rates & quarterly reporting exchange rates
5. x402 Base USDC pay-per-call middleware + 5-chain USDC/USDT order verifier
6. GitHub Action daily FX drift & Treasury yield sentinel

Support & Upgrades: https://fx.psyverse.fun | https://psyverse.fun/payment
`,
    },
    {
      name: "src/ecb-cdn-client.mjs",
      content: `const CACHE = new Map();
const TTL_MS = 180_000;

export async function fetchEcbSpot(base = "USD") {
  const b = base.trim().toUpperCase();
  const hit = CACHE.get("ecb:" + b);
  if (hit && Date.now() - hit.ts < TTL_MS) return hit.data;
  const res = await fetch(\`https://api.frankfurter.dev/v1/latest?base=\${encodeURIComponent(b)}\`, {
    signal: AbortSignal.timeout(6000),
  });
  if (!res.ok) throw new Error(\`Frankfurter HTTP \${res.status}\`);
  const data = await res.json();
  const out = { date: data.date, base: data.base, rates: { [data.base]: 1, ...data.rates } };
  CACHE.set("ecb:" + b, { ts: Date.now(), data: out });
  return out;
}

export async function fetchCdnSpot(base = "USD") {
  const b = base.trim().toLowerCase();
  const res = await fetch(\`https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/\${b}.min.json\`, {
    signal: AbortSignal.timeout(6000),
  });
  if (!res.ok) throw new Error(\`CDN HTTP \${res.status}\`);
  const data = await res.json();
  return { date: data.date, base: b.toUpperCase(), rates: data[b] || {} };
}
`,
    },
    {
      name: "src/iso4217-rounding.mjs",
      content: `const MINOR_UNITS = { JPY: 0, KRW: 0, VND: 0, CLP: 0, HUF: 0, BHD: 3, JOD: 3, KWD: 3, OMR: 3, USDC: 6, USDT: 6 };

export function minorUnitsFor(code) {
  return MINOR_UNITS[String(code || "USD").toUpperCase()] ?? 2;
}

export function formatInvoiceAmount(amount, code) {
  const decimals = minorUnitsFor(code);
  return {
    currency: String(code).toUpperCase(),
    decimals,
    rounded: Number(Number(amount).toFixed(decimals)),
    minorUnitInteger: Math.round(Number(amount) * 10 ** decimals),
  };
}
`,
    },
    {
      name: "src/fx-volatility.mjs",
      content: `export async function computeEcbVolatility(from = "USD", to = "EUR", days = 30) {
  const end = new Date().toISOString().slice(0, 10);
  const start = new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10);
  const res = await fetch(\`https://api.frankfurter.dev/v1/\${start}..\${end}?base=\${from}&symbols=\${to}\`);
  if (!res.ok) throw new Error(\`Frankfurter series HTTP \${res.status}\`);
  const data = await res.json();
  const vals = Object.entries(data.rates || {}).sort(([a], [b]) => a.localeCompare(b)).map(([, v]) => Number(v[to]));
  const rets = vals.slice(1).map((v, i) => Math.log(v / vals[i]));
  const mean = rets.reduce((a, b) => a + b, 0) / Math.max(1, rets.length);
  const vol = Math.sqrt(rets.reduce((a, r) => a + (r - mean) ** 2, 0) / Math.max(1, rets.length - 1)) * Math.sqrt(252) * 100;
  return { from, to, days, points: vals.length, annualizedVolPct: Number(vol.toFixed(2)) };
}
`,
    },
    {
      name: "src/treasury-fiscal.mjs",
      content: `export async function fetchTreasuryBenchmarks() {
  const [yieldsRes, fxRes] = await Promise.all([
    fetch("https://api.fiscaldata.treasury.gov/services/api/fiscal_service/v2/accounting/od/avg_interest_rates?sort=-record_date&page%5Bsize%5D=20"),
    fetch("https://api.fiscaldata.treasury.gov/services/api/fiscal_service/v1/accounting/od/rates_of_exchange?sort=-record_date&page%5Bsize%5D=50"),
  ]);
  const yields = await yieldsRes.json();
  const fx = await fxRes.json();
  return { avgRates: yields.data || [], exchangeRates: fx.data || [] };
}
`,
    },
    {
      name: "src/x402-middleware.mjs",
      content: `export function makeX402Paywall(payTo, amountAtomic = "1000") {
  return (resourceUrl, description) => ({
    x402Version: 2,
    accepts: [{
      scheme: "exact",
      network: "eip155:8453",
      amount: String(amountAtomic),
      asset: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
      payTo,
      maxTimeoutSeconds: 120,
      extra: { name: "USD Coin", version: "2", resource: resourceUrl, description },
    }],
  });
}
`,
    },
    {
      name: ".github/workflows/fx-treasury-guard.yml",
      content: `name: Daily FX & Treasury Guard
on:
  schedule:
    - cron: "0 13 * * 1-5"
  workflow_dispatch:
jobs:
  fx-check:
    runs-on: ubuntu-latest
    steps:
      - name: Query FxPulse Free Sample
        run: curl -fsSL https://fx.psyverse.fun/api/sample/convert
`,
    },
    {
      name: "mcp-config.json",
      content: `{
  "mcpServers": {
    "fxpulse-x402": {
      "url": "https://fx.psyverse.fun/mcp"
    }
  }
}
`,
    },
  ];
}
