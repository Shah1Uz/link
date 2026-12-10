"use client";

import React from "react";
import Link from "next/link";
import { MarketingNavbar } from "@/components/layout/marketing-navbar";
import { MarketingFooter } from "@/components/layout/marketing-footer";
import { TestimonialsAndFAQ } from "@/components/marketing/testimonials-faq";
import { useI18n } from "@/components/i18n-provider";
import {
  Sparkles,
  MessageSquare,
  CreditCard,
  LayoutTemplate,
  ArrowRight,
  ArrowUpRight,
} from "lucide-react";

export default function FAQPage() {
  const { L } = useI18n();

  const quickLinks = [
    {
      href: "/contact",
      icon: MessageSquare,
      title: L("Qo'llab-quvvatlash", "Служба поддержки", "Contact support"),
      description: L(
        "Mutaxassis bilan bog'laning — odatda bir necha soat ichida javob beramiz.",
        "Свяжитесь с живым специалистом — обычно отвечаем за пару часов.",
        "Reach a human — we usually reply within a few hours."
      ),
      iconBg: "bg-[#254f1a] text-[#d2e823]",
    },
    {
      href: "/pricing",
      icon: CreditCard,
      title: L("Narxlar va to'lovlar", "Тарифы и оплата", "Pricing & billing"),
      description: L(
        "Tariflarni solishtiring va har bir rejaga nimalar kirishini ko'ring.",
        "Сравните планы, периоды оплаты и включённые возможности.",
        "Compare plans, billing cycles, and what is included."
      ),
      iconBg: "bg-[#502274] text-[#e9c0e9]",
    },
    {
      href: "/templates",
      icon: LayoutTemplate,
      title: L("Shablonlar galereyasi", "Галерея шаблонов", "Templates gallery"),
      description: L(
        "Barcha maketlarni ko'rib chiqing va brendingizga mosini tanlang.",
        "Посмотрите все макеты и найдите идеальный для вашего бренда.",
        "Preview every layout and find the one that fits your brand."
      ),
      iconBg: "bg-[#2665d6] text-white",
    },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-[#2665d6]">
      <MarketingNavbar floating />
      <main className="flex-1">
        <section className="relative isolate overflow-hidden bg-[#2665d6] pb-20 pt-28 text-white sm:pb-24 sm:pt-32 lg:pt-36">
          <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
            <div className="mx-auto max-w-3xl text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-4 py-1.5 text-[11px] font-black uppercase tracking-[0.14em] text-[#d2e823]">
                <Sparkles className="h-3.5 w-3.5" />
                {L("Yordam markazi", "Центр поддержки", "Support Center")}
              </span>
              <h1 className="mt-5 font-heading text-[2.5rem] font-black leading-[0.98] tracking-[-0.045em] text-white sm:text-6xl lg:text-[4.25rem]">
                {L("Bugun sizga qanday ", "Чем мы можем ", "How can we ")}
                <span className="text-[#d2e823]">
                  {L("yordam bera olamiz?", "вам помочь?", "help you today?")}
                </span>
              </h1>
              <p className="mx-auto mt-5 max-w-xl text-[15px] font-medium leading-relaxed text-white/90 sm:text-lg">
                {L(
                  "Tariflar, shablonlar, statistika va boshqa barcha savollarga javoblar. Kerakli javobni topa olmasangiz, bizga yozing.",
                  "Ответы по тарифам, шаблонам, аналитике и настройкам. Если не нашли нужное — напишите нам.",
                  "Answers about plans, templates, analytics, and everything in between. If you cannot find what you need, our team is one message away."
                )}
              </p>
            </div>

            <div className="mx-auto mt-12 grid max-w-5xl grid-cols-1 gap-5 md:grid-cols-3">
              {quickLinks.map((link) => {
                const Icon = link.icon;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="group relative flex flex-col rounded-[2rem] bg-white p-7 text-[#1e2330] shadow-[0_20px_50px_-20px_rgba(0,0,0,0.3)] transition-transform duration-300 hover:-translate-y-1"
                  >
                    <div className="flex items-start justify-between">
                      <span
                        className={`flex h-12 w-12 items-center justify-center rounded-2xl shadow-xs transition-transform duration-300 group-hover:scale-105 ${link.iconBg}`}
                      >
                        <Icon className="h-5 w-5" strokeWidth={2.3} />
                      </span>
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#eff0ec] text-[#1e2330] transition-colors group-hover:bg-[#1e2330] group-hover:text-white">
                        <ArrowUpRight className="h-4 w-4" />
                      </span>
                    </div>
                    <h2 className="mt-5 font-heading text-lg font-black text-[#1e2330]">
                      {link.title}
                    </h2>
                    <p className="mt-1.5 text-sm font-medium leading-relaxed text-[#535862]">
                      {link.description}
                    </p>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        <TestimonialsAndFAQ />

        <section className="bg-[#502274] pb-14 pt-20 text-center text-[#e9c0e9] sm:pb-16 sm:pt-28">
          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <h2 className="font-heading text-4xl font-black leading-[1.01] tracking-[-0.045em] text-[#e9c0e9] sm:text-6xl">
              {L("Boshlashga tayyormisiz?", "Готовы начать?", "Ready when you are.")}
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-[15px] font-medium text-white/85 sm:text-lg">
              {L(
                "Havolangizni band qiling, shablon tanlang va o'z uslubingizdagi profilni nashr eting.",
                "Займите ссылку, выберите шаблон и опубликуйте профиль в своём уникальном стиле.",
                "Claim your link, pick a template, and publish a profile that feels unmistakably yours."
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
                  {L("Qo'llab-quvvatlash", "Связаться с поддержкой", "Contact support")}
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
