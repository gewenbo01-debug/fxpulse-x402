/**
 * Core configuration for FxPulse x402 (ECB & 200+ Currency FX, Realized Volatility & US Treasury Rates).
 */

export const SERVICE_ID = "fxpulse-x402";
export const SERVICE_NAME = "FxPulse x402";
export const SERVICE_VERSION = "1.0.0";
export const CANONICAL_URL = "https://fx.psyverse.fun";
export const GITHUB_REPO_URL = "https://github.com/gewenbo01-debug/fxpulse-x402";
export const GLAMA_CONNECTOR_URL =
  "https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/fxpulse-x402";
export const GLAMA_BADGE_URL =
  "https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/fxpulse-x402/badges/score.svg";
export const HUB_URL = "https://sovereign-ai.psyverse.fun";

export const PAY_TO_ADDRESS = "0x240C74A953Fc04Fe8cD713c68b53e94d9b449F8C";
export const BASE_USDC_ADDRESS = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
export const FACILITATOR_URL = process.env.X402_FACILITATOR_URL || "https://facilitator.payai.network";
export const PAYMENT_PORTAL = "https://psyverse.fun/payment";
export const PAYPAL_URL = "https://paypal.me/gewenbo888/19";

export const LICENSE_SIGNING_SECRET =
  process.env.FXPULSE_LICENSE_SECRET || "fxpulse-x402-treasury-secret-2026";

export const PRICING = {
  convertAtomic: "1000", // $0.001 USDC on Base
  historyAtomic: "2000", // $0.002 USDC on Base
  treasuryAtomic: "2000", // $0.002 USDC on Base
  kitUsd: 19,
  kitAtomic: 19_000_000,
};

export const FRANKFURTER_BASE_URL = "https://api.frankfurter.dev/v1";
export const CURRENCY_CDN_PRIMARY = "https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies";
export const CURRENCY_CDN_FALLBACK = "https://latest.currency-api.pages.dev/v1/currencies";
export const TREASURY_FX_URL =
  "https://api.fiscaldata.treasury.gov/services/api/fiscal_service/v1/accounting/od/rates_of_exchange";
export const TREASURY_AVG_RATES_URL =
  "https://api.fiscaldata.treasury.gov/services/api/fiscal_service/v2/accounting/od/avg_interest_rates";

export const FX_USER_AGENT = "FxPulse/1.0 (https://fx.psyverse.fun)";
export const DEFAULT_FROM = "USD";
export const DEFAULT_TO = "EUR";

export const ISO_MINOR_UNITS = {
  JPY: 0,
  KRW: 0,
  VND: 0,
  CLP: 0,
  ISK: 0,
  HUF: 0,
  PYG: 0,
  RWF: 0,
  UGX: 0,
  BHD: 3,
  JOD: 3,
  KWD: 3,
  OMR: 3,
  TND: 3,
  LYD: 3,
  IQD: 3,
  USDC: 6,
  USDT: 6,
  BTC: 8,
  ETH: 8,
  SOL: 8,
  XAU: 6,
  XAG: 6,
};

export const CURATED_CURRENCIES = {
  USD: { name: "US Dollar", symbol: "$", minorUnits: 2, ecbSupported: true },
  EUR: { name: "Euro", symbol: "€", minorUnits: 2, ecbSupported: true },
  GBP: { name: "British Pound", symbol: "£", minorUnits: 2, ecbSupported: true },
  JPY: { name: "Japanese Yen", symbol: "¥", minorUnits: 0, ecbSupported: true },
  CNY: { name: "Chinese Yuan", symbol: "¥", minorUnits: 2, ecbSupported: true },
  CHF: { name: "Swiss Franc", symbol: "CHF", minorUnits: 2, ecbSupported: true },
  CAD: { name: "Canadian Dollar", symbol: "C$", minorUnits: 2, ecbSupported: true },
  AUD: { name: "Australian Dollar", symbol: "A$", minorUnits: 2, ecbSupported: true },
  SGD: { name: "Singapore Dollar", symbol: "S$", minorUnits: 2, ecbSupported: true },
  HKD: { name: "Hong Kong Dollar", symbol: "HK$", minorUnits: 2, ecbSupported: true },
  INR: { name: "Indian Rupee", symbol: "₹", minorUnits: 2, ecbSupported: true },
  BRL: { name: "Brazilian Real", symbol: "R$", minorUnits: 2, ecbSupported: true },
  MXN: { name: "Mexican Peso", symbol: "MX$", minorUnits: 2, ecbSupported: true },
  KRW: { name: "South Korean Won", symbol: "₩", minorUnits: 0, ecbSupported: true },
  PLN: { name: "Polish Zloty", symbol: "zł", minorUnits: 2, ecbSupported: true },
  AED: { name: "UAE Dirham", symbol: "AED", minorUnits: 2, ecbSupported: false },
  SAR: { name: "Saudi Riyal", symbol: "SAR", minorUnits: 2, ecbSupported: false },
  VND: { name: "Vietnamese Dong", symbol: "₫", minorUnits: 0, ecbSupported: false },
};

