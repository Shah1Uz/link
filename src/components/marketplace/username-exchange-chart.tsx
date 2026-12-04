"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  createChart,
  CandlestickSeries,
  AreaSeries,
  ColorType,
  CrosshairMode,
  type UTCTimestamp,
} from "lightweight-charts";
import {
  TrendingUp,
  TrendingDown,
  Activity,
  CandlestickChart,
  LineChart,
  Loader2,
  Flame,
  RefreshCw,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export interface PublicMarketSummary {
  tonUsd: number;
  tonChange24hPct: number;
  btcUsd: number;
  btcChange24hPct: number;
  usdUzsRate: number;
  cryptoFactorPct: number;
  velocityPct: number;
  source: string;
  fetchedAt: string;
  config: {
    dynamicPricing: boolean;
    mode: string;
    baseRateUzs: number;
    sensitivity: number;
  };
}

export interface ExchangeCandlePoint {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
}

export interface ExchangeListingMeta {
  username: string;
  price: number;
  priceUzs: number;
  basePrice?: number;
  change24hPct?: number;
  cryptoImpactPct?: number;
  demandImpactPct?: number;
  categoryVelocityPct?: number;
  views24h?: number;
  sparkline?: number[];
}

export function ChangeBadge({
  pct,
  compact = false,
}: {
  pct?: number | null;
  compact?: boolean;
}) {
  const val = Number(pct || 0);
  if (!Number.isFinite(val) || Math.abs(val) < 0.05) {
    return (
      <span className="inline-flex items-center rounded-full border border-border/70 bg-surface/60 px-2 py-0.5 font-mono text-[10px] font-bold text-text-secondary tabular-nums">
        0.0%
      </span>
    );
  }
  const positive = val > 0;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 rounded-full border px-2 py-0.5 font-mono font-bold tabular-nums",
        compact ? "text-[9.5px]" : "text-[10.5px]",
        positive
          ? "border-emerald-500/35 bg-emerald-500/12 text-emerald-600 dark:text-emerald-300"
          : "border-rose-500/35 bg-rose-500/12 text-rose-600 dark:text-rose-300"
      )}
    >
      {positive ? (
        <TrendingUp className="h-2.5 w-2.5 shrink-0" />
      ) : (
        <TrendingDown className="h-2.5 w-2.5 shrink-0" />
      )}
      <span>
        {positive ? "+" : ""}
        {val.toFixed(1)}%
      </span>
    </span>
  );
}

