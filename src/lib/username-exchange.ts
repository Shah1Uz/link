import { prisma } from "@/lib/prisma";

export type ExchangeMarketMode = "HYBRID" | "CRYPTO_ONLY" | "DEMAND_ONLY" | "FIXED";

export interface ExchangeConfigSnapshot {
  dynamicPricing: boolean;
  mode: ExchangeMarketMode;
  baseRateUzs: number;
  sensitivity: number;
}

export interface LiveMarketState {
  tonUsd: number;
  tonBaseRefUsd: number;
  tonChange24hPct: number;
  btcUsd: number;
  btcChange24hPct: number;
  usdUzsRate: number;
  cryptoFactorPct: number;
  source: string;
  fetchedAt: string;
  sparkline7dTon: number[];
  config: ExchangeConfigSnapshot;
}

export interface DynamicPriceQuote {
  username: string;
  basePriceUsd: number;
  basePriceUzs: number;
  livePriceUsd: number;
  livePriceUzs: number;
  change24hPct: number;
  marketMultiplier: number;
  cryptoImpactPct: number;
  demandImpactPct: number;
  categoryVelocityPct: number;
  views24h: number;
  demandScore: number;
  sparkline: number[];
}

export interface OhlcCandlePoint {
  time: number; // Unix timestamp in seconds (strictly ascending for TradingView lightweight-charts)
  open: number;
  high: number;
  low: number;
  close: number;
}

const DEFAULT_TON_USD = 3.55;
const DEFAULT_TON_REF = 3.5;
const DEFAULT_BTC_USD = 96500;
const DEFAULT_UZS_RATE = 12800;
const MARKET_CACHE_TTL_MS = 3 * 60 * 1000;

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function roundUzsToNearest5000(amount: number): number {
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  return Math.max(5000, Math.round(amount / 5000) * 5000);
}

function buildBaselineSparkline(currentTon: number, changePct: number, points = 42): number[] {
  const start = currentTon / Math.max(0.25, 1 + changePct / 100);
  const series: number[] = [];
  for (let i = 0; i < points; i++) {
    const t = i / Math.max(1, points - 1);
    const wave = Math.sin(i * 0.72) * 0.014 + Math.cos(i * 1.31) * 0.008;
    const interpolated = start + (currentTon - start) * t;
    series.push(Number((interpolated * (1 + wave)).toFixed(4)));
  }
  series[series.length - 1] = Number(currentTon.toFixed(4));
  return series;
}

export async function getExchangeConfig(): Promise<ExchangeConfigSnapshot> {
  try {
    const settings = await prisma.platformSettings.findUnique({
      where: { id: "default" },
      select: {
        usernameDynamicPricing: true,
        usernameMarketMode: true,
        usernameBaseRateUzs: true,
        usernameSensitivity: true,
      },
    });
    if (!settings) {
      return {
        dynamicPricing: true,
        mode: "HYBRID",
        baseRateUzs: DEFAULT_UZS_RATE,
        sensitivity: 1.0,
      };
    }

    const modeRaw = (settings.usernameMarketMode || "HYBRID").toUpperCase();
    const mode: ExchangeMarketMode =
      modeRaw === "CRYPTO_ONLY" ||
      modeRaw === "DEMAND_ONLY" ||
      modeRaw === "FIXED" ||
      modeRaw === "HYBRID"
        ? modeRaw
        : "HYBRID";

    return {
      dynamicPricing: Boolean(settings.usernameDynamicPricing),
      mode,
      baseRateUzs: clamp(settings.usernameBaseRateUzs || DEFAULT_UZS_RATE, 9000, 30000),
      sensitivity: clamp(settings.usernameSensitivity ?? 1.0, 0.25, 2.5),
    };
  } catch {
    return {
      dynamicPricing: true,
      mode: "HYBRID",
      baseRateUzs: DEFAULT_UZS_RATE,
      sensitivity: 1.0,
    };
  }
}

