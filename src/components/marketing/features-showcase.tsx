"use client";

import React from "react";
import Link from "next/link";
import {
  Sparkles,
  Palette,
  BarChart3,
  QrCode,
  FolderTree,
  Calendar,
  Lock,
  Globe2,
  Zap,
  ArrowRight,
  ArrowUpRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useI18n } from "@/components/i18n-provider";

const featuredIndexes = [0, 5];

export function FeaturesShowcase() {
  const { L } = useI18n();

  const features = [
    {
      icon: Palette,
      title: L(
        "Kuchli tashqi ko'rinish muharriri",
        "Продвинутый редактор дизайна",
        "Advanced Appearance Editor"
      ),
      description: L(
        "Classic, Hero, Cutout, Banner va Shape maketlarini yarating. Fon, gradient, tugma va shriftlarni o'zingizga moslang.",
        "Создавайте макеты Classic, Hero, Cutout, Banner и Shape. Настраивайте фоны, градиенты, кнопки и типографику.",
        "Craft bespoke layouts (Classic, Hero, Cutout, Banner, Shape). Customize backgrounds, gradients, buttons, and high-fashion typography."
      ),
      iconBg: "bg-[#254f1a] text-[#d2e823]",
    },
    {
      icon: FolderTree,
      title: L(
        "Havola to'plamlari va guruhlar",
        "Коллекции и группы ссылок",
        "Link Collections & Groups"
      ),
      description: L(
        "O'nlab havolalarni 'Musiqa', 'Do'kon', 'Ijtimoiy tarmoqlar' yoki 'Portfolio' kabi tartibli bo'limlarga ajrating.",
        "Группируйте ссылки в аккуратные разделы: «Релизы», «Мерч», «Соцсети» или «Портфолио».",
        "Organize dozens of URLs into clean collapsible collections like 'Music Releases', 'Merch', 'Socials', or 'Portfolio'."
      ),
      iconBg: "bg-[#502274] text-[#e9c0e9]",
    },
    {
      icon: BarChart3,
      title: L(
        "Real-vaqt chuqur tahlili",
        "Глубокая аналитика в реальном времени",
        "Deep Real-Time Analytics"
      ),
      description: L(
        "Ko'rishlar, CTR, trafik manbalari, qurilmalar va davlatlar kesimidagi batafsil statistikani kuzating.",
        "Отслеживайте просмотры, CTR, источники трафика, устройства и географию посетителей.",
        "Gain privacy-friendly insights on total views, link click-through rates, top traffic referrers, device breakdown, and geo distribution."
      ),
      iconBg: "bg-[#2665d6] text-white",
    },
    {
      icon: QrCode,
      title: L(
        "Maxsus QR-kod studiyasi",
        "Студия QR-кодов",
        "Customizable QR Code Studio"
      ),
      description: L(
        "Yuqori sifatli PNG va SVG vektor QR-kodlar yarating. Vizitka va flayerlaringiz rangiga moslashtiring.",
        "Генерируйте PNG и векторные SVG QR-коды в цветах вашего бренда для визиток и афиш.",
        "Generate high-resolution PNG and SVG vector QR codes. Style foregrounds and backgrounds to match your physical cards and flyers."
      ),
      iconBg: "bg-[#780016] text-[#e9c0e9]",
    },
    {
      icon: Calendar,
      title: L(
        "Rejalashtirilgan nashr va muddat",
        "Отложенная публикация и таймер",
        "Scheduled Publishing & Expiration"
      ),
      description: L(
        "Aksiyalar, chegirmalar yoki cheklangan takliflar uchun havolalarning avtomatik ochilish va yopilish vaqtini belgilang.",
        "Задавайте автоматическое время запуска и скрытия ссылок для акций, дропов и рекламных кампаний.",
        "Time-release limited drop links, flash sale announcements, or sponsor campaigns with automatic start and expiration dates."
      ),
      iconBg: "bg-[#d2e823] text-[#1e2330]",
    },
    {
      icon: Globe2,
      title: L(
        "Platformalarni avtomatik aniqlash",
        "Автоопределение платформ",
        "Platform Auto-Detection"
      ),
      description: L(
        "Istalgan havolani joylashtiring — BioSpace Instagram, TikTok, YouTube, Telegram, Spotify, GitHub va 20+ tarmoqni darhol taniydi.",
        "Вставьте любую ссылку — BioSpace мгновенно распознает Instagram, TikTok, YouTube, Telegram, Spotify, GitHub и ещё 20+ сервисов.",
        "Paste any URL and BioSpace instantly detects Instagram, TikTok, YouTube, Telegram, Spotify, GitHub, and 20+ other networks."
      ),
      iconBg: "bg-[#254f1a] text-[#d2e823]",
    },
    {
      icon: Lock,
      title: L(
        "Bank darajasidagi xavfsizlik",
        "Защита банковского уровня",
        "Bank-Grade Security"
      ),
      description: L(
        "Havolalarni xavfsiz tekshirish, server autentifikatsiyasi, rollar nazorati va to'liq audit jurnali bilan himoyalangan.",
        "Проверка ссылок, серверная авторизация, контроль ролей и надёжный журнал аудита.",
        "Built with strict URL scheme sanitization, server-side authentication, role-based controls, and immutable admin audit logging."
      ),
      iconBg: "bg-[#e9c0e9] text-[#502274]",
    },
    {
      icon: Zap,
      title: L(
        "Soniyadan tez yuklanish",
        "Молниеносная скорость загрузки",
        "Sub-Second Global Speeds"
      ),
      description: L(
        "Next.js Server Components va keshlash orqali istalgan mobil tarmoqda bir zumda ochiladi.",
        "Построено на Next.js Server Components и edge-кэшировании для мгновенной загрузки с любого телефона.",
        "Engineered with Next.js Server Components and edge caching for lightning-fast profile loading on any mobile network."
      ),
      iconBg: "bg-[#1e2330] text-[#d2e823]",
    },
  ];

  return (
    <section className="relative overflow-hidden bg-[#f3f3f1] py-20 text-[#1e2330] dark:bg-[#0d1018] dark:text-zinc-100 sm:py-28">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
        <div className="mx-auto mb-14 max-w-2xl text-center sm:mb-16">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#254f1a]/10 px-3.5 py-1.5 text-[11px] font-black uppercase tracking-[0.14em] text-[#254f1a] dark:bg-[#d2e823]/15 dark:text-[#d2e823]">
            <Sparkles className="h-3.5 w-3.5" />
            {L(
              "Zamonaviy ijodkorlar uchun",
              "Создано для современных авторов",
              "Built for Modern Creators"
            )}
          </span>
          <h2 className="mt-4 font-heading text-3xl font-black leading-[1.03] tracking-[-0.04em] text-[#1e2330] dark:text-white sm:text-5xl">
            {L(
              "Auditoriyangizni o'stirish uchun hamma narsa",
              "Всё необходимое для роста аудитории",
              "Everything you need to grow your audience"
            )}
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-[15px] font-medium leading-relaxed text-[#535862] dark:text-zinc-400 sm:text-lg">
            {L(
              "BioSpace minimalist havolalar soddaligini zamonaviy dizayn, chuqur tahlil va yuqori tezlik bilan birlashtiradi.",
              "BioSpace объединяет простоту страницы со ссылками с глубокой кастомизацией, аналитикой и высокой скоростью.",
              "BioSpace combines the simplicity of a minimalist links page with the deep customization, analytics, and speed expected by modern creators and agencies."
            )}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
          {features.map((item, index) => {
            const Icon = item.icon;
            const featured = featuredIndexes.includes(index);
            return (
              <article
                key={item.title}
                className={cn(
                  "group relative flex flex-col justify-between rounded-[2rem] border border-black/[0.06] bg-white p-7 text-[#1e2330] shadow-soft transition-transform duration-300 hover:-translate-y-1 dark:border-white/[0.08] dark:bg-zinc-900 dark:text-white",
                  featured && "md:col-span-2"
                )}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <span
                      className={cn(
                        "inline-flex h-12 w-12 items-center justify-center rounded-2xl shadow-xs transition-transform duration-300 group-hover:-rotate-3 group-hover:scale-105",
                        item.iconBg
                      )}
                    >
                      <Icon className="h-6 w-6" strokeWidth={2.2} />
                    </span>
                    <span className="font-heading text-xs font-black tracking-[0.14em] text-[#1e2330]/30 dark:text-white/25">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                  </div>

                  <h3 className="mt-5 font-heading text-xl font-black tracking-[-0.025em] text-[#1e2330] dark:text-white">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm font-medium leading-relaxed text-[#535862] dark:text-zinc-400">
                    {item.description}
                  </p>
                </div>

                <div className="mt-6 flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#254f1a] opacity-0 transition-opacity duration-300 group-hover:opacity-100 dark:text-[#d2e823]">
                  <span>
                    {L("BioSpace ichida mavjud", "Включено в BioSpace", "Included in BioSpace")}
                  </span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </div>
              </article>
            );
          })}

          <article className="relative flex flex-col justify-between overflow-hidden rounded-[2rem] bg-[#254f1a] p-7 text-white shadow-[0_24px_60px_-20px_rgba(37,79,26,0.45)] sm:p-8 md:col-span-2">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#d2e823]/15 px-3 py-1 text-[10px] font-black uppercase tracking-[0.14em] text-[#d2e823]">
                <Sparkles className="h-3 w-3" />
                {L("Barchasi bir joyda", "Всё уже готово", "All of this, out of the box")}
              </span>
              <h3 className="mt-4 font-heading text-2xl font-black leading-[1.08] tracking-[-0.03em] text-[#d2e823] sm:text-3xl">
                {L(
                  "Internetdagi o'z sahifangizni yaratishga tayyormisiz?",
                  "Готовы создать свой уголок в интернете?",
                  "Ready to build your corner of the internet?"
                )}
              </h3>
              <p className="mt-2.5 max-w-md text-sm font-medium leading-relaxed text-white/85">
                {L(
                  "Bir necha daqiqada professional sahifangizni ishga tushiring — dizaynersiz va kodsiz.",
                  "Запустите профессиональный профиль за минуты — без дизайнеров, без кода и компромиссов.",
                  "Launch a profile that looks custom-built in minutes — no designers, no code, no compromises."
                )}
              </p>
            </div>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link href="/sign-up">
                <span className="group inline-flex h-12 items-center gap-2 rounded-full bg-[#d2e823] px-6 text-sm font-black text-[#1e2330] transition-transform hover:brightness-95 active:scale-[0.98]">
                  <span>{L("Bepul boshlash", "Начать бесплатно", "Start for free")}</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
              <Link href="/templates">
                <span className="inline-flex h-12 items-center rounded-full border-2 border-white/25 px-6 text-sm font-extrabold text-white transition-colors hover:bg-white/10">
                  {L("Shablonlarni ko'rish", "Смотреть шаблоны", "Explore templates")}
                </span>
              </Link>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