export function MiniPriceSparkline({
  values,
  changePct,
}: {
  values?: number[];
  changePct?: number;
}) {
  const gradId = useId();
  const points = values && values.length >= 2 ? values : [10, 10.1, 10.05, 10.2];
  const min = Math.min(...points);
  const max = Math.max(...points);
  const range = Math.max(0.0001, max - min);

  const w = 74;
  const h = 26;
  const coords = points.map((v, idx) => {
    const x = (idx / (points.length - 1)) * w;
    const y = h - 3 - ((v - min) / range) * (h - 6);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const isUp = (changePct ?? points[points.length - 1] - points[0]) >= 0;
  const stroke = isUp ? "#10b981" : "#f43f5e";
  const areaPoints = `0,${h} ${coords.join(" ")} ${w},${h}`;

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="overflow-visible">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity="0.28" />
          <stop offset="100%" stopColor={stroke} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={areaPoints} fill={`url(#${gradId})`} />
      <polyline
        fill="none"
        stroke={stroke}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={coords.join(" ")}
      />
    </svg>
  );
}

export function UsernameExchangeChart({
  username,
  initialQuote,
  usdUzsRate,
}: {
  username: string;
  initialQuote: {
    price: number;
    priceUzs: number;
    basePrice?: number;
    change24hPct?: number;
    cryptoImpactPct?: number;
    demandImpactPct?: number;
    categoryVelocityPct?: number;
    views24h?: number;
  };
  usdUzsRate: number;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [timeframe, setTimeframe] = useState<"24H" | "7D">("7D");
  const [chartType, setChartType] = useState<"candle" | "area">("candle");
  const [currency, setCurrency] = useState<"USD" | "UZS">("USD");
  const [candles, setCandles] = useState<ExchangeCandlePoint[]>([]);
  const [liveQuote, setLiveQuote] = useState(initialQuote);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetch(
      `/api/usernames/market?username=${encodeURIComponent(username)}&timeframe=${timeframe}&signal=modal`,
      { cache: "no-store" }
    )
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) return;
        if (Array.isArray(data.candles)) {
          setCandles(data.candles);
        }
        if (data.quote) {
          setLiveQuote({
            price: data.quote.livePriceUsd,
            priceUzs: data.quote.livePriceUzs,
            basePrice: data.quote.basePriceUsd,
            change24hPct: data.quote.change24hPct,
            cryptoImpactPct: data.quote.cryptoImpactPct,
            demandImpactPct: data.quote.demandImpactPct,
            categoryVelocityPct: data.quote.categoryVelocityPct,
            views24h: data.quote.views24h,
          });
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [username, timeframe]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || candles.length === 0) return;

    const isDark =
      typeof document !== "undefined" && document.documentElement.classList.contains("dark");
    const chart = createChart(el, {
      width: el.clientWidth || 380,
      height: 215,
      layout: {
        background: { type: ColorType.Solid, color: "transparent" },
        textColor: isDark ? "#a1a1aa" : "#52525b",
        fontSize: 11,
      },
      grid: {
        vertLines: { color: isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)" },
        horzLines: { color: isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)" },
      },
      crosshair: { mode: CrosshairMode.Normal },
      rightPriceScale: {
        borderColor: isDark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.12)",
      },
      timeScale: {
        borderColor: isDark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.12)",
        timeVisible: true,
        secondsVisible: false,
      },
    });

    const scale = currency === "UZS" ? usdUzsRate : 1;

    if (chartType === "candle") {
      const series = chart.addSeries(CandlestickSeries, {
        upColor: "#10b981",
        downColor: "#f43f5e",
        borderVisible: false,
        wickUpColor: "#10b981",
        wickDownColor: "#f43f5e",
      });
      series.setData(
        candles.map((c) => ({
          time: c.time as UTCTimestamp,
          open: Number((c.open * scale).toFixed(currency === "UZS" ? 0 : 2)),
          high: Number((c.high * scale).toFixed(currency === "UZS" ? 0 : 2)),
          low: Number((c.low * scale).toFixed(currency === "UZS" ? 0 : 2)),
          close: Number((c.close * scale).toFixed(currency === "UZS" ? 0 : 2)),
        }))
      );
    } else {
      const isUp = (liveQuote.change24hPct ?? 0) >= 0;
      const color = isUp ? "#10b981" : "#f43f5e";
      const series = chart.addSeries(AreaSeries, {
        lineColor: color,
        topColor: isUp ? "rgba(16,185,129,0.32)" : "rgba(244,63,94,0.32)",
        bottomColor: isUp ? "rgba(16,185,129,0.01)" : "rgba(244,63,94,0.01)",
        lineWidth: 2,
      });
      series.setData(
        candles.map((c) => ({
          time: c.time as UTCTimestamp,
          value: Number((c.close * scale).toFixed(currency === "UZS" ? 0 : 2)),
        }))
      );
    }

    chart.timeScale().fitContent();

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.contentRect.width > 0) {
          chart.applyOptions({ width: entry.contentRect.width });
        }
      }
    });
    ro.observe(el);

    return () => {
      ro.disconnect();
      chart.remove();
    };
  }, [candles, chartType, currency, usdUzsRate, liveQuote.change24hPct]);

  return (
    <div className="space-y-2.5 rounded-2xl border border-border/80 bg-surface/40 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <span className="font-mono text-[11px] font-bold text-foreground">
            @{username} / {currency}
          </span>
          <ChangeBadge pct={liveQuote.change24hPct} compact />
        </div>

        <div className="flex items-center gap-1">
          {(["24H", "7D"] as const).map((tf) => (
            <button
              key={tf}
              type="button"
              onClick={() => setTimeframe(tf)}
              className={cn(
                "rounded-lg px-2 py-1 text-[10px] font-bold transition-colors",
                timeframe === tf
                  ? "bg-foreground text-background"
                  : "text-text-secondary hover:bg-surface hover:text-foreground"
              )}
            >
              {tf}
            </button>
          ))}
          <span aria-hidden="true" className="mx-0.5 h-3.5 w-px bg-border" />
          <button
            type="button"
            onClick={() => setCurrency((c) => (c === "USD" ? "UZS" : "USD"))}
            className="rounded-lg border border-border/70 px-2 py-1 text-[10px] font-bold text-text-secondary hover:text-foreground"
          >
            {currency}
          </button>
          <button
            type="button"
            onClick={() => setChartType((t) => (t === "candle" ? "area" : "candle"))}
            className="rounded-lg border border-border/70 p-1 text-text-secondary hover:text-foreground"
            title={chartType === "candle" ? "Chiziqli grafik" : "Shamchali grafik"}
          >
            {chartType === "candle" ? (
              <LineChart className="h-3.5 w-3.5" />
            ) : (
              <CandlestickChart className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>

      <div className="relative h-[215px] w-full">
        {loading && (
          <div className="absolute inset-0 z-10 flex items-center justify-center rounded-xl bg-background/50 backdrop-blur-[1px]">
            <Loader2 className="h-5 w-5 animate-spin text-emerald-500" />
          </div>
        )}
        <div ref={containerRef} className="h-full w-full" />
      </div>

      {/* Price Breakdown Strip */}
      <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-background/60 p-2 text-[10px]">
        <div>
          <span className="block text-text-secondary">Bazaviy</span>
          <span className="font-mono font-bold text-foreground">
            ${liveQuote.basePrice ?? liveQuote.price}
          </span>
        </div>
        <div>
          <span className="block text-text-secondary">TON Indeksi</span>
          <span
            className={cn(
              "font-mono font-bold",
              (liveQuote.cryptoImpactPct || 0) >= 0 ? "text-emerald-500" : "text-rose-500"
            )}
          >
            {(liveQuote.cryptoImpactPct || 0) >= 0 ? "+" : ""}
            {(liveQuote.cryptoImpactPct || 0).toFixed(1)}%
          </span>
        </div>
        <div>
          <span className="block text-text-secondary">Talab ({liveQuote.views24h ?? 0})</span>
          <span
            className={cn(
              "font-mono font-bold",
              (liveQuote.demandImpactPct || 0) >= 0 ? "text-emerald-500" : "text-rose-500"
            )}
          >
            {(liveQuote.demandImpactPct || 0) >= 0 ? "+" : ""}
            {((liveQuote.demandImpactPct || 0) + (liveQuote.categoryVelocityPct || 0)).toFixed(1)}%
          </span>
        </div>
      </div>
    </div>
  );
}

function TradingViewTonWidget({ isDark }: { isDark: boolean }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    setLoadError(false);
    container.innerHTML = "";

    const widgetDiv = document.createElement("div");
    widgetDiv.className = "tradingview-widget-container__widget";
    widgetDiv.style.height = "100%";
    widgetDiv.style.width = "100%";

    const script = document.createElement("script");
    script.type = "text/javascript";
    script.src =
      "https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js";
    script.async = true;
    script.textContent = JSON.stringify({
      autosize: true,
      symbol: "BINANCE:TONUSDT",
      interval: "60",
      timezone: "Asia/Tashkent",
      theme: isDark ? "dark" : "light",
      style: "1",
      locale: "en",
      allow_symbol_change: true,
      calendar: false,
      support_host: "https://www.tradingview.com",
    });
    script.onerror = () => setLoadError(true);

    container.appendChild(widgetDiv);
    container.appendChild(script);

    return () => {
      container.innerHTML = "";
    };
  }, [isDark]);

  if (loadError) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center">
        <p className="text-xs font-semibold text-foreground">
          TradingView vidjeti yuklanmadi (AdBlock yoki tarmoq cheklovi bo&apos;lishi mumkin).
        </p>
        <a
          href="https://www.tradingview.com/chart/?symbol=BINANCE%3ATONUSDT"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3 py-1.5 text-xs font-bold text-emerald-600 transition-colors hover:bg-emerald-500/20 dark:text-emerald-300"
        >
          <span>TradingView&apos;da ochish</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="tradingview-widget-container h-full w-full"
    />
  );
}

