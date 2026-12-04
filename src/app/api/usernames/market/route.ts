import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAutoRareEvaluation } from "@/lib/premium-usernames";
import {
  buildUsernameOhlcCandles,
  computeDynamicPriceQuote,
  getLiveExchangeMarket,
  getP2PVelocityBonusPct,
  recordUsernameDemandSignal,
} from "@/lib/username-exchange";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const rawUsername = (searchParams.get("username") || "").trim().toLowerCase();
    const timeframe = searchParams.get("timeframe") === "24H" ? "24H" : "7D";
    const signal = searchParams.get("signal");

    const [market, velocityPct] = await Promise.all([
      getLiveExchangeMarket(),
      getP2PVelocityBonusPct(),
    ]);

    if (!rawUsername) {
      return NextResponse.json({
        market: {
          tonUsd: market.tonUsd,
          tonChange24hPct: market.tonChange24hPct,
          btcUsd: market.btcUsd,
          btcChange24hPct: market.btcChange24hPct,
          usdUzsRate: market.usdUzsRate,
          cryptoFactorPct: market.cryptoFactorPct,
          velocityPct,
          source: market.source,
          fetchedAt: market.fetchedAt,
          config: market.config,
        },
      });
    }

    if (signal === "modal") {
      await recordUsernameDemandSignal(rawUsername, "MODAL_OPEN");
    }

    const dbListing = await prisma.premiumUsername.findUnique({
      where: { username: rawUsername },
    });
    const autoEval = !dbListing ? getAutoRareEvaluation(rawUsername) : null;

    const baseInput = dbListing
      ? dbListing
      : {
          username: rawUsername,
          price: autoEval?.price ?? 15,
          priceUzs: autoEval?.priceUzs ?? null,
          status: "AVAILABLE",
          demandScore: 0,
          views24h: 0,
          lastDemandAt: null,
          createdAt: new Date(),
        };

    const quote = computeDynamicPriceQuote(baseInput, market, velocityPct);
    const candles = await buildUsernameOhlcCandles({
      username: rawUsername,
      basePriceUsd: baseInput.price,
      quote,
      market,
      timeframe,
    });

    return NextResponse.json({
      market: {
        tonUsd: market.tonUsd,
        tonChange24hPct: market.tonChange24hPct,
        btcUsd: market.btcUsd,
        btcChange24hPct: market.btcChange24hPct,
        usdUzsRate: market.usdUzsRate,
        cryptoFactorPct: market.cryptoFactorPct,
        velocityPct,
        source: market.source,
        fetchedAt: market.fetchedAt,
        config: market.config,
      },
      quote,
      candles,
    });
  } catch (error) {
    console.error("Load username exchange market error:", error);
    return NextResponse.json({ error: "Birja ma'lumotlarini yuklashda xatolik" }, { status: 500 });
  }
}
