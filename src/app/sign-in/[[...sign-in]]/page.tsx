"use client";

import React from "react";
import Link from "next/link";
import { SignIn } from "@clerk/nextjs";
import { SignInHelper } from "@/components/auth/sign-in-helper";
import { LanguageToggle } from "@/components/language-toggle";
import { useI18n } from "@/components/i18n-provider";
import {
  Sparkles,
  ShieldAlert,
  BarChart3,
  Globe2,
  Palette,
  ArrowLeft,
  ArrowRight,
  Lock,
} from "lucide-react";

export default function SignInPage() {
  const { L, t } = useI18n();

  const valueBullets = [
    {
      icon: Palette,
      title: L("Chiroyli bio sahifalar", "Красивые bio-страницы", "Beautiful bio pages"),
      copy: L(
        "Sizning uslubingizni aks ettiruvchi yorqin temalar, ranglar va maketlar.",
        "Яркие темы, цвета и макеты, отражающие ваш уникальный стиль.",
        "Bold themes, custom colors and layouts that feel unmistakably yours."
      ),
    },
    {
      icon: BarChart3,
      title: L("Real-vaqt statistikasi", "Аналитика в реальном времени", "Real-time analytics"),
      copy: L(
        "Ko'rishlar, bosishlar va auditoriya o'sishini jonli kuzatib boring.",
        "Отслеживайте просмотры, клики и рост аудитории мгновенно.",
        "Track views, clicks and audience growth the moment it happens."
      ),
    },
    {
      icon: Globe2,
      title: L("Shaxsiy domenlar", "Собственные домены", "Custom domains"),
      copy: L(
        "O'z domeningizni avtomatik SSL va DNS tekshiruvi bilan ulang.",
        "Подключайте свой домен с автоматическим SSL и проверкой DNS.",
        "Connect your own domain with automatic SSL and DNS verification."
      ),
    },
  ];

  const stats = [
    { value: "20+", label: L("Ijtimoiy platformalar", "Соцсети и платформы", "Social platforms") },
    { value: "10", label: L("Tema toifalari", "Категории тем", "Theme categories") },
    { value: "3", label: L("Tillar", "Языка", "Languages") },
  ];

  return (
    <main className="relative isolate min-h-[100dvh] bg-[#f3f3f1] text-[#1e2330] dark:bg-[#0d1018] dark:text-white">
      <div className="grid min-h-[100dvh] grid-cols-1 lg:grid-cols-[1.05fr_0.95fr]">
        {/* Left Brand Panel (#254f1a Forest Green + #d2e823 Chartreuse) */}
        <section className="relative hidden flex-col justify-between overflow-hidden bg-[#254f1a] px-10 py-8 text-white lg:flex xl:px-14 xl:py-12">
          <div className="flex items-center justify-between">
            <Link href="/" className="group inline-flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#d2e823] text-[#1e2330] shadow-xs transition-transform duration-300 group-hover:scale-105 group-hover:-rotate-6">
                <Sparkles className="h-5 w-5" strokeWidth={2.4} />
              </span>
              <span className="font-heading text-xl font-black tracking-[-0.035em] text-white">
                BioSpace
              </span>
            </Link>

            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#d2e823]/15 px-3.5 py-1.5 text-[11px] font-black uppercase tracking-[0.14em] text-[#d2e823]">
              <Lock className="h-3 w-3" />
              {L("Xavfsiz kirish", "Безопасный вход", "Secure access")}
            </span>
          </div>

          <div className="flex max-w-lg flex-1 flex-col justify-center py-8">
            <p className="text-[11px] font-black uppercase tracking-[0.2em] text-[#e9c0e9]">
              {L("Xush kelibsiz", "С возвращением", "Welcome back")}
            </p>
            <h1 className="mt-4 font-heading text-4xl font-black leading-[1.01] tracking-[-0.045em] text-[#d2e823] xl:text-[3.25rem]">
              {L("Butun olamingiz,", "Весь ваш мир,", "Your entire world,")}
              <br />
              <span className="text-white">
                {L("bitta havolada.", "в одной ссылке.", "in one link.")}
              </span>
            </h1>
            <p className="mt-4 max-w-md text-[15px] font-medium leading-relaxed text-white/85">
              {L(
                "Bio havolangizni boshqarish, auditoriya faolligini kuzatish va barcha ijodingizni bitta chiroyli profilda saqlash uchun tizimga kiring.",
                "Войдите, чтобы управлять своей bio-ссылкой, отслеживать аудиторию и объединить все проекты в одном красивом профиле.",
                "Sign in to manage your public bio link, track audience activity, and keep every creation connected in one beautiful profile."
              )}
            </p>

            <ul className="mt-8 space-y-4">
              {valueBullets.map((bullet) => {
                const Icon = bullet.icon;
                return (
                  <li key={bullet.title} className="flex items-start gap-3.5">
                    <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#d2e823] text-[#1e2330]">
                      <Icon className="h-4 w-4" strokeWidth={2.4} />
                    </span>
                    <div>
                      <p className="text-sm font-extrabold text-white">{bullet.title}</p>
                      <p className="mt-0.5 text-[13px] font-medium leading-relaxed text-white/75">
                        {bullet.copy}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-x-8 gap-y-4 border-t border-white/15 pt-5">
              {stats.map((stat) => (
                <div key={stat.label}>
                  <p className="font-heading text-2xl font-black tracking-[-0.03em] text-[#d2e823]">
                    {stat.value}
                  </p>
                  <p className="mt-0.5 text-[10.5px] font-bold uppercase tracking-[0.14em] text-white/70">
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>
            <p className="mt-6 text-[11px] font-medium text-white/60">
              &copy; {new Date().getFullYear()} BioSpace · {t.footer.developerCredit}
            </p>
          </div>
        </section>

        {/* Right Auth Panel (#f3f3f1 Neutral Editorial) */}
        <section className="relative flex flex-col items-center justify-center px-4 py-10 sm:px-8 lg:px-10 lg:py-14">
          <div className="absolute right-4 top-4 sm:right-6 sm:top-6">
            <LanguageToggle />
          </div>

          <Link href="/" className="mb-8 inline-flex items-center gap-2.5 lg:hidden">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#254f1a] text-[#d2e823] dark:bg-[#d2e823] dark:text-[#1e2330]">
              <Sparkles className="h-5 w-5" strokeWidth={2.4} />
            </span>
            <span className="font-heading text-xl font-black tracking-[-0.035em] text-[#1e2330] dark:text-white">
              BioSpace
            </span>
          </Link>

          <div className="w-full max-w-md">
            <div className="mb-5 flex items-center justify-between gap-3 px-1">
              <div>
                <h2 className="font-heading text-xl font-black tracking-[-0.025em] text-[#1e2330] dark:text-white">
                  {L("BioSpace hisobiga kirish", "Вход в BioSpace", "Sign in to BioSpace")}
                </h2>
                <p className="mt-0.5 text-xs font-medium text-[#535862] dark:text-zinc-400">
                  {L(
                    "Shaxsiy studiyangizga davom eting",
                    "Перейдите в вашу студию автора",
                    "Continue to your creator workspace"
                  )}
                </p>
              </div>
              <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#254f1a] text-[#d2e823]">
                <ShieldAlert className="h-4 w-4" />
              </span>
            </div>

            <SignInHelper />

            <div className="flex justify-center rounded-[2rem] border border-black/[0.06] bg-white p-2 shadow-soft dark:border-white/[0.08] dark:bg-zinc-900">
              <SignIn
                appearance={{
                  variables: {
                    colorPrimary: "#254f1a",
                    borderRadius: "1rem",
                  },
                }}
                routing="path"
                path="/sign-in"
                signUpUrl="/sign-up"
                fallbackRedirectUrl="/dashboard"
              />
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[11px] font-semibold text-[#535862] dark:text-zinc-400">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 font-bold text-[#1e2330] transition-colors hover:text-[#254f1a] dark:text-white dark:hover:text-[#d2e823]"
              >
                <ArrowLeft className="h-3 w-3" />
                {L("Bosh sahifaga", "На главную", "Back to home")}
              </Link>
              <span aria-hidden="true">·</span>
              <Link href="/privacy" className="transition-colors hover:text-[#1e2330] dark:hover:text-white">
                {t.footer.links.privacy}
              </Link>
              <Link href="/terms" className="transition-colors hover:text-[#1e2330] dark:hover:text-white">
                {t.footer.links.terms}
              </Link>
            </div>

            <Link
              href="/sign-up"
              className="mt-4 flex items-center justify-center gap-1.5 text-xs font-extrabold text-[#254f1a] transition-colors hover:underline dark:text-[#d2e823]"
            >
              <span>
                {L(
                  "BioSpace da yangimisiz? Hisob yaratish",
                  "Впервые в BioSpace? Создать аккаунт",
                  "New to BioSpace? Create an account"
                )}
              </span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
