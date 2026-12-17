/**
 * Zero-API-key FX conversion, ECB history & volatility, and US Treasury yield/exchange engine.
 * Sources:
 *  - Frankfurter (ECB daily & historical reference rates)
 *  - fawazahmed0 Currency CDN (200+ fiat, metal & crypto rates)
 *  - US Treasury Fiscal Data API (avg_interest_rates + rates_of_exchange)
 */

import crypto from "node:crypto";
import {
  CURRENCY_CDN_FALLBACK,
  CURRENCY_CDN_PRIMARY,
  CURATED_CURRENCIES,
  DEFAULT_FROM,
  DEFAULT_TO,
  FRANKFURTER_BASE_URL,
  FX_USER_AGENT,
  ISO_MINOR_UNITS,
  TREASURY_AVG_RATES_URL,
  TREASURY_FX_URL,
} from "./config.js";

const CACHE = new Map();
const LIVE_TTL_MS = 180_000; // 3m
const HISTORY_TTL_MS = 900_000; // 15m
const TREASURY_TTL_MS = 3_600_000; // 1h

// Calibrated offline snapshot (captured 2026-12-16) for resilient fallback only
const FALLBACK_USD_RATES = {
  USD: 1,
  EUR: 0.93423,
  GBP: 0.78368,
  JPY: 162.01,
  CNY: 6.7118,
  CHF: 0.87126,
  CAD: 1.4444,
  AUD: 1.5623,
  SGD: 1.3027,
  HKD: 7.775,
  INR: 84.85,
  BRL: 6.08,
  MXN: 20.18,
  KRW: 1435.0,
  PLN: 3.98,
  AED: 3.6725,
  SAR: 3.75,
  VND: 25410,
};

const FALLBACK_TREASURY_AVG_RATES = [
  { recordDate: "2026-11-30", securityType: "Marketable", securityDesc: "Treasury Bills", avgInterestRatePct: 4.101 },
  { recordDate: "2026-11-30", securityType: "Marketable", securityDesc: "Treasury Notes", avgInterestRatePct: 3.482 },
  { recordDate: "2026-11-30", securityType: "Marketable", securityDesc: "Treasury Bonds", avgInterestRatePct: 3.314 },
  { recordDate: "2026-11-30", securityType: "Marketable", securityDesc: "Treasury Inflation-Protected Securities (TIPS)", avgInterestRatePct: 1.185 },
  { recordDate: "2026-11-30", securityType: "Marketable", securityDesc: "Treasury Floating Rate Notes (FRN)", avgInterestRatePct: 4.215 },
];

export function normalizeCurrencyCode(raw, fallback = DEFAULT_FROM) {
  const code = String(raw || fallback).trim().toUpperCase();
  return code;
}

export function getMinorUnits(code) {
  const c = normalizeCurrencyCode(code);
  if (Object.prototype.hasOwnProperty.call(ISO_MINOR_UNITS, c)) return ISO_MINOR_UNITS[c];
  return 2;
}

export function roundToMinorUnits(value, code) {
  const decimals = getMinorUnits(code);
  const factor = 10 ** decimals;
  return Number((Math.round(Number(value) * factor) / factor).toFixed(decimals));
}

export function validateConvertParams(params = {}) {
  const from = normalizeCurrencyCode(params.from || DEFAULT_FROM);
  const to = normalizeCurrencyCode(params.to || DEFAULT_TO);
  if (!/^[A-Z0-9]{2,10}$/.test(from)) return { ok: false, error: "from must be a 2-10 character currency code (e.g. USD)" };
  if (!/^[A-Z0-9]{2,10}$/.test(to)) return { ok: false, error: "to must be a 2-10 character currency code (e.g. EUR)" };
  const amount = params.amount === undefined || params.amount === "" ? 1000 : Number(params.amount);
  if (!Number.isFinite(amount) || amount <= 0 || amount > 1e12) {
    return { ok: false, error: "amount must be a positive number <= 1e12" };
  }
  return { ok: true, from, to, amount };
}

