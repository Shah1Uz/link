"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Sparkles, UserPlus, Sliders, Share2, Check } from "lucide-react";
import { useI18n } from "@/components/i18n-provider";

export function HowItWorks() {
  const { L } = useI18n();

  const steps = [
    {
      step: "01",
      title: L("Noyob havolangizni band qiling", "Займите уникальную ссылку", "Claim your unique link"),
      description: L(
        "30 soniyada ro'yxatdan o'ting va boshqalar olishidan oldin shaxsiy biospace.site/username manzilingizni egallang.",
        "Зарегистрируйтесь за 30 секунд и закрепите за собой biospace.site/username, пока оно свободно.",
        "Sign up in 30 seconds and secure your personal biospace.site/username before someone else does."
      ),
      icon: UserPlus,
      badgeBg: "bg-[#254f1a] text-[#d2e823]",
    },
    {
      step: "02",
      title: L("Havolalar qo'shing va bezang", "Добавьте ссылки и дизайн", "Add your links & customize"),
      description: L(
        "YouTube, Instagram, Telegram, do'kon yoki loyihalaringizni ulang. 20+ tayyor dizayn shablonlaridan tanlang.",
        "Подключите YouTube, Instagram, Telegram, соцсети или магазин. Выберите из 20+ дизайнерских шаблонов.",
        "Connect YouTube, Instagram, GitHub, newsletters, or shop URLs. Choose from 20+ designer templates."
      ),
      icon: Sliders,
      badgeBg: "bg-[#502274] text-[#e9c0e9]",
    },
    {
      step: "03",
      title: L("Hamma yerda ulashing va tahlil qiling", "Делитесь и анализируйте", "Share everywhere & analyze"),
      description: L(
        "Havolangizni bio, email yoki QR-kodga joylashtiring. Bosishlar va o'sishni real vaqtda kuzating.",
        "Разместите ссылку в профиле, подписи или на QR-коде и наблюдайте за ростом кликов в реальном времени.",
        "Place your link in social bios, email signatures, or print your QR code. Watch clicks grow in real-time."
      ),
      icon: Share2,
      badgeBg: "bg-[#2665d6] text-white",
    },
  ];

  const assurances = [
    L("Karta talab qilinmaydi", "Карта не требуется", "No credit card required"),
    L("Doimiy bepul tarif", "Бесплатный тариф навсегда", "Free forever plan"),
    L("2 daqiqada tayyor", "Настройка за 2 минуты", "Setup in under 2 minutes"),
  ];

  return (
    <section className="relative overflow-hidden bg-[#e9c0e9] py-20 text-[#1e2330] sm:py-28">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
        <div className="mx-auto mb-14 max-w-2xl text-center sm:mb-16">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#502274]/10 px-3.5 py-1.5 text-[11px] font-black uppercase tracking-[0.14em] text-[#502274]">
            <Sparkles className="h-3.5 w-3.5" />
            {L("Oddiy 3 qadam", "Простая настройка за 3 шага", "Simple 3-Step Setup")}
          </span>
          <h2 className="mt-4 font-heading text-3xl font-black leading-[1.03] tracking-[-0.04em] text-[#502274] sm:text-5xl">
            {L("BioSpace qanday ishlaydi", "Как работает BioSpace", "How BioSpace works")}
          </h2>
          <p className="mx-auto mt-3 max-w-md text-[15px] font-medium leading-relaxed text-[#3d1b59] sm:text-lg">
            {L(
              "Ro'yxatdan o'tishdan tayyor sahifagacha 2 daqiqadan kam vaqt.",
              "От регистрации до готовой публичной страницы меньше чем за 2 минуты.",
              "From registration to public profile in under 2 minutes."
            )}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {steps.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="group relative flex flex-col justify-between overflow-hidden rounded-[2rem] bg-white p-7 text-[#1e2330] shadow-[0_20px_50px_-20px_rgba(80,34,116,0.28)] transition-transform duration-300 hover:-translate-y-1 sm:p-8"
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span
                      className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl shadow-xs transition-transform duration-300 group-hover:scale-105 ${item.badgeBg}`}
                    >
                      <Icon className="h-5 w-5" strokeWidth={2.3} />
                    </span>
                    <span className="rounded-full bg-[#eff0ec] px-3 py-1 font-heading text-xs font-black tracking-[0.12em] text-[#502274]">
                      {L("QADAM", "ШАГ", "STEP")} {item.step}
                    </span>
                  </div>

                  <h3 className="mt-6 font-heading text-xl font-black tracking-[-0.025em] text-[#1e2330]">
                    {item.title}
                  </h3>
                  <p className="mt-2.5 text-sm font-medium leading-relaxed text-[#535862]">
                    {item.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-12 flex flex-col items-center gap-5">
          <Link href="/sign-up">
            <span className="group inline-flex h-14 items-center gap-2 rounded-full bg-[#502274] px-8 text-[15px] font-black text-white shadow-md transition-all hover:bg-[#3f195d] active:scale-[0.98]">
              <span>
                {L(
                  "Bepul Bio havolangizni yarating",
                  "Создать бесплатную Bio-ссылку",
                  "Create Your Free Bio Link"
                )}
              </span>
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
            </span>
          </Link>
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
            {assurances.map((item) => (
              <span
                key={item}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#3d1b59]"
              >
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#502274] text-white">
                  <Check className="h-2.5 w-2.5" strokeWidth={3.2} />
                </span>
                {item}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