export function LiveMarketTickerBar({
  market,
  listings,
  onSelectUsername,
  onRefresh,
}: {
  market: PublicMarketSummary | null;
  listings: ExchangeListingMeta[];
  onSelectUsername?: (username: string) => void;
  onRefresh?: () => void;
}) {
  const [showTradingView, setShowTradingView] = useState(false);

  const topMovers = useMemo(() => {
    return [...listings]
      .sort((a, b) => Math.abs(b.change24hPct || 0) - Math.abs(a.change24hPct || 0))
      .slice(0, 6);
  }, [listings]);

  if (!market) return null;

  const isDark =
    typeof document !== "undefined" && document.documentElement.classList.contains("dark");
  const modeLabel =
    market.config.mode === "HYBRID"
      ? "GIBRID BIRJA (TON + TALAB)"
      : market.config.mode === "CRYPTO_ONLY"
        ? "KRIPTO KURS (TON/UZS)"
        : market.config.mode === "DEMAND_ONLY"
          ? "TALAB INDEKSI"
          : "QAT'IY NARX";

  return (
    <div className="space-y-3">
      <Card className="overflow-hidden border-emerald-500/25 bg-card/85 p-3 backdrop-blur-xl sm:px-4">
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-1 text-[10px] font-extrabold text-emerald-600 dark:text-emerald-300">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
              {modeLabel}
            </span>

            <div className="flex items-center gap-1.5 rounded-xl border border-border/70 bg-surface/50 px-2.5 py-1 text-xs">
              <span className="font-bold text-text-secondary">TON/USD</span>
              <span className="font-mono font-extrabold text-foreground tabular-nums">
                ${market.tonUsd.toFixed(2)}
              </span>
              <ChangeBadge pct={market.tonChange24hPct} compact />
            </div>

            <div className="flex items-center gap-1.5 rounded-xl border border-border/70 bg-surface/50 px-2.5 py-1 text-xs">
              <span className="font-bold text-text-secondary">USD/UZS</span>
              <span className="font-mono font-extrabold text-foreground tabular-nums">
                {market.usdUzsRate.toLocaleString("ru-RU")} so&apos;m
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {topMovers.slice(0, 4).map((item) => (
              <button
                key={item.username}
                type="button"
                onClick={() => onSelectUsername?.(item.username)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border/70 bg-background/80 px-2.5 py-1 text-[11px] font-semibold transition-colors hover:border-emerald-500/45"
              >
                <Flame className="h-3 w-3 text-amber-500" />
                <span className="font-mono font-bold text-foreground">@{item.username}</span>
                <span className="font-mono text-text-secondary">${item.price}</span>
                <ChangeBadge pct={item.change24hPct} compact />
              </button>
            ))}

            {onRefresh && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onRefresh}
                className="h-7 gap-1 rounded-xl px-2 text-[10.5px] font-bold"
                title="Jonli kursni yangilash"
              >
                <RefreshCw className="h-3 w-3" />
              </Button>
            )}

            <Button
              type="button"
              variant={showTradingView ? "default" : "outline"}
              size="sm"
              onClick={() => setShowTradingView((v) => !v)}
              className="h-7 gap-1.5 rounded-xl px-2.5 text-[10.5px] font-bold"
            >
              <Activity className="h-3 w-3 text-emerald-500" />
              <span>{showTradingView ? "TradingView yopish" : "TradingView TON/USDT"}</span>
            </Button>
          </div>
        </div>
      </Card>

      {showTradingView && (
        <Card className="overflow-hidden border-border/80 bg-card/90 p-3">
          <div className="mb-2 flex items-center justify-between px-1">
            <div className="flex items-center gap-2 text-xs font-bold text-foreground">
              <CandlestickChart className="h-4 w-4 text-emerald-500" />
              <span>TradingView Jonli Indeks — BINANCE:TONUSDT</span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="text-[10.5px] text-text-secondary">
                Manba: {market.source}
              </span>
              <a
                href="https://www.tradingview.com/chart/?symbol=BINANCE%3ATONUSDT"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[10.5px] font-bold text-emerald-600 hover:underline dark:text-emerald-400"
              >
                <span>TradingView</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
          <div className="h-[360px] w-full overflow-hidden rounded-xl border border-border/70 bg-background">
            <TradingViewTonWidget isDark={isDark} />
          </div>
        </Card>
      )}
    </div>
  );
}