interface ParsedSnapshotExtras {
  tonSparkline?: number[];
  btcUsd?: number;
  btcChange24hPct?: number;
}

function parseSnapshotExtras(rawJson: string | null | undefined, fallbackTon: number): ParsedSnapshotExtras {
  if (!rawJson) return {};
  try {
    const parsed = JSON.parse(rawJson);
    if (Array.isArray(parsed)) {
      return { tonSparkline: parsed.filter((n) => typeof n === "number" && Number.isFinite(n)) };
    }
    if (parsed && typeof parsed === "object") {
      return {
        tonSparkline: Array.isArray(parsed.tonSparkline)
          ? parsed.tonSparkline.filter((n: unknown) => typeof n === "number" && Number.isFinite(n))
          : undefined,
        btcUsd: typeof parsed.btcUsd === "number" ? parsed.btcUsd : undefined,
        btcChange24hPct: typeof parsed.btcChange24hPct === "number" ? parsed.btcChange24hPct : undefined,
      };
    }
  } catch {
    // ignore malformed json
  }
  return { tonSparkline: buildBaselineSparkline(fallbackTon, 0) };
}

async function fetchExternalMarketFeed(): Promise<{
  tonUsd?: number;
  tonChange24hPct?: number;
  btcUsd?: number;
  btcChange24hPct?: number;
  tonSparkline?: number[];
  uzsPerUsd?: number;
  source?: string;
}> {
  const result: {
    tonUsd?: number;
    tonChange24hPct?: number;
    btcUsd?: number;
    btcChange24hPct?: number;
    tonSparkline?: number[];
    uzsPerUsd?: number;
    source?: string;
  } = {};

  const cryptoPromise = (async () => {
    try {
      const res = await fetch(
        "https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=the-open-network,bitcoin&sparkline=true&price_change_percentage=24h",
        {
          headers: { Accept: "application/json" },
          signal: AbortSignal.timeout(4000),
          cache: "no-store",
        }
      );
      if (res.ok) {
        const rows = await res.json();
        if (Array.isArray(rows)) {
          const ton = rows.find((r: any) => r?.id === "the-open-network");
          const btc = rows.find((r: any) => r?.id === "bitcoin");
          if (ton && typeof ton.current_price === "number" && ton.current_price > 0) {
            result.tonUsd = Number(ton.current_price);
            result.tonChange24hPct = Number(ton.price_change_percentage_24h || 0);
            result.source = "COINGECKO+CBU";
            const prices: unknown = ton.sparkline_in_7d?.price;
            if (Array.isArray(prices) && prices.length > 10) {
              // Sample ~48 clean points from 168 hourly points
              const step = Math.max(1, Math.floor(prices.length / 48));
              const sampled: number[] = [];
              for (let i = 0; i < prices.length; i += step) {
                const v = Number(prices[i]);
                if (Number.isFinite(v) && v > 0) sampled.push(v);
              }
              if (sampled.length > 0) {
                sampled[sampled.length - 1] = result.tonUsd;
                result.tonSparkline = sampled;
              }
            }
          }
          if (btc && typeof btc.current_price === "number" && btc.current_price > 0) {
            result.btcUsd = Number(btc.current_price);
            result.btcChange24hPct = Number(btc.price_change_percentage_24h || 0);
          }
          if (result.tonUsd) return;
        }
      }
    } catch {
      // fall through to Binance
    }

    try {
      const binRes = await fetch(
        'https://api.binance.com/api/v3/ticker/24hr?symbols=["TONUSDT","BTCUSDT"]',
        {
          headers: { Accept: "application/json" },
          signal: AbortSignal.timeout(3500),
          cache: "no-store",
        }
      );
      if (binRes.ok) {
        const list = await binRes.json();
        if (Array.isArray(list)) {
          const ton = list.find((i: any) => i?.symbol === "TONUSDT");
          const btc = list.find((i: any) => i?.symbol === "BTCUSDT");
          if (ton?.lastPrice) {
            result.tonUsd = Number(ton.lastPrice);
            result.tonChange24hPct = Number(ton.priceChangePercent || 0);
            result.source = "BINANCE+CBU";
          }
          if (btc?.lastPrice) {
            result.btcUsd = Number(btc.lastPrice);
            result.btcChange24hPct = Number(btc.priceChangePercent || 0);
          }
        }
      }
    } catch {
      // offline/sandbox fallback handled gracefully by caller
    }
  })();

  const fxPromise = (async () => {
    try {
      const res = await fetch("https://cbu.uz/uz/arkhiv-kursov-valyut/json/USD/", {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(3500),
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        const entry = Array.isArray(data) ? data[0] : data;
        const rate = parseFloat(String(entry?.Rate || ""));
        if (Number.isFinite(rate) && rate >= 9000 && rate <= 25000) {
          result.uzsPerUsd = Math.round(rate / 10) * 10;
        }
      }
    } catch {
      // use fallback rate
    }
  })();

  await Promise.all([cryptoPromise, fxPromise]);
  return result;
}

function computeCryptoFactorPct(
  tonUsd: number,
  tonBaseRefUsd: number,
  tonChange24hPct: number,
  config: ExchangeConfigSnapshot
): number {
  if (!config.dynamicPricing || config.mode === "FIXED" || config.mode === "DEMAND_ONLY") {
    return 0;
  }
  const ref = Math.max(0.1, tonBaseRefUsd);
  const relFromRef = (tonUsd - ref) / ref;
  const raw = (relFromRef * 0.55 + (tonChange24hPct / 100) * 0.35) * config.sensitivity;
  return Number((clamp(raw, -0.18, 0.45) * 100).toFixed(2));
}

export async function getLiveExchangeMarket(options?: { forceRefresh?: boolean }): Promise<LiveMarketState> {
  const config = await getExchangeConfig();

  let existing: {
    id: string;
    priceUsd: number;
    baseReferenceUsd: number;
    change24hPercent: number;
    uzsPerUsd: number;
    sparklineJson: string | null;
    source: string;
    fetchedAt: Date;
  } | null = null;

  try {
    existing = await prisma.marketSnapshot.findUnique({
      where: { symbol: "TON_USD" },
    });
  } catch {
    existing = null;
  }

  const isFresh =
    existing && !options?.forceRefresh && Date.now() - existing.fetchedAt.getTime() < MARKET_CACHE_TTL_MS;

  if (isFresh && existing) {
    const extras = parseSnapshotExtras(existing.sparklineJson, existing.priceUsd);
    const uzsPerUsd = existing.uzsPerUsd || config.baseRateUzs;
    const cryptoFactorPct = computeCryptoFactorPct(
      existing.priceUsd,
      existing.baseReferenceUsd,
      existing.change24hPercent,
      config
    );
    return {
      tonUsd: existing.priceUsd,
      tonBaseRefUsd: existing.baseReferenceUsd,
      tonChange24hPct: existing.change24hPercent,
      btcUsd: extras.btcUsd ?? DEFAULT_BTC_USD,
      btcChange24hPct: extras.btcChange24hPct ?? 0.65,
      usdUzsRate: uzsPerUsd,
      cryptoFactorPct,
      source: existing.source,
      fetchedAt: existing.fetchedAt.toISOString(),
      sparkline7dTon:
        extras.tonSparkline && extras.tonSparkline.length >= 6
          ? extras.tonSparkline
          : buildBaselineSparkline(existing.priceUsd, existing.change24hPercent),
      config,
    };
  }

  const fresh = await fetchExternalMarketFeed();
  const tonUsd = fresh.tonUsd ?? existing?.priceUsd ?? DEFAULT_TON_USD;
  const tonChange24hPct = fresh.tonChange24hPct ?? existing?.change24hPercent ?? 1.4;
  const existingExtras = parseSnapshotExtras(existing?.sparklineJson, tonUsd);
  const btcUsd = fresh.btcUsd ?? existingExtras.btcUsd ?? DEFAULT_BTC_USD;
  const btcChange24hPct = fresh.btcChange24hPct ?? existingExtras.btcChange24hPct ?? 0.8;
  const uzsPerUsd = fresh.uzsPerUsd ?? existing?.uzsPerUsd ?? config.baseRateUzs;
  const baseReferenceUsd =
    existing?.baseReferenceUsd ??
    Number((tonUsd / Math.max(0.5, 1 + tonChange24hPct / 100)).toFixed(4)) ??
    DEFAULT_TON_REF;

  const sparkline =
    fresh.tonSparkline && fresh.tonSparkline.length >= 8
      ? fresh.tonSparkline
      : existingExtras.tonSparkline && existingExtras.tonSparkline.length >= 8
        ? [...existingExtras.tonSparkline.slice(-47), tonUsd]
        : buildBaselineSparkline(tonUsd, tonChange24hPct);

  const source = fresh.source
    ? fresh.uzsPerUsd
      ? fresh.source
      : `${fresh.source.split("+")[0]}+BASE`
    : fresh.uzsPerUsd
      ? "CACHED+CBU"
      : existing?.source || "BASELINE";

  const now = new Date();
  const payloadJson = JSON.stringify({
    tonSparkline: sparkline,
    btcUsd,
    btcChange24hPct,
  });

  try {
    await prisma.marketSnapshot.upsert({
      where: { symbol: "TON_USD" },
      update: {
        priceUsd: tonUsd,
        change24hPercent: tonChange24hPct,
        uzsPerUsd,
        sparklineJson: payloadJson,
        source,
        fetchedAt: now,
      },
      create: {
        id: "ton_usd",
        symbol: "TON_USD",
        priceUsd: tonUsd,
        baseReferenceUsd: Math.max(0.1, baseReferenceUsd),
        change24hPercent: tonChange24hPct,
        uzsPerUsd,
        sparklineJson: payloadJson,
        source,
        fetchedAt: now,
      },
    });
  } catch {
    // non-fatal if DB snapshot write skips
  }

  const cryptoFactorPct = computeCryptoFactorPct(tonUsd, baseReferenceUsd, tonChange24hPct, config);

  return {
    tonUsd,
    tonBaseRefUsd: baseReferenceUsd,
    tonChange24hPct,
    btcUsd,
    btcChange24hPct,
    usdUzsRate: uzsPerUsd,
    cryptoFactorPct,
    source,
    fetchedAt: now.toISOString(),
    sparkline7dTon: sparkline,
    config,
  };
}

/**
 * Computes P2P auction market velocity bonus (0% to +12%) based on settled auctions over the past 30 days.
 */
export async function getP2PVelocityBonusPct(): Promise<number> {
  try {
    const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const settled = await prisma.usernameAuction.findMany({
      where: { status: "COMPLETED", settledAt: { gte: since } },
      select: { startPriceUzs: true, currentBidUzs: true, buyNowPriceUzs: true },
      take: 40,
    });
    if (settled.length === 0) return 0;

    let ratioSum = 0;
    for (const a of settled) {
      const finalUzs = a.currentBidUzs > 0 ? a.currentBidUzs : a.buyNowPriceUzs || a.startPriceUzs;
      const ratio = finalUzs / Math.max(10000, a.startPriceUzs);
      ratioSum += clamp(ratio - 1, 0, 1.5);
    }
    const avgLift = ratioSum / settled.length;
    return Number((clamp(avgLift * 0.25, 0, 0.12) * 100).toFixed(2));
  } catch {
    return 0;
  }
}

export function getEffectiveDecayedDemandScore(
  demandScore: number | null | undefined,
  lastDemandAt: Date | string | null | undefined
): number {
  const raw = Math.max(0, Number(demandScore || 0));
  if (!lastDemandAt || raw <= 0) return raw;
  const lastTs = typeof lastDemandAt === "string" ? new Date(lastDemandAt).getTime() : lastDemandAt.getTime();
  const hoursElapsed = Math.max(0, (Date.now() - lastTs) / (1000 * 60 * 60));
  // Smooth hourly decay (~8% cool-down per idle hour)
  return Number((raw * Math.pow(0.92, hoursElapsed)).toFixed(3));
}

export function computeDynamicPriceQuote(
  input: {
    username: string;
    price: number;
    priceUzs?: number | null;
    status?: string;
    demandScore?: number | null;
    views24h?: number | null;
    lastDemandAt?: Date | string | null;
    createdAt?: Date | string | null;
  },
  market: LiveMarketState,
  categoryVelocityPct: number
): DynamicPriceQuote {
  const clean = input.username.trim().toLowerCase();
  const baseUsd = Math.max(0, Number(input.price || 0));
  const baseUzs =
    baseUsd <= 0
      ? 0
      : input.priceUzs && input.priceUzs > 0
        ? input.priceUzs
        : roundUzsToNearest5000(baseUsd * market.usdUzsRate);

  const decayedDemand = getEffectiveDecayedDemandScore(input.demandScore, input.lastDemandAt);
  const views24h = Math.max(0, Number(input.views24h || 0));

  // Sold or explicitly free overrides remain untouched
  if (
    baseUsd <= 0 ||
    input.status === "SOLD" ||
    !market.config.dynamicPricing ||
    market.config.mode === "FIXED"
  ) {
    return {
      username: clean,
      basePriceUsd: baseUsd,
      basePriceUzs: baseUzs,
      livePriceUsd: baseUsd,
      livePriceUzs: baseUzs,
      change24hPct: 0,
      marketMultiplier: 1,
      cryptoImpactPct: 0,
      demandImpactPct: 0,
      categoryVelocityPct: 0,
      views24h,
      demandScore: decayedDemand,
      sparkline: Array(14).fill(baseUsd),
    };
  }

  const sensitivity = market.config.sensitivity;
  const useCrypto = market.config.mode === "HYBRID" || market.config.mode === "CRYPTO_ONLY";
  const useDemand = market.config.mode === "HYBRID" || market.config.mode === "DEMAND_ONLY";

  const cryptoImpactPct = useCrypto ? market.cryptoFactorPct : 0;

  // Compute organic demand impact (-7% cooling if stagnant, up to +35% for heavily searched/clicked handles)
  let demandImpactPct = 0;
  if (useDemand) {
    const positiveBoost = Math.min(0.35, Math.log1p(decayedDemand) * 0.085) * sensitivity;
    const createdTs = input.createdAt
      ? typeof input.createdAt === "string"
        ? new Date(input.createdAt).getTime()
        : input.createdAt.getTime()
      : Date.now();
    const ageDays = Math.max(0, (Date.now() - createdTs) / (1000 * 60 * 60 * 24));
    const idlePenalty = decayedDemand < 0.15 && ageDays > 5 ? -Math.min(0.07, (ageDays - 5) * 0.006) : 0;
    demandImpactPct = Number((clamp(positiveBoost + idlePenalty, -0.08, 0.35) * 100).toFixed(2));
  }

  const velocityPct = useDemand ? Number((categoryVelocityPct * sensitivity).toFixed(2)) : 0;

  const multiplier = clamp(
    1 + cryptoImpactPct / 100 + demandImpactPct / 100 + velocityPct / 100,
    0.78,
    1.85
  );

  const rawLiveUsd = baseUsd * multiplier;
  const livePriceUsd =
    rawLiveUsd < 20
      ? Math.max(5, Math.round(rawLiveUsd * 2) / 2)
      : Math.max(5, Math.round(rawLiveUsd));

  const livePriceUzs = roundUzsToNearest5000(livePriceUsd * market.usdUzsRate);

  // 24h change reflects TON 24h shift + net demand momentum so gainers and pullbacks both read naturally
  const change24hPct = Number(
    clamp(
      (useCrypto ? market.tonChange24hPct * 0.55 * sensitivity : 0) +
        demandImpactPct * 0.85 +
        velocityPct * 0.5,
      -25,
      45
    ).toFixed(2)
  );

  // Build handle-specific 16-point mini sparkline anchored at livePriceUsd
  const tonTail = market.sparkline7dTon.slice(-16);
  const lastTon = tonTail[tonTail.length - 1] || market.tonUsd || DEFAULT_TON_USD;
  const hashSeed = clean.split("").reduce((acc, ch, idx) => acc + ch.charCodeAt(0) * (idx + 3), 0);

  const sparkline = tonTail.map((tonPt, idx) => {
    const ratio = tonPt / Math.max(0.1, lastTon);
    const localWobble = Math.sin((hashSeed + idx * 5) * 0.55) * 0.012;
    const progress = idx / Math.max(1, tonTail.length - 1);
    const demandRamp = 1 + (demandImpactPct / 100) * (progress - 0.5) * 0.6;
    const val = livePriceUsd * (1 + (ratio - 1) * (useCrypto ? 0.65 : 0.2) + localWobble) * demandRamp;
    return Number(Math.max(1, val).toFixed(2));
  });
  sparkline[sparkline.length - 1] = livePriceUsd;

  return {
    username: clean,
    basePriceUsd: baseUsd,
    basePriceUzs: baseUzs,
    livePriceUsd,
    livePriceUzs,
    change24hPct,
    marketMultiplier: Number(multiplier.toFixed(4)),
    cryptoImpactPct,
    demandImpactPct,
    categoryVelocityPct: velocityPct,
    views24h,
    demandScore: decayedDemand,
    sparkline,
  };
}

/**
 * Conservatively records demand signals (search lookup, buy modal inspect, purchase) with anti-spam cooldowns.
 */
export async function recordUsernameDemandSignal(
  rawUsername: string,
  kind: "SEARCH" | "MODAL_OPEN" | "PURCHASE"
): Promise<void> {
  try {
    const clean = rawUsername.trim().toLowerCase();
    if (!clean) return;

    const existing = await prisma.premiumUsername.findUnique({
      where: { username: clean },
      select: {
        id: true,
        status: true,
        price: true,
        demandScore: true,
        views24h: true,
        lastDemandAt: true,
      },
    });
    if (!existing || existing.status !== "AVAILABLE") return;

    const now = new Date();
    const msSinceLast = existing.lastDemandAt ? now.getTime() - existing.lastDemandAt.getTime() : Infinity;

    if (kind === "SEARCH" && msSinceLast < 30_000) return;
    if (kind === "MODAL_OPEN" && msSinceLast < 15_000) return;

    const decayed = getEffectiveDecayedDemandScore(existing.demandScore, existing.lastDemandAt);
    const boost = kind === "PURCHASE" ? 3.0 : kind === "MODAL_OPEN" ? 0.75 : 0.35;
    const nextScore = Number(clamp(decayed + boost, 0, 250).toFixed(3));

    await prisma.premiumUsername.update({
      where: { id: existing.id },
      data: {
        demandScore: nextScore,
        views24h: { increment: 1 },
        lastDemandAt: now,
      },
    });
  } catch {
    // Non-critical analytics write should never block user flows
  }
}

/**
 * Generates TradingView Lightweight Charts compatible OHLC candles (ascending unix seconds)
 * blending market sparkline history + persisted UsernamePriceTick snapshots.
 */
export async function buildUsernameOhlcCandles(options: {
  username: string;
  basePriceUsd: number;
  quote: DynamicPriceQuote;
  market: LiveMarketState;
  timeframe?: "24H" | "7D";
}): Promise<OhlcCandlePoint[]> {
  const clean = options.username.trim().toLowerCase();
  const timeframe = options.timeframe === "24H" ? "24H" : "7D";
  const count = timeframe === "24H" ? 24 : 42;
  const intervalSec = timeframe === "24H" ? 3600 : 4 * 3600;

  const nowSec = Math.floor(Date.now() / 1000);
  const alignedEndSec = nowSec - (nowSec % intervalSec);

  let persistedTicks: Array<{ priceUsd: number; recordedAt: Date }> = [];
  try {
    const since = new Date(Date.now() - (timeframe === "24H" ? 1 : 7) * 24 * 60 * 60 * 1000);
    persistedTicks = await prisma.usernamePriceTick.findMany({
      where: { username: clean, recordedAt: { gte: since } },
      orderBy: { recordedAt: "asc" },
      select: { priceUsd: true, recordedAt: true },
      take: 100,
    });
  } catch {
    persistedTicks = [];
  }

  const rawSeries = options.market.sparkline7dTon;
  const sliceCount = Math.min(rawSeries.length, count);
  const tonSlice = rawSeries.slice(-sliceCount);
  const endTon = tonSlice[tonSlice.length - 1] || options.market.tonUsd || DEFAULT_TON_USD;

  const hashSeed = clean.split("").reduce((acc, ch, idx) => acc + ch.charCodeAt(0) * (idx + 7), 0);
  const endPrice = Math.max(1, options.quote.livePriceUsd);
  const startOffsetRatio = 1 + options.quote.change24hPct / 100;
  const useCrypto = options.market.config.mode === "HYBRID" || options.market.config.mode === "CRYPTO_ONLY";

  const candles: OhlcCandlePoint[] = [];
  let prevClose = Math.max(1, endPrice / Math.max(0.5, startOffsetRatio));

  for (let i = 0; i < count; i++) {
    const time = alignedEndSec - (count - 1 - i) * intervalSec;
    const progress = i / Math.max(1, count - 1);

    const tonIdx = Math.min(tonSlice.length - 1, Math.floor(progress * (tonSlice.length - 1)));
    const tonPt = tonSlice[tonIdx] || endTon;
    const tonRel = (tonPt - endTon) / Math.max(0.1, endTon);

    // Check if there is a real recorded tick inside this bucket
    const matchingTick = persistedTicks.find((t) => {
      const ts = Math.floor(t.recordedAt.getTime() / 1000);
      return ts >= time && ts < time + intervalSec;
    });

    const harmonic = Math.sin((hashSeed + i * 3) * 0.61) * 0.014 + Math.cos(i * 1.17) * 0.009;
    const anchorCurve = (endPrice / Math.max(0.5, startOffsetRatio)) * (1 - progress) + endPrice * progress;

    let close = matchingTick
      ? matchingTick.priceUsd
      : anchorCurve * (1 + tonRel * (useCrypto ? 0.55 : 0.12) + harmonic);

    if (i === count - 1) {
      close = endPrice;
    }

    const open = i === 0 ? Number((close * (1 - harmonic * 0.5)).toFixed(2)) : prevClose;
    const wickScale = Math.abs(Math.sin(hashSeed + i * 2.1)) * 0.015 + 0.004;
    const high = Number((Math.max(open, close) * (1 + wickScale)).toFixed(2));
    const low = Number((Math.max(1, Math.min(open, close) * (1 - wickScale))).toFixed(2));

    close = Number(Math.max(1, close).toFixed(2));
    candles.push({ time, open: Number(open.toFixed(2)), high, low, close });
    prevClose = close;
  }

  return candles;
}

export async function recordPriceSnapshotTick(params: {
  username: string;
  priceUsd: number;
  priceUzs: number;
  tonPriceUsd?: number;
  demandMultiplier?: number;
}): Promise<void> {
  try {
    await prisma.usernamePriceTick.create({
      data: {
        username: params.username.trim().toLowerCase(),
        priceUsd: params.priceUsd,
        priceUzs: params.priceUzs,
        tonPriceUsd: params.tonPriceUsd ?? null,
        demandMultiplier: params.demandMultiplier ?? 1,
      },
    });
  } catch {
    // non-fatal
  }
}
