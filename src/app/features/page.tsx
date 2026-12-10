"use client";

import React from "react";
import Link from "next/link";
import { MarketingNavbar } from "@/components/layout/marketing-navbar";
import { MarketingFooter } from "@/components/layout/marketing-footer";
import { FeaturesShowcase } from "@/components/marketing/features-showcase";
import { HowItWorks } from "@/components/marketing/how-it-works";
import { useI18n } from "@/components/i18n-provider";
import {
  Sparkles,
  ArrowRight,
  Gauge,
  ShieldCheck,
  Layers,
  MousePointerClick,
} from "lucide-react";

export default function FeaturesPage() {
  const { L } = useI18n();

  const highlights = [
    { icon: Gauge, value: "< 200ms", label: L("O'rtacha yuklanish", "Средняя загрузка", "Average load time") },
    { icon: Layers, value: "20+", label: L("Dizayner shablonlar", "Дизайнерских шаблонов", "Designer templates") },
    { icon: MousePointerClick, value: "12M+", label: L("Oylik bosishlar", "Кликов в месяц", "Clicks tracked monthly") },
    { icon: ShieldCheck, value: "99.99%", label: L("Barqaror ishlash", "Стабильность работы", "Profile uptime") },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-[#254f1a]">
      <MarketingNavbar floating />
      <main className="flex-1">
        <section className="relative isolate overflow-hidden bg-[#254f1a] pb-20 pt-28 text-white sm:pb-24 sm:pt-32 lg:pt-36">
          <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
            <div className="mx-auto max-w-3xl text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#d2e823]/15 px-4 py-1.5 text-[11px] font-black uppercase tracking-[0.14em] text-[#d2e823]">
                <Sparkles className="h-3.5 w-3.5" />
                {L("Platforma imkoniyatlari", "Возможности платформы", "Platform Capabilities")}
              </span>
              <h1 className="mt-5 font-heading text-[2.5rem] font-black leading-[0.98] tracking-[-0.045em] text-[#d2e823] sm:text-6xl lg:text-[4.25rem]">
                {L("Ijodkorlar uchun yaratilgan.", "Создано для авторов.", "Engineered for creators.")}
                <br />
                <span className="text-white">
                  {L("Natija uchun moslashtirilgan.", "Оптимизировано для роста.", "Optimized for conversions.")}
                </span>
              </h1>
              <p className="mx-auto mt-5 max-w-2xl text-[15px] font-medium leading-relaxed text-white/90 sm:text-lg">
                {L(
                  "BioSpace ni zamonaviy ijodkorlar, artistlar, tadbirkorlar va brendlar uchun eng qulay Link-in-Bio vositasiga aylantirgan barcha imkoniyatlar bilan tanishing.",
                  "Откройте для себя все мощные инструменты, которые делают BioSpace лучшей Link-in-Bio платформой для авторов, артистов и брендов.",
                  "Discover all the powerful features that make BioSpace the premier Link-in-Bio tool for modern creators, artists, founders, and digital brands."
                )}
              </p>
              <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Link href="/sign-up" className="w-full sm:w-auto">
                  <span className="group inline-flex h-14 w-full items-center justify-center gap-2 rounded-full bg-[#e9c0e9] px-8 text-[15px] font-black text-[#1e2330] shadow-lg transition-all hover:bg-[#dfb0df] active:scale-[0.98] sm:w-auto">
                    <span>{L("Bepul boshlash", "Начать бесплатно", "Get started free")}</span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </Link>
                <Link href="/pricing" className="w-full sm:w-auto">
                  <span className="inline-flex h-14 w-full items-center justify-center rounded-full border-2 border-[#d2e823]/40 px-8 text-[15px] font-extrabold text-[#d2e823] transition-colors hover:bg-white/10 sm:w-auto">
                    {L("Tariflarni solishtirish", "Сравнить тарифы", "Compare plans")}
                  </span>
                </Link>
              </div>
            </div>

            <div className="mx-auto mt-14 grid max-w-4xl grid-cols-2 gap-3.5 sm:grid-cols-4 sm:gap-4">
              {highlights.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.label}
                    className="flex flex-col items-center gap-2 rounded-[1.75rem] border border-white/15 bg-white/10 p-5 text-center backdrop-blur-sm transition-transform duration-300 hover:-translate-y-0.5"
                  >
                    <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#d2e823] text-[#1e2330]">
                      <Icon className="h-5 w-5" strokeWidth={2.3} />
                    </span>
                    <span className="font-heading text-2xl font-black tracking-tight text-white">
                      {item.value}
                    </span>
                    <span className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-white/75">
                      {item.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <FeaturesShowcase />
        <HowItWorks />

        <section className="bg-[#502274] pb-14 pt-20 text-center text-[#e9c0e9] sm:pb-16 sm:pt-28">
          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <h2 className="font-heading text-4xl font-black leading-[1.01] tracking-[-0.045em] text-[#e9c0e9] sm:text-6xl">
              {L("Bir necha daqiqada sahifangizni oching.", "Запустите страницу за минуты.", "Launch your page in minutes.")}
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-[15px] font-medium text-white/85 sm:text-lg">
              {L(
                "Shaxsiy username band qiling, shablon tanlang va hamma narsani bitta havolada ulashing.",
                "Займите свой ник, выберите шаблон и делитесь всем контентом через одну ссылку.",
                "Claim your handle, pick a template, and share everything you create from one simple link."
              )}
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link href="/sign-up" className="w-full sm:w-auto">
                <span className="group inline-flex h-14 w-full items-center justify-center gap-2 rounded-full bg-[#d2e823] px-8 text-[15px] font-black text-[#1e2330] shadow-lg transition-all hover:brightness-95 active:scale-[0.98] sm:w-auto">
                  <span>{L("Havolangizni oling", "Получить ссылку", "Claim your link")}</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
              <Link href="/templates" className="w-full sm:w-auto">
                <span className="inline-flex h-14 w-full items-center justify-center rounded-full border-2 border-[#e9c0e9]/40 px-7 text-[15px] font-extrabold text-[#e9c0e9] transition-colors hover:bg-white/10 sm:w-auto">
                  {L("Shablonlarni ko'rish", "Смотреть шаблоны", "Explore templates")}
                </span>
              </Link>
            </div>
          </div>
        </section>
      </main>
      <MarketingFooter variant="linktree" />
    </div>
  );
}