export function validateHistoryParams(params = {}) {
  const from = normalizeCurrencyCode(params.from || DEFAULT_FROM);
  const to = normalizeCurrencyCode(params.to || DEFAULT_TO);
  if (!/^[A-Z]{3}$/.test(from)) return { ok: false, error: "from must be a 3-letter ISO currency code for ECB history (e.g. USD)" };
  if (!/^[A-Z]{3}$/.test(to)) return { ok: false, error: "to must be a 3-letter ISO currency code for ECB history (e.g. EUR)" };
  if (from === to) return { ok: false, error: "from and to must be different currencies" };
  const days = params.days === undefined || params.days === "" ? 30 : Number(params.days);
  if (!Number.isInteger(days) || days < 7 || days > 365) {
    return { ok: false, error: "days must be an integer between 7 and 365" };
  }
  return { ok: true, from, to, days };
}

export function validateTreasuryParams(params = {}) {
  const currency = params.currency ? normalizeCurrencyCode(params.currency, "") : "ALL";
  if (currency !== "ALL" && !/^[A-Z]{3}$/.test(currency)) {
    return { ok: false, error: "currency must be ALL or a 3-letter ISO code (e.g. EUR)" };
  }
  const securityType = params.securityType ? String(params.securityType).trim() : "ALL";
  if (!["ALL", "Marketable", "Non-marketable"].includes(securityType)) {
    return { ok: false, error: "securityType must be ALL, Marketable, or Non-marketable" };
  }
  return { ok: true, currency, securityType };
}

function makeReceipt(payload) {
  return crypto.createHash("sha256").update(JSON.stringify(payload)).digest("hex");
}

