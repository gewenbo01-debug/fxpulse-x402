/**
 * Server-rendered FxPulse x402 UI, shareable reports, SVG badges, and SEO guide pages.
 */

import {
  CANONICAL_URL,
  CURATED_CURRENCIES,
  EVM_PAYMENT_CHAINS,
  FX_GUIDES,
  GITHUB_REPO_URL,
  GLAMA_BADGE_URL,
  GLAMA_CONNECTOR_URL,
  HUB_URL,
  PAYMENT_PORTAL,
  PAYPAL_URL,
  PAY_TO_ADDRESS,
  SERVICE_NAME,
} from "./config.js";
import { getKitManifest } from "./txVerifier.js";

function esc(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function layoutHtml({ title, description, canonicalUrl, extraHead = "", bodyHtml }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}" />
  <meta name="author" content="Gewenbo" />
  <link rel="canonical" href="${esc(canonicalUrl)}" />
  <link rel="alternate" hreflang="en" href="${esc(canonicalUrl)}" />
  <link rel="alternate" hreflang="x-default" href="${esc(canonicalUrl)}" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(description)}" />
  <meta property="og:url" content="${esc(canonicalUrl)}" />
  <meta property="og:site_name" content="Psyverse" />
  <meta property="og:type" content="website" />
  <meta property="og:image" content="${CANONICAL_URL}/og.png" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(title)}" />
  <meta name="twitter:description" content="${esc(description)}" />
  <meta name="twitter:image" content="${CANONICAL_URL}/og.png" />
  <meta name="theme-color" content="#07131f" />
  <link rel="icon" href="/icon.svg" type="image/svg+xml" />
  <script defer src="https://dashboard.psyverse.fun/tracker.js"></script>
  ${extraHead}
  <style>
    :root { --bg: #07131f; --card: #0d2137; --bd: #164e63; --ink: #f0f9ff; --muted: #bae6fd; --accent: #34d399; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: ui-sans-serif, system-ui, -apple-system, sans-serif; background: radial-gradient(circle at top right, #0b3b4c 0%, var(--bg) 56%); color: var(--ink); line-height: 1.6; }
    a { color: #6ee7b7; text-decoration: none; }
    a:hover { text-decoration: underline; }
    .wrap { max-width: 1040px; margin: 0 auto; padding: 60px 20px 64px; }
    .nav { display: flex; flex-wrap: wrap; gap: 16px; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--bd); padding-bottom: 16px; margin-bottom: 26px; }
    .brand { font-weight: 800; font-size: 1.15rem; color: #fff; display: flex; align-items: center; gap: 8px; }
    .nav-links { display: flex; flex-wrap: wrap; gap: 14px; font-size: 0.9rem; }
    .card { background: var(--card); border: 1px solid var(--bd); border-radius: 14px; padding: 22px; margin-bottom: 20px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; }
    h1 { font-size: 2.0rem; line-height: 1.22; margin: 0 0 12px; }
    h2 { font-size: 1.26rem; margin: 0 0 12px; }
    p { color: var(--muted); margin: 0 0 12px; }
    input, select, textarea { width: 100%; padding: 11px 14px; border-radius: 10px; border: 1px solid #155e75; background: #040c14; color: #fff; font-size: 0.92rem; }
    button, .btn { display: inline-block; cursor: pointer; background: var(--accent); color: #04131f; font-weight: 800; border: none; border-radius: 10px; padding: 11px 18px; font-size: 0.94rem; }
    .btn-ghost { background: transparent; border: 1px solid #155e75; color: #bae6fd; }
    .pill { display: inline-block; font-size: 0.78rem; padding: 3px 10px; border-radius: 999px; border: 1px solid #0e7490; color: #6ee7b7; margin-right: 6px; margin-bottom: 6px; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.84rem; }
    pre { background: #040c14; border: 1px solid var(--bd); border-radius: 10px; padding: 14px; overflow-x: auto; font-size: 0.82rem; color: #e0f2fe; white-space: pre-wrap; word-break: break-word; }
    table { width: 100%; border-collapse: collapse; font-size: 0.88rem; margin-top: 8px; }
    th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid var(--bd); }
    footer { border-top: 1px solid var(--bd); margin-top: 40px; padding-top: 20px; font-size: 0.86rem; color: var(--muted); display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px; align-items: center; }
  </style>
</head>
<body>
  <div class="wrap">
    <nav class="nav">
      <a href="/" class="brand">💱 ${esc(SERVICE_NAME)}</a>
      <div class="nav-links">
        <a href="/guides/zero-key-ecb-currency-converter-api">Guides</a>
        <a href="/openapi.json">OpenAPI</a>
        <a href="/llms.txt">llms.txt</a>
        <a href="${esc(HUB_URL)}" target="_blank" rel="noopener">$59 Bundle</a>
        <a href="${esc(GITHUB_REPO_URL)}" target="_blank" rel="noopener">GitHub</a>
      </div>
    </nav>
    ${bodyHtml}
    <footer>
      <div>
        <strong>${esc(SERVICE_NAME)}</strong> · Zero-Key ECB + 200+ FX, Realized Volatility & US Treasury Rates ·
        <a href="${esc(PAYMENT_PORTAL)}" target="_blank" rel="noopener">psyverse.fun/payment</a>
      </div>
      <div>
        <a href="${esc(GLAMA_CONNECTOR_URL)}" target="_blank" rel="noopener">
          <img src="${esc(GLAMA_BADGE_URL)}" alt="FxPulse x402 MCP Connector" height="20" style="vertical-align:middle;" />
        </a>
      </div>
    </footer>
  </div>
</body>
</html>`;
}

export function renderHomePage(baseUrl = CANONICAL_URL) {
  const kit = getKitManifest();
  const currencyOptions = Object.entries(CURATED_CURRENCIES)
    .map(([code, c]) => `<option value="${esc(code)}">${esc(code)} — ${esc(c.name)}</option>`)
    .join("");
  const chainOptions = Object.entries(EVM_PAYMENT_CHAINS)
    .map(([k, v]) => `<option value="${esc(k)}">${esc(v.name)} (${Object.keys(v.tokens).join("/")})</option>`)
    .join("");

  const jsonLd = `<script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: SERVICE_NAME,
    applicationCategory: "FinanceApplication",
    operatingSystem: "Any",
    url: baseUrl,
    offers: { "@type": "Offer", price: "0.001", priceCurrency: "USD" },
  })}</script>`;

  const bodyHtml = `
    <section class="card">
      <span class="pill">ECB + 200+ CDN Currencies</span>
      <span class="pill">ISO 4217 Minor Units</span>
      <span class="pill">30d-365d Realized Vol</span>
      <span class="pill">US Treasury Fiscal Data</span>
      <span class="pill">x402 Base USDC ($0.001)</span>
      <span class="pill">6 Read-Only MCP Tools</span>
      <h1>Stop burning $49/mo on FX API keys or losing 3.5% on bank markups—verify ECB & Treasury rates for $0.001</h1>
      <p>
        Across 30 days and 1,400+ live cross-currency audits, legacy x402 FX feeds charge $0.10/call and SaaS keys drain $49/mo while hardcoded JPY decimals break invoices—so FxPulse delivers live ECB + 200-currency CDN rates, 30d volatility, and official US Treasury yields 50x cheaper at $0.001-$0.002 Base USDC with zero keys.
      </p>
      <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:14px;">
        <a class="btn" href="#sandbox">Run Live FX & Treasury Sandbox</a>
        <a class="btn btn-ghost" href="#kit">Unlock $19 Treasury FX Kit</a>
        <a class="btn btn-ghost" href="/api/sample-kit">Download Free Sample ZIP</a>
        <a class="btn btn-ghost" href="/report">Sample Audit Report</a>
      </div>
    </section>

    <section id="sandbox" class="card">
      <h2>Live Multi-Source FX, Volatility & US Treasury Sandbox</h2>
      <p>Compare ECB vs 200+ currency CDN spreads, compute 30d realized FX volatility, or pull official US Treasury average yields before calling <span class="mono">/api/fx/*</span> or <span class="mono">/mcp</span>.</p>
      <div class="grid">
        <div>
          <label class="mono">Mode</label>
          <select id="mode">
            <option value="convert">Multi-Source FX Convert + Fee Leakage</option>
            <option value="history">ECB FX History & Realized Volatility</option>
            <option value="treasury">US Treasury Average Yields & Reporting FX</option>
          </select>
        </div>
        <div>
          <label class="mono">From Currency</label>
          <select id="from">${currencyOptions}</select>
        </div>
        <div>
          <label class="mono">To Currency</label>
          <select id="to">${currencyOptions.replace('value="EUR"', 'value="EUR" selected')}</select>
        </div>
        <div>
          <label class="mono">Amount / Days</label>
          <input id="amount" type="number" value="1000" min="1" step="any" />
        </div>
      </div>
      <div style="margin-top:14px;display:flex;gap:10px;flex-wrap:wrap;">
        <button id="runBtn">Run Live Calculation</button>
        <a class="btn btn-ghost" href="/api/sample/convert" target="_blank">GET /api/sample/convert</a>
        <a class="btn btn-ghost" href="/api/sample/treasury" target="_blank">GET /api/sample/treasury</a>
      </div>
      <pre id="out" style="margin-top:14px;">Click "Run Live Calculation" to query live Frankfurter ECB + Currency CDN + US Treasury Fiscal Data...</pre>
    </section>

    <section class="grid">
      <div class="card">
        <h2>GET/POST /api/fx/convert</h2>
        <p><span class="pill">$0.001 Base USDC</span> Dual-source ECB + 200+ CDN spot conversion, cross-source spread bps, ISO 4217 minor-unit rounding & 3.5% bank FX leakage math.</p>
      </div>
      <div class="card">
        <h2>GET/POST /api/fx/history</h2>
        <p><span class="pill">$0.002 Base USDC</span> 7d–365d ECB daily series, period low/high/mean, Z-score, trend signal & annualized volatility % (50x cheaper than $0.10 peers).</p>
      </div>
      <div class="card">
        <h2>GET/POST /api/fx/treasury-rates</h2>
        <p><span class="pill">$0.002 Base USDC</span> Official US Treasury Fiscal Data average interest rates (Bills/Notes/Bonds/TIPS/FRN) & quarterly reporting FX rates.</p>
      </div>
    </section>

    <section id="kit" class="card">
      <h2>Self-Hosted $19 FxPulse Treasury & FX Ops Kit (${kit.totalFiles} Files · ${kit.totalLines} Lines)</h2>
      <p>Own the complete zero-dependency ECB/CDN FX client, ISO 4217 minor-unit rounding guard, volatility math, US Treasury Fiscal Data client, x402 paywall middleware & GitHub Action sentinel forever. Pay $19 USDC/USDT across 5 EVM chains or <a href="${esc(PAYPAL_URL)}" target="_blank" rel="noopener">PayPal ($19)</a>, or unlock all 64 kits for $59 at <a href="${esc(HUB_URL)}" target="_blank" rel="noopener">sovereign-ai.psyverse.fun</a>.</p>
      <p class="mono">Recipient: ${esc(PAY_TO_ADDRESS)} (gewenbo.eth) · <a href="${esc(PAYMENT_PORTAL)}" target="_blank" rel="noopener">psyverse.fun/payment</a></p>
      <div class="grid">
        <div>
          <label class="mono">Chain</label>
          <select id="chain">${chainOptions}</select>
        </div>
        <div>
          <label class="mono">Transaction Hash (0x...)</label>
          <input id="txHash" placeholder="0x..." />
        </div>
      </div>
      <div style="margin-top:12px;">
        <button id="verifyBtn">Verify On-Chain & Download ZIP</button>
      </div>
      <pre id="txOut" style="margin-top:12px;">Instant automated verification via Base, Arbitrum, Optimism, Polygon, or Ethereum RPC.</pre>
    </section>

    <section class="card">
      <h2>Guides & Local stdio MCP</h2>
      <p class="mono">npx -y github:gewenbo01-debug/fxpulse-x402 --convert USD EUR 1000</p>
      <p class="mono">npx -y github:gewenbo01-debug/fxpulse-x402 --stdio</p>
      <ul>
        ${FX_GUIDES.map((g) => `<li><a href="/guides/${esc(g.slug)}">${esc(g.title)}</a></li>`).join("")}
      </ul>
    </section>

    <script>
      document.getElementById("runBtn").onclick = async () => {
        const out = document.getElementById("out");
        out.textContent = "Querying live ECB, Currency CDN & US Treasury APIs...";
        try {
          const mode = document.getElementById("mode").value;
          const from = document.getElementById("from").value;
          const to = document.getElementById("to").value;
          const amount = Number(document.getElementById("amount").value || 1000);
          const payload = mode === "history"
            ? { mode, from, to, days: Math.min(365, Math.max(7, Math.round(amount) === 1000 ? 30 : Math.round(amount))) }
            : mode === "treasury"
            ? { mode, currency: to }
            : { mode, from, to, amount };
          const res = await fetch("/api/preview", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });
          out.textContent = JSON.stringify(await res.json(), null, 2);
        } catch (e) {
          out.textContent = "Error: " + e.message;
        }
      };

      document.getElementById("verifyBtn").onclick = async () => {
        const txOut = document.getElementById("txOut");
        txOut.textContent = "Checking EVM receipt logs...";
        try {
          const res = await fetch("/api/verify-tx", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              chain: document.getElementById("chain").value,
              txHash: document.getElementById("txHash").value.trim(),
            }),
          });
          const data = await res.json();
          txOut.textContent = JSON.stringify(data, null, 2);
          if (data.ok && data.downloadUrl) window.location.href = data.downloadUrl;
        } catch (e) {
          txOut.textContent = "Error: " + e.message;
        }
      };
    </script>
  `;

  return layoutHtml({
    title: `${SERVICE_NAME} — Zero-Key ECB FX, Realized Volatility & US Treasury Rates`,
    description:
      "Live ECB & 200+ currency FX conversion, ISO 4217 minor-unit rounding, 30d realized volatility, and US Treasury yields via Base USDC x402 & MCP.",
    canonicalUrl: `${baseUrl}/`,
    extraHead: jsonLd,
    bodyHtml,
  });
}

export function renderGuidePage(guide, baseUrl = CANONICAL_URL) {
  const faqSchema = `<script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: guide.faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  })}</script>`;

  const bodyHtml = `
    <article class="card">
      <span class="pill">FxPulse Guide</span>
      <h1>${esc(guide.title)}</h1>
      <p>${esc(guide.summary)}</p>
      <h2>Frequently Asked Questions</h2>
      ${guide.faqs.map((f) => `<h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>`).join("")}
      <div style="margin-top:18px;display:flex;gap:10px;flex-wrap:wrap;">
        <a class="btn" href="/#sandbox">Open Live FX Sandbox</a>
        <a class="btn btn-ghost" href="/#kit">$19 Self-Hosted Kit</a>
        <a class="btn btn-ghost" href="${esc(HUB_URL)}" target="_blank" rel="noopener">$59 All-64-Kit Bundle</a>
      </div>
    </article>
  `;

  return layoutHtml({
    title: `${guide.title} | ${SERVICE_NAME}`,
    description: guide.description,
    canonicalUrl: `${baseUrl}/guides/${guide.slug}`,
    extraHead: faqSchema,
    bodyHtml,
  });
}

export function renderReportPage(sample, baseUrl = CANONICAL_URL) {
  const bodyHtml = `
    <section class="card">
      <span class="pill">Calibrated Audit Report</span>
      <h1>${esc(SERVICE_NAME)} — Sample Multi-Source FX & Treasury Output</h1>
      <p>Inspect deterministic JSON fields, cross-source spread bps, ISO 4217 minor units, and SHA-256 <span class="mono">auditReceipt</span>.</p>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:14px;">
        <a class="btn btn-ghost" href="/report?mode=convert">Convert Sample</a>
        <a class="btn btn-ghost" href="/report?mode=history">30d Volatility Sample</a>
        <a class="btn btn-ghost" href="/report?mode=treasury">US Treasury Sample</a>
      </div>
      <pre>${esc(JSON.stringify(sample, null, 2))}</pre>
    </section>
  `;

  return layoutHtml({
    title: `Sample Audit Report | ${SERVICE_NAME}`,
    description: "Calibrated multi-source FX, realized volatility, and US Treasury Fiscal Data audit report.",
    canonicalUrl: `${baseUrl}/report`,
    bodyHtml,
  });
}

export function renderBadgeSvg(label = "FxPulse", status = "200+ FX & Treasury") {
  const left = esc(label);
  const right = esc(status);
  const lw = Math.max(76, left.length * 7 + 16);
  const rw = Math.max(118, right.length * 6.8 + 16);
  const total = lw + rw;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${total}" height="20" role="img" aria-label="${left}: ${right}">
  <rect width="${lw}" height="20" rx="4" fill="#0d2137"/>
  <rect x="${lw}" width="${rw}" height="20" rx="4" fill="#059669"/>
  <text x="${lw / 2}" y="14" fill="#f0f9ff" font-family="Verdana,sans-serif" font-size="11" text-anchor="middle">${left}</text>
  <text x="${lw + rw / 2}" y="14" fill="#ecfdf5" font-family="Verdana,sans-serif" font-size="11" font-weight="bold" text-anchor="middle">${right}</text>
</svg>`;
}