export const EVM_PAYMENT_CHAINS = {
  base: {
    name: "Base Mainnet",
    chainId: 8453,
    rpcUrl: "https://mainnet.base.org",
    rpcUrls: ["https://mainnet.base.org", "https://base-rpc.publicnode.com", "https://1rpc.io/base"],
    tokens: { USDC: { address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", decimals: 6 } },
    explorer: "https://basescan.org/tx/",
  },
  arbitrum: {
    name: "Arbitrum One",
    chainId: 42161,
    rpcUrl: "https://arb1.arbitrum.io/rpc",
    rpcUrls: ["https://arb1.arbitrum.io/rpc", "https://arbitrum-one-rpc.publicnode.com", "https://1rpc.io/arb"],
    tokens: {
      USDC: { address: "0xaf88d065e77c8cC2239327C5EDb3A432268e5831", decimals: 6 },
      USDT: { address: "0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9", decimals: 6 },
    },
    explorer: "https://arbiscan.io/tx/",
  },
  optimism: {
    name: "Optimism",
    chainId: 10,
    rpcUrl: "https://mainnet.optimism.io",
    rpcUrls: ["https://mainnet.optimism.io", "https://optimism-rpc.publicnode.com", "https://1rpc.io/op"],
    tokens: {
      USDC: { address: "0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85", decimals: 6 },
      USDT: { address: "0x94b008aA00579c1307B0EF2c499aD98a8ce58e58", decimals: 6 },
    },
    explorer: "https://optimistic.etherscan.io/tx/",
  },
  polygon: {
    name: "Polygon PoS",
    chainId: 137,
    rpcUrl: "https://polygon-bor-rpc.publicnode.com",
    rpcUrls: ["https://polygon-bor-rpc.publicnode.com", "https://1rpc.io/matic", "https://polygon-rpc.com"],
    tokens: {
      USDC: { address: "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359", decimals: 6 },
      USDT: { address: "0xc2132D05D31c914a87C6611C10748AEb04B58e8F", decimals: 6 },
    },
    explorer: "https://polygonscan.com/tx/",
  },
  ethereum: {
    name: "Ethereum Mainnet",
    chainId: 1,
    rpcUrl: "https://ethereum-rpc.publicnode.com",
    rpcUrls: ["https://ethereum-rpc.publicnode.com", "https://1rpc.io/eth", "https://cloudflare-eth.com"],
    tokens: {
      USDC: { address: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", decimals: 6 },
      USDT: { address: "0xdAC17F958D2ee523a2206206994597C13D831ec7", decimals: 6 },
    },
    explorer: "https://etherscan.io/tx/",
  },
};

export const FX_GUIDES = [
  {
    slug: "zero-key-ecb-currency-converter-api",
    title: "Zero-Key ECB & 200+ Currency FX Converter API for AI Agents ($0.001/Call)",
    description:
      "Replace $49/mo forex API keys with live European Central Bank rates, 200+ CDN currency pairs, and ISO 4217 minor-unit rounding via x402.",
    summary:
      "Invoicing, payroll, and pricing agents break when JPY gets 2 decimals or when AED/VND fail ECB-only lookups. FxPulse cross-checks Frankfurter ECB rates against a 200+ currency CDN, computes cross-source spread in bps, and rounds to exact ISO 4217 minor units for $0.001.",
    faqs: [
      {
        q: "Why does FxPulse query both Frankfurter ECB and Currency CDN?",
        a: "ECB covers 31 core fiat currencies with official European Central Bank reference fixings, while the CDN feed extends coverage to 200+ fiat, precious metal, and crypto tickers and lets FxPulse flag cross-source spread bps.",
      },
      {
        q: "How are ISO 4217 minor units handled for JPY, KRW, or KWD?",
        a: "FxPulse automatically applies 0 decimals for zero-decimal currencies like JPY/KRW/VND, 3 decimals for KWD/BHD/OMR, and 2 decimals for standard fiat pairs.",
      },
    ],
  },
  {
    slug: "ecb-fx-history-volatility-x402",
    title: "ECB Historical FX Series & Realized Volatility API at $0.002 vs $0.10/Call",
    description:
      "Fetch 7-to-365-day European Central Bank FX time series, min/max/mean bands, Z-score, and annualized realized volatility 50x cheaper via Base USDC.",
    summary:
      "Legacy x402 endpoints charge up to $0.10 per historical ECB query. FxPulse delivers full daily ECB series, period extremes, annualized volatility %, and trend signals for $0.002 Base USDC with zero API keys.",
    faqs: [
      {
        q: "How is annualized FX volatility computed?",
        a: "FxPulse computes daily log returns across business-day ECB fixings, calculates sample standard deviation, and scales by sqrt(252) to return annualizedVolPct.",
      },
      {
        q: "What date window does /api/fx/history support?",
        a: "Pass days between 7 and 365 (default 30) for any ECB-supported base/quote pair.",
      },
    ],
  },
  {
    slug: "us-treasury-yields-and-reporting-fx-api",
    title: "US Treasury Average Interest Rates & Official Reporting Exchange Rates API",
    description:
      "Query official US Treasury Fiscal Data yields (Bills, Notes, Bonds, TIPS, FRNs) and quarterly reporting exchange rates for tax & accounting agents.",
    summary:
      "US tax, treasury, and cross-border accounting agents require official Treasury reporting exchange rates and sovereign yield benchmarks—not retail spot quotes. FxPulse pulls live Fiscal Data v1/v2 records for $0.002 per call.",
    faqs: [
      {
        q: "Which Treasury security types are returned?",
        a: "Marketable Treasury Bills, Notes, Bonds, TIPS, and Floating Rate Notes (FRNs), plus Non-marketable series, along with calculated billToBondSpreadPct.",
      },
      {
        q: "Can I filter Treasury reporting exchange rates by currency?",
        a: "Yes. Pass currency=EUR (or JPY, CNY, GBP, etc.) to /api/fx/treasury-rates to inspect official US Treasury reporting rates alongside average yields.",
      },
    ],
  },
  {
    slug: "iso-4217-minor-units-invoice-rounding",
    title: "Preventing Multi-Currency Invoice Rounding Bugs & Hidden 3.5% Bank FX Markups",
    description:
      "Audit cross-border invoices for ISO 4217 minor-unit compliance and quantify bank FX spread leakage in seconds via MCP.",
    summary:
      "Sending 2-decimal JPY amounts to payment processors triggers rejection errors, while legacy banks silently skim 3.5% FX markups. FxPulse enforces ISO 4217 minor-unit formatting and benchmarks every conversion against mid-market rates.",
    faqs: [
      {
        q: "What does feeLeakageEstimate measure?",
        a: "It compares mid-market conversion against a 0.65% fintech spread and a 3.5% legacy bank/card FX markup so treasury agents see exact USD/quote savings.",
      },
      {
        q: "Are all FxPulse MCP tools safe for autonomous loops?",
        a: "Yes. All 6 MCP tools include readOnlyHint: true, destructiveHint: false, and strict additionalProperties: false JSON schemas.",
      },
    ],
  },
  {
    slug: "x402-fx-api-vs-saas-forex-pricing",
    title: "Pay-Per-Call x402 FX & Treasury Data ($0.001) vs $49/mo SaaS Currency Keys",
    description:
      "Save 95%+ on forex and treasury data by replacing monthly API subscriptions with Base USDC x402 or the $19 self-hosted FxPulse Kit.",
    summary:
      "SaaS currency APIs gate historical endpoints and commercial usage behind $49-$149/mo subscriptions. FxPulse charges $0.001-$0.002 per call via Base USDC—or $19 once for the full self-hosted 8-file Treasury & FX Ops Kit.",
    faqs: [
      {
        q: "How much do 5,000 FX conversions cost on FxPulse?",
        a: "At $0.001 per call, 5,000 conversions cost $5.00 total in Base USDC with zero monthly minimums.",
      },
      {
        q: "How do teams unlock the $19 self-hosted kit?",
        a: "Send $19 USDC/USDT on Base, Arbitrum, Optimism, Polygon, or Ethereum to 0x240C74A953Fc04Fe8cD713c68b53e94d9b449F8C and verify txHash at POST /api/verify-tx.",
      },
    ],
  },
];