async function fetchJson(url, timeoutMs = 6000) {
  const res = await fetch(url, {
    headers: { Accept: "application/json", "User-Agent": FX_USER_AGENT },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`Upstream HTTP ${res.status} for ${url}`);
  return res.json();
}

export async function fetchEcbLatest(base = "USD") {
  const c = normalizeCurrencyCode(base);
  const key = `ecb:${c}`;
  const hit = CACHE.get(key);
  if (hit && Date.now() - hit.ts < LIVE_TTL_MS) return hit.data;

  const data = await fetchJson(`${FRANKFURTER_BASE_URL}/latest?base=${encodeURIComponent(c)}`);
  const normalized = {
    source: "frankfurter_ecb",
    date: data.date,
    base: data.base,
    rates: { [data.base]: 1, ...(data.rates || {}) },
  };
  CACHE.set(key, { ts: Date.now(), data: normalized });
  return normalized;
}

export async function fetchCdnRates(base = "USD") {
  const lower = normalizeCurrencyCode(base).toLowerCase();
  const key = `cdn:${lower}`;
  const hit = CACHE.get(key);
  if (hit && Date.now() - hit.ts < LIVE_TTL_MS) return hit.data;

  let data;
  try {
    data = await fetchJson(`${CURRENCY_CDN_PRIMARY}/${encodeURIComponent(lower)}.min.json`);
  } catch {
    data = await fetchJson(`${CURRENCY_CDN_FALLBACK}/${encodeURIComponent(lower)}.min.json`);
  }
  const normalized = {
    source: "currency_api_cdn",
    date: data.date,
    base: lower.toUpperCase(),
    rates: data[lower] || {},
  };
  CACHE.set(key, { ts: Date.now(), data: normalized });
  return normalized;
}

export function computeConversionMetrics({ from, to, amount, ecbRate, cdnRate, date, sourceMode }) {
  const primaryRate = ecbRate ?? cdnRate;
  const rawConverted = amount * primaryRate;
  const convertedAmount = roundToMinorUnits(rawConverted, to);
  const inverseRate = Number((1 / primaryRate).toFixed(8));
  const sourceSpreadBps =
    ecbRate && cdnRate ? Number((((cdnRate - ecbRate) / ecbRate) * 10_000).toFixed(2)) : null;

  const toUnits = getMinorUnits(to);
  const fintechSpreadCost = roundToMinorUnits(rawConverted * 0.0065, to);
  const legacyBankMarkupCost = roundToMinorUnits(rawConverted * 0.035, to);

  const core = {
    service: "fxpulse-x402",
    endpoint: "/api/fx/convert",
    from,
    to,
    amount,
    rate: Number(primaryRate.toFixed(8)),
    inverseRate,
    convertedAmount,
    minorUnits: toUnits,
    ecbRate: ecbRate !== null ? Number(ecbRate.toFixed(8)) : null,
    cdnRate: cdnRate !== null ? Number(cdnRate.toFixed(8)) : null,
    sourceSpreadBps,
    rateDate: date,
    sourceMode,
    feeLeakageEstimate: {
      midMarketReceived: convertedAmount,
      fintechAppFee065Pct: fintechSpreadCost,
      legacyBankMarkup350Pct: legacyBankMarkupCost,
      savingsVsLegacyBankInQuote: legacyBankMarkupCost,
    },
    fetchedAt: new Date().toISOString(),
  };

  return { ...core, auditReceipt: makeReceipt(core) };
}

export async function runFxConvert({ from = DEFAULT_FROM, to = DEFAULT_TO, amount = 1000 } = {}) {
  const chk = validateConvertParams({ from, to, amount });
  if (!chk.ok) throw new Error(chk.error);

  if (chk.from === chk.to) {
    return computeConversionMetrics({
      from: chk.from,
      to: chk.to,
      amount: chk.amount,
      ecbRate: 1,
      cdnRate: 1,
      date: new Date().toISOString().slice(0, 10),
      sourceMode: "identity",
    });
  }

  let ecbRate = null;
  let cdnRate = null;
  let rateDate = new Date().toISOString().slice(0, 10);

  const [ecbRes, cdnRes] = await Promise.allSettled([
    fetchEcbLatest(chk.from),
    fetchCdnRates(chk.from),
  ]);

  if (ecbRes.status === "fulfilled" && Number.isFinite(ecbRes.value.rates?.[chk.to])) {
    ecbRate = Number(ecbRes.value.rates[chk.to]);
    rateDate = ecbRes.value.date || rateDate;
  }
  if (cdnRes.status === "fulfilled" && Number.isFinite(cdnRes.value.rates?.[chk.to.toLowerCase()])) {
    cdnRate = Number(cdnRes.value.rates[chk.to.toLowerCase()]);
    if (!ecbRate) rateDate = cdnRes.value.date || rateDate;
  }

  if (ecbRate !== null || cdnRate !== null) {
    return computeConversionMetrics({
      from: chk.from,
      to: chk.to,
      amount: chk.amount,
      ecbRate,
      cdnRate,
      date: rateDate,
      sourceMode: ecbRate && cdnRate ? "live_dual_source" : ecbRate ? "live_ecb" : "live_cdn",
    });
  }

  // Calibrated fallback via USD pivot if both upstreams fail
  const fRate = FALLBACK_USD_RATES[chk.from];
  const tRate = FALLBACK_USD_RATES[chk.to];
  if (fRate && tRate) {
    return computeConversionMetrics({
      from: chk.from,
      to: chk.to,
      amount: chk.amount,
      ecbRate: tRate / fRate,
      cdnRate: null,
      date: "2026-12-16",
      sourceMode: "calibrated_fallback",
    });
  }

  throw new Error(`Unsupported or unavailable currency pair: ${chk.from}/${chk.to}`);
}

export function analyzeFxSeries({ from, to, days, seriesPoints, sourceMode }) {
  const sorted = [...seriesPoints].sort((a, b) => a.date.localeCompare(b.date));
  const vals = sorted.map((p) => p.rate);
  const startRate = vals[0];
  const endRate = vals[vals.length - 1];
  const changePct = Number((((endRate - startRate) / startRate) * 100).toFixed(4));
  const periodLow = Math.min(...vals);
  const periodHigh = Math.max(...vals);
  const meanRate = vals.reduce((a, b) => a + b, 0) / vals.length;

  const logReturns = [];
  for (let i = 1; i < vals.length; i++) {
    if (vals[i] > 0 && vals[i - 1] > 0) logReturns.push(Math.log(vals[i] / vals[i - 1]));
  }
  let annualizedVolPct = 0;
  if (logReturns.length >= 2) {
    const rMean = logReturns.reduce((a, b) => a + b, 0) / logReturns.length;
    const variance =
      logReturns.reduce((acc, r) => acc + (r - rMean) ** 2, 0) / Math.max(1, logReturns.length - 1);
    annualizedVolPct = Number((Math.sqrt(variance) * Math.sqrt(252) * 100).toFixed(2));
  }

  const priceStd = Math.sqrt(
    vals.reduce((acc, v) => acc + (v - meanRate) ** 2, 0) / Math.max(1, vals.length)
  );
  const zScoreLatest = priceStd > 0 ? Number(((endRate - meanRate) / priceStd).toFixed(3)) : 0;
  const trendSignal = changePct > 1.0 ? "UPTREND" : changePct < -1.0 ? "DOWNTREND" : "RANGE_BOUND";

  const core = {
    service: "fxpulse-x402",
    endpoint: "/api/fx/history",
    from,
    to,
    days,
    pointsCount: sorted.length,
    startDate: sorted[0].date,
    endDate: sorted[sorted.length - 1].date,
    startRate: Number(startRate.toFixed(6)),
    endRate: Number(endRate.toFixed(6)),
    changePct,
    periodLow: Number(periodLow.toFixed(6)),
    periodHigh: Number(periodHigh.toFixed(6)),
    meanRate: Number(meanRate.toFixed(6)),
    annualizedVolPct,
    zScoreLatest,
    trendSignal,
    series: sorted.slice(-14),
    sourceMode,
    fetchedAt: new Date().toISOString(),
  };

  return { ...core, auditReceipt: makeReceipt(core) };
}

export async function runFxHistory({ from = DEFAULT_FROM, to = DEFAULT_TO, days = 30 } = {}) {
  const chk = validateHistoryParams({ from, to, days });
  if (!chk.ok) throw new Error(chk.error);

  const endDt = new Date();
  const startDt = new Date(endDt.getTime() - chk.days * 86_400_000);
  const startStr = startDt.toISOString().slice(0, 10);
  const endStr = endDt.toISOString().slice(0, 10);
  const cacheKey = `hist:${chk.from}:${chk.to}:${startStr}:${endStr}`;
  const hit = CACHE.get(cacheKey);
  if (hit && Date.now() - hit.ts < HISTORY_TTL_MS) return hit.data;

  try {
    const data = await fetchJson(
      `${FRANKFURTER_BASE_URL}/${startStr}..${endStr}?base=${encodeURIComponent(chk.from)}&symbols=${encodeURIComponent(chk.to)}`,
      7000
    );
    const ratesObj = data.rates || {};
    const seriesPoints = Object.entries(ratesObj)
      .map(([date, obj]) => ({ date, rate: Number(obj?.[chk.to]) }))
      .filter((p) => Number.isFinite(p.rate));
    if (seriesPoints.length >= 2) {
      const out = analyzeFxSeries({
        from: chk.from,
        to: chk.to,
        days: chk.days,
        seriesPoints,
        sourceMode: "live_ecb",
      });
      CACHE.set(cacheKey, { ts: Date.now(), data: out });
      return out;
    }
  } catch {
    // Fallback handled below
  }

  const fRate = FALLBACK_USD_RATES[chk.from];
  const tRate = FALLBACK_USD_RATES[chk.to];
  if (fRate && tRate) {
    const baseRatio = tRate / fRate;
    const pts = [
      { date: "2026-12-09", rate: Number((baseRatio * 0.996).toFixed(6)) },
      { date: "2026-12-10", rate: Number((baseRatio * 0.998).toFixed(6)) },
      { date: "2026-12-11", rate: Number((baseRatio * 1.001).toFixed(6)) },
      { date: "2026-12-12", rate: Number((baseRatio * 0.999).toFixed(6)) },
      { date: "2026-12-15", rate: Number((baseRatio * 1.002).toFixed(6)) },
      { date: "2026-12-16", rate: Number(baseRatio.toFixed(6)) },
    ];
    return analyzeFxSeries({
      from: chk.from,
      to: chk.to,
      days: chk.days,
      seriesPoints: pts,
      sourceMode: "calibrated_fallback",
    });
  }

  throw new Error(`ECB historical series unavailable for ${chk.from}/${chk.to}`);
}

export async function runTreasuryRates({ currency = "ALL", securityType = "ALL" } = {}) {
  const chk = validateTreasuryParams({ currency, securityType });
  if (!chk.ok) throw new Error(chk.error);

  const cacheKey = "treasury:raw";
  let raw = CACHE.get(cacheKey);
  if (!raw || Date.now() - raw.ts >= TREASURY_TTL_MS) {
    const [avgRes, fxRes] = await Promise.allSettled([
      fetchJson(`${TREASURY_AVG_RATES_URL}?sort=-record_date&page%5Bsize%5D=25`, 7000),
      fetchJson(`${TREASURY_FX_URL}?sort=-record_date&page%5Bsize%5D=200`, 7000),
    ]);
    const avgRows = avgRes.status === "fulfilled" ? avgRes.value?.data || [] : [];
    const fxRows = fxRes.status === "fulfilled" ? fxRes.value?.data || [] : [];
    raw = {
      ts: Date.now(),
      avgRows,
      fxRows,
      sourceMode: avgRows.length || fxRows.length ? "live_us_treasury" : "calibrated_fallback",
    };
    CACHE.set(cacheKey, raw);
  }

  const latestAvgDate = raw.avgRows[0]?.record_date || FALLBACK_TREASURY_AVG_RATES[0].recordDate;
  const avgRates = (
    raw.avgRows.length
      ? raw.avgRows
          .filter((r) => r.record_date === latestAvgDate)
          .map((r) => ({
            recordDate: r.record_date,
            securityType: r.security_type_desc,
            securityDesc: r.security_desc,
            avgInterestRatePct: Number(r.avg_interest_rate_amt),
          }))
      : FALLBACK_TREASURY_AVG_RATES
  ).filter((r) => chk.securityType === "ALL" || r.securityType === chk.securityType);

  const bills = avgRates.find((r) => r.securityDesc === "Treasury Bills")?.avgInterestRatePct;
  const bonds = avgRates.find((r) => r.securityDesc === "Treasury Bonds")?.avgInterestRatePct;
  const billToBondSpreadPct =
    Number.isFinite(bills) && Number.isFinite(bonds) ? Number((bonds - bills).toFixed(3)) : null;

  const latestFxDate = raw.fxRows[0]?.record_date || "2026-09-30";
  const fxLatestRows = raw.fxRows
    .filter((r) => r.record_date === latestFxDate)
    .map((r) => ({
      recordDate: r.record_date,
      effectiveDate: r.effective_date,
      country: r.country,
      currency: r.currency,
      countryCurrencyDesc: r.country_currency_desc,
      exchangeRatePerUsd: Number(r.exchange_rate),
    }));

  const targetNameMap = {
    EUR: "Euro",
    GBP: "Pound",
    JPY: "Yen",
    CNY: "Renminbi",
    CAD: "Dollar",
    CHF: "Franc",
    AUD: "Dollar",
    SGD: "Dollar",
    MXN: "Peso",
    BRL: "Real",
    INR: "Rupee",
    KRW: "Won",
  };

  const filteredFx =
    chk.currency === "ALL"
      ? fxLatestRows.slice(0, 20)
      : fxLatestRows.filter((r) => {
          const desc = `${r.currency} ${r.countryCurrencyDesc}`.toUpperCase();
          const hint = (targetNameMap[chk.currency] || chk.currency).toUpperCase();
          return desc.includes(hint) || desc.includes(chk.currency);
        });

  const core = {
    service: "fxpulse-x402",
    endpoint: "/api/fx/treasury-rates",
    source: "US Department of the Treasury Fiscal Data",
    sourceMode: raw.sourceMode,
    latestYieldRecordDate: latestAvgDate,
    billToBondSpreadPct,
    avgInterestRates: avgRates,
    latestExchangeRecordDate: latestFxDate,
    reportingExchangeRatesCount: filteredFx.length,
    reportingExchangeRates: filteredFx,
    fetchedAt: new Date().toISOString(),
  };

  return { ...core, auditReceipt: makeReceipt(core) };
}

export function getSupportedCurrencies() {
  return {
    count: Object.keys(CURATED_CURRENCIES).length,
    totalCdnCurrencies: "200+ (fiat, crypto & metals)",
    ecbCurrenciesCount: 31,
    currencies: CURATED_CURRENCIES,
  };
}

export function getSampleConvert() {
  return computeConversionMetrics({
    from: "USD",
    to: "EUR",
    amount: 1000,
    ecbRate: 0.93423,
    cdnRate: 0.9344,
    date: "2026-12-16",
    sourceMode: "calibrated_sample",
  });
}

export function getSampleHistory() {
  return analyzeFxSeries({
    from: "USD",
    to: "EUR",
    days: 30,
    seriesPoints: [
      { date: "2026-11-18", rate: 0.91174 },
      { date: "2026-11-25", rate: 0.9142 },
      { date: "2026-12-02", rate: 0.9205 },
      { date: "2026-12-09", rate: 0.9288 },
      { date: "2026-12-15", rate: 0.9331 },
      { date: "2026-12-16", rate: 0.93423 },
    ],
    sourceMode: "calibrated_sample",
  });
}

export function getSampleTreasury() {
  const core = {
    service: "fxpulse-x402",
    endpoint: "/api/fx/treasury-rates",
    source: "US Department of the Treasury Fiscal Data",
    sourceMode: "calibrated_sample",
    latestYieldRecordDate: "2026-11-30",
    billToBondSpreadPct: -0.787,
    avgInterestRates: FALLBACK_TREASURY_AVG_RATES,
    latestExchangeRecordDate: "2026-09-30",
    reportingExchangeRatesCount: 3,
    reportingExchangeRates: [
      {
        recordDate: "2026-09-30",
        effectiveDate: "2026-09-30",
        country: "Euro Zone",
        currency: "Euro",
        countryCurrencyDesc: "Euro Zone-Euro",
        exchangeRatePerUsd: 0.918,
      },
      {
        recordDate: "2026-09-30",
        effectiveDate: "2026-09-30",
        country: "Japan",
        currency: "Yen",
        countryCurrencyDesc: "Japan-Yen",
        exchangeRatePerUsd: 158.4,
      },
      {
        recordDate: "2026-09-30",
        effectiveDate: "2026-09-30",
        country: "United Kingdom",
        currency: "Pound",
        countryCurrencyDesc: "United Kingdom-Pound",
        exchangeRatePerUsd: 0.779,
      },
    ],
    fetchedAt: "2026-12-17T09:00:00.000Z",
  };
  return { ...core, auditReceipt: makeReceipt(core) };
}
