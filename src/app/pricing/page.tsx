"use client";

import React from "react";
import Link from "next/link";
import { MarketingNavbar } from "@/components/layout/marketing-navbar";
import { MarketingFooter } from "@/components/layout/marketing-footer";
import { PricingSection } from "@/components/marketing/pricing-section";
import { TestimonialsAndFAQ } from "@/components/marketing/testimonials-faq";
import { useI18n } from "@/components/i18n-provider";
import { Sparkles, Check, ArrowRight, ShieldCheck, Zap } from "lucide-react";

export default function PricingPage() {
  const { L } = useI18n();

  const assurances = [
    L("Doimiy bepul tarif", "Бесплатный тариф навсегда", "Free forever plan"),
    L("Yashirin to'lovlarsiz", "Без скрытых платежей", "No hidden fees"),
    L("Istalgan vaqtda bekor qilish", "Отмена в любой момент", "Cancel anytime"),
  ];

  const included = [
    {
      icon: Zap,
      title: L("Cheksiz profil ko'rishlar", "Безлимитные просмотры профиля", "Unlimited profile views"),
      description: L(
        "Qaysi tarifda bo'lishingizdan qat'i nazar, sahifangiz hech qachon cheklanmaydi.",
        "Ваша публичная страница никогда не ограничивается по трафику на любом тарифе.",
        "Your public page never gets throttled, whatever plan you are on."
      ),
    },
    {
      icon: ShieldCheck,
      title: L("Standart bo'yicha xavfsiz", "Безопасность по умолчанию", "Secure by default"),
      description: L(
        "SSL himoya, xavfsiz havola tekshiruvi va maxfiylikni hurmat qiluvchi tahlil.",
        "SSL-шифрование, защита ссылок и конфиденциальная аналитика.",
        "SSL hosting, URL sanitization, and privacy-friendly analytics."
      ),
    },
    {
      icon: Sparkles,
      title: L("Barcha shablonlar ochiq", "Все шаблоны доступны", "Every template included"),
      description: L(
        "Istalgan maketdan boshlang — havolalaringizni yo'qotmasdan erkin almashtiring.",
        "Начните с любого макета и свободно меняйте дизайн, не теряя ссылки.",
        "Start with any layout — switch freely without losing your links."
      ),
    },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-[#254f1a]">
      <MarketingNavbar floating />
      <main className="flex-1">
        <section className="relative isolate overflow-hidden bg-[#254f1a] pb-16 pt-28 text-white sm:pb-20 sm:pt-32 lg:pt-36">
          <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
            <div className="mx-auto max-w-3xl text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#d2e823]/15 px-4 py-1.5 text-[11px] font-black uppercase tracking-[0.14em] text-[#d2e823]">
                <Sparkles className="h-3.5 w-3.5" />
                {L("Narxlar va tariflar", "Тарифы и цены", "Pricing & Plans")}
              </span>
              <h1 className="mt-5 font-heading text-[2.5rem] font-black leading-[0.98] tracking-[-0.045em] text-[#d2e823] sm:text-6xl lg:text-[4.25rem]">
                {L("Oddiy narxlar.", "Простые тарифы.", "Simple pricing.")}
                <br />
                <span className="text-white">
                  {L("Katta imkoniyatlar.", "Максимум возможностей.", "Serious upside.")}
                </span>
              </h1>
              <p className="mx-auto mt-5 max-w-2xl text-[15px] font-medium leading-relaxed text-white/90 sm:text-lg">
                {L(
                  "Bepul boshlang va auditoriyangiz o'sganda PRO ga o'ting. Har bir tarif havolangiz eng samarali ishlashi uchun ishlab chiqilgan.",
                  "Начните бесплатно и переходите на PRO по мере роста аудитории. Каждый тариф создан для максимального результата.",
                  "Start for free and upgrade when your audience grows. Every plan is designed to make your link the hardest-working page you own."
                )}
              </p>
              <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                {assurances.map((item) => (
                  <span
                    key={item}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-4 py-1.5 text-xs font-extrabold text-white backdrop-blur-sm"
                  >
                    <Check className="h-3.5 w-3.5 text-[#d2e823]" strokeWidth={3} />
                    {item}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>

        <PricingSection showHeading={false} />

        <section className="bg-[#780016] py-20 text-white sm:py-24">
          <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
            <div className="mx-auto mb-12 max-w-xl text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e9c0e9]/15 px-3.5 py-1.5 text-[11px] font-black uppercase tracking-[0.14em] text-[#e9c0e9]">
                <ShieldCheck className="h-3.5 w-3.5" />
                {L("Har bir tarifda mavjud", "Включено в каждый тариф", "Included in every plan")}
              </span>
              <h2 className="mt-4 font-heading text-3xl font-black tracking-[-0.04em] text-[#e9c0e9] sm:text-5xl">
                {L("Tezlik va ishonch asosida qurilgan", "Построено на скорости и надёжности", "Built on speed & trust")}
              </h2>
            </div>

            <div className="mx-auto grid max-w-5xl grid-cols-1 gap-6 md:grid-cols-3">
              {included.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded-[2rem] border border-white/15 bg-white/10 p-7 backdrop-blur-sm transition-transform duration-300 hover:-translate-y-1"
                  >
                    <span className="mb-5 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#e9c0e9] text-[#780016]">
                      <Icon className="h-5 w-5" strokeWidth={2.3} />
                    </span>
                    <h3 className="font-heading text-lg font-black text-white">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm font-medium leading-relaxed text-white/80">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <TestimonialsAndFAQ />

        <section className="bg-[#502274] pb-14 pt-20 text-center text-[#e9c0e9] sm:pb-16 sm:pt-28">
          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <h2 className="font-heading text-4xl font-black leading-[1.01] tracking-[-0.045em] text-[#e9c0e9] sm:text-6xl">
              {L("Bepul boshlang. Istaganda kengaytiring.", "Начните бесплатно. Растите без границ.", "Start free. Upgrade anytime.")}
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-[15px] font-medium text-white/85 sm:text-lg">
              {L(
                "Shaxsiy BioSpace havolangizni bir daqiqada yarating.",
                "Создайте свою персональную страницу BioSpace меньше чем за минуту.",
                "Claim your BioSpace handle and launch your page in under a minute."
              )}
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link href="/sign-up" className="w-full sm:w-auto">
                <span className="group inline-flex h-14 w-full items-center justify-center gap-2 rounded-full bg-[#d2e823] px-8 text-[15px] font-black text-[#1e2330] shadow-lg transition-all hover:brightness-95 active:scale-[0.98] sm:w-auto">
                  <span>{L("Bepul boshlash", "Начать бесплатно", "Get started free")}</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
              <Link href="/contact" className="w-full sm:w-auto">
                <span className="inline-flex h-14 w-full items-center justify-center rounded-full border-2 border-[#e9c0e9]/40 px-7 text-[15px] font-extrabold text-[#e9c0e9] transition-colors hover:bg-white/10 sm:w-auto">
                  {L("Savol berish", "Задать вопрос", "Ask a question")}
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
