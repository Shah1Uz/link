"use client";

import React from "react";
import Link from "next/link";
import { MarketingNavbar } from "@/components/layout/marketing-navbar";
import { MarketingFooter } from "@/components/layout/marketing-footer";
import { useI18n } from "@/components/i18n-provider";
import {
  Sparkles,
  Users,
  Award,
  Shield,
  ArrowRight,
  Zap,
  Heart,
  Gauge,
} from "lucide-react";

export default function AboutPage() {
  const { L } = useI18n();

  const stats = [
    {
      icon: Users,
      value: "250k+",
      label: L("Faol ijodkorlar", "Активных авторов", "Active Creators Worldwide"),
      badgeBg: "bg-[#254f1a] text-[#d2e823]",
    },
    {
      icon: Award,
      value: "99.99%",
      label: L("Barqaror ishlash", "Стабильность работы", "Global Profile Uptime"),
      badgeBg: "bg-[#502274] text-[#e9c0e9]",
    },
    {
      icon: Shield,
      value: "100M+",
      label: L("Oylik sahifa ko'rishlar", "Просмотров в месяц", "Monthly Page Hits Tracked"),
      badgeBg: "bg-[#2665d6] text-white",
    },
  ];

  const values = [
    {
      icon: Zap,
      title: L("Tezlik — asosiy ustunlik", "Скорость — это функция", "Speed is a feature"),
      description: L(
        "Server komponentlari va tezkor keshlash orqali har bir profil istalgan tarmoqda 1 soniyadan tez ochiladi.",
        "Серверные компоненты и кэширование позволяют каждой странице загружаться меньше чем за секунду.",
        "Server components, edge caching, and zero-bloat pages keep every profile under a second — on any network."
      ),
      badgeBg: "bg-[#254f1a] text-[#d2e823]",
    },
    {
      icon: Shield,
      title: L("Maxfiylik birinchi o'rinda", "Приватность по умолчанию", "Privacy by default"),
      description: L(
        "Faqat umumlashtirilgan statistika. Cookie devorlari va foydalanuvchi ma'lumotlarini sotish yo'q.",
        "Только агрегированная аналитика. Никакой перепродажи данных и навязчивых трекеров.",
        "Aggregate analytics only. No cookie walls, no data resale, no tracking pixels sold to the highest bidder."
      ),
      badgeBg: "bg-[#502274] text-[#e9c0e9]",
    },
    {
      icon: Heart,
      title: L("Taassurot qoldiruvchi dizayn", "Дизайн, который работает", "Design that converts"),
      description: L(
        "Shriftlar, animatsiyalar va mobil qulaylik — chunki bio havolangiz bu siz haqingizdagi birinchi taassurot.",
        "Типографика, плавные анимации и удобство на мобильных — ведь bio-ссылка создаёт первое впечатление.",
        "Typography, motion, and spacing tuned for mobile attention spans — because a bio link is a first impression."
      ),
      badgeBg: "bg-[#780016] text-[#e9c0e9]",
    },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-[#780016]">
      <MarketingNavbar floating />
      <main className="flex-1">
        <section className="relative isolate overflow-hidden bg-[#780016] pb-20 pt-28 text-white sm:pb-24 sm:pt-32 lg:pt-36">
          <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
            <div className="mx-auto max-w-3xl text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e9c0e9]/15 px-4 py-1.5 text-[11px] font-black uppercase tracking-[0.14em] text-[#e9c0e9]">
                <Sparkles className="h-3.5 w-3.5" />
                {L("Bizning missiyamiz", "Наша миссия", "Our Mission")}
              </span>
              <h1 className="mt-5 font-heading text-[2.5rem] font-black leading-[0.98] tracking-[-0.045em] text-[#e9c0e9] sm:text-6xl lg:text-[4.25rem]">
                {L("Ijodkorlarga o'z ", "Помогаем авторам ", "Empowering creators to ")}
                <span className="text-white">
                  {L("auditoriyasini boshqarishda kuch beramiz.", "управлять своей аудиторией.", "own their audience.")}
                </span>
              </h1>
              <p className="mx-auto mt-5 max-w-2xl text-[15px] font-medium leading-relaxed text-white/90 sm:text-lg">
                {L(
                  "BioSpace eskirgan va cheklangan link-in-bio saytlariga zamonaviy muqobil sifatida yaratilgan: tezkor, chiroyli va to'liq moslashuvchan.",
                  "BioSpace создан как современная альтернатива устаревшим Link-in-Bio сервисам: быстрый, стильный и бескомпромиссный.",
                  "BioSpace was born out of frustration with clunky, rigid Link-in-Bio tools. We set out to build a platform that feels like high-end bespoke software: fast, gorgeous, and uncompromising on performance."
                )}
              </p>
              <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Link href="/sign-up" className="w-full sm:w-auto">
                  <span className="group inline-flex h-14 w-full items-center justify-center gap-2 rounded-full bg-[#d2e823] px-8 text-[15px] font-black text-[#1e2330] shadow-lg transition-all hover:brightness-95 active:scale-[0.98] sm:w-auto">
                    <span>{L("Bepul yaratishni boshlash", "Начать бесплатно", "Start building for free")}</span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </Link>
                <Link href="/features" className="w-full sm:w-auto">
                  <span className="inline-flex h-14 w-full items-center justify-center rounded-full border-2 border-[#e9c0e9]/40 px-8 text-[15px] font-extrabold text-[#e9c0e9] transition-colors hover:bg-white/10 sm:w-auto">
                    {L("Imkoniyatlarni ko'rish", "Смотреть возможности", "Explore the product")}
                  </span>
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section className="bg-[#e9c0e9] py-20 text-[#1e2330] sm:py-24">
          <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {stats.map((stat) => {
                const Icon = stat.icon;
                return (
                  <div
                    key={stat.label}
                    className="rounded-[2rem] bg-white p-8 text-center shadow-[0_20px_50px_-20px_rgba(80,34,116,0.28)] transition-transform duration-300 hover:-translate-y-1"
                  >
                    <span
                      className={`mx-auto mb-5 inline-flex h-13 w-13 items-center justify-center rounded-2xl shadow-xs ${stat.badgeBg}`}
                    >
                      <Icon className="h-6 w-6" strokeWidth={2.2} />
                    </span>
                    <div className="font-heading text-4xl font-black tracking-[-0.04em] text-[#502274] sm:text-5xl">
                      {stat.value}
                    </div>
                    <div className="mt-2 text-xs font-extrabold uppercase tracking-[0.14em] text-[#535862]">
                      {stat.label}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section className="bg-[#f3f3f1] py-20 text-[#1e2330] dark:bg-[#0d1018] dark:text-zinc-100 sm:py-28">
          <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
            <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-2 lg:gap-16">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#254f1a]/10 px-3.5 py-1.5 text-[11px] font-black uppercase tracking-[0.14em] text-[#254f1a] dark:bg-[#d2e823]/15 dark:text-[#d2e823]">
                  <Gauge className="h-3.5 w-3.5" />
                  {L("Tariximiz", "История", "The Story")}
                </span>
                <h2 className="mt-4 font-heading text-3xl font-black leading-[1.03] tracking-[-0.04em] text-[#1e2330] dark:text-white sm:text-5xl">
                  {L("Nega aynan BioSpace?", "Почему именно BioSpace?", "Why BioSpace?")}
                </h2>
                <div className="mt-6 space-y-5 text-[15px] font-medium leading-relaxed text-[#535862] dark:text-zinc-400 sm:text-base">
                  <p>
                    {L(
                      "Zamonaviy ijtimoiy tarmoqlarda bio havolangiz bu sizning raqamli vitrinangizdir. Musiqachi, dasturchi, bloger yoki biznes egasi bo'lishingizdan qat'i nazar, sahifangiz darhol ochilishi va brendingizni mukammal aks ettirishi kerak.",
                      "В современных соцсетях ссылка в профиле — это ваша цифровая витрина. Будь вы музыкант, разработчик, блогер или бренд, ваша страница должна открываться мгновенно и выделять вас.",
                      "In modern social media, your link in bio is your digital storefront. Whether you are a musician dropping a new album, a software engineer showcasing GitHub repos, or an influencer launching a lifestyle brand, your profile needs to load instantly and represent your unique identity."
                    )}
                  </p>
                  <p>
                    {L(
                      "Biz tipografika, mobil qulaylik va ma'lumotlar maxfiyligini birinchi o'ringa qo'yamiz — foydalanuvchi ma'lumotlarini sotmasdan to'liq tahlil va rejalashtirish beramiz.",
                      "Мы ставим в приоритет дизайн, удобство на телефонах и приватность — предоставляя глубокую аналитику и планирование без продажи данных.",
                      "We prioritize typography, mobile ergonomics, and data privacy. Unlike legacy providers, we provide full URL validation, fine-grained link scheduling, and deep analytics without selling visitor data."
                    )}
                  </p>
                </div>
                <div className="mt-8 flex flex-wrap items-center gap-2.5">
                  {[
                    L("Dizayn yetakchiligi", "Фокус на дизайн", "Design-led"),
                    L("Maxfiylik kafolati", "Приватность", "Privacy-first"),
                    L("Ijodkorlar mulki", "Для авторов", "Creator-owned"),
                  ].map((item) => (
                    <span
                      key={item}
                      className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-extrabold text-[#1e2330] shadow-xs dark:bg-zinc-900 dark:text-white"
                    >
                      <span className="h-2 w-2 rounded-full bg-[#254f1a] dark:bg-[#d2e823]" />
                      {item}
                    </span>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                {values.map((value) => {
                  const Icon = value.icon;
                  return (
                    <div
                      key={value.title}
                      className="group flex gap-4 rounded-[2rem] border border-black/[0.06] bg-white p-6 shadow-soft transition-transform duration-300 hover:-translate-y-0.5 dark:border-white/[0.08] dark:bg-zinc-900 sm:p-7"
                    >
                      <span
                        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl shadow-xs transition-transform duration-300 group-hover:scale-105 ${value.badgeBg}`}
                      >
                        <Icon className="h-5 w-5" strokeWidth={2.3} />
                      </span>
                      <div>
                        <h3 className="font-heading text-lg font-black tracking-[-0.02em] text-[#1e2330] dark:text-white">
                          {value.title}
                        </h3>
                        <p className="mt-1.5 text-sm font-medium leading-relaxed text-[#535862] dark:text-zinc-400">
                          {value.description}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        <section className="bg-[#502274] pb-14 pt-20 text-center text-[#e9c0e9] sm:pb-16 sm:pt-28">
          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <h2 className="font-heading text-4xl font-black leading-[1.01] tracking-[-0.045em] text-[#e9c0e9] sm:text-6xl">
              {L("Barcha ijodingiz uchun yagona uy yarating.", "Создайте дом для всего, что вы делаете.", "Build a home for everything you create.")}
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-[15px] font-medium text-white/85 sm:text-lg">
              {L(
                "250,000+ ijodkorlar hamjamiyatiga qo'shiling va brendingizni yangi darajaga olib chiqing.",
                "Присоединяйтесь к 250 000+ авторов, которые превращают свою ссылку в часть личного бренда.",
                "Join a community of 250,000+ creators who treat their bio link like a piece of their brand."
              )}
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link href="/sign-up" className="w-full sm:w-auto">
                <span className="group inline-flex h-14 w-full items-center justify-center gap-2 rounded-full bg-[#d2e823] px-8 text-[15px] font-black text-[#1e2330] shadow-lg transition-all hover:brightness-95 active:scale-[0.98] sm:w-auto">
                  <span>{L("Havolangizni oling", "Получить ссылку", "Claim your link")}</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
              <Link href="/pricing" className="w-full sm:w-auto">
                <span className="inline-flex h-14 w-full items-center justify-center rounded-full border-2 border-[#e9c0e9]/40 px-7 text-[15px] font-extrabold text-[#e9c0e9] transition-colors hover:bg-white/10 sm:w-auto">
                  {L("Tariflarni ko'rish", "Смотреть тарифы", "View pricing")}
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
