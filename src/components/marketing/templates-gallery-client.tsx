"use client";

import React from "react";
import Link from "next/link";
import { MarketingNavbar } from "@/components/layout/marketing-navbar";
import { MarketingFooter } from "@/components/layout/marketing-footer";
import { useI18n } from "@/components/i18n-provider";
import {
  Sparkles,
  ArrowRight,
  Check,
  Users,
  Smartphone,
  SlidersHorizontal,
  Palette,
  Star,
} from "lucide-react";

export interface PublicTemplateCardItem {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  category: string;
  layout: string;
  stylesJson: string;
  isPro: boolean;
  isFeatured: boolean;
  useCount: number;
}

export function TemplatesGalleryClient({
  templates,
}: {
  templates: PublicTemplateCardItem[];
}) {
  const { L } = useI18n();

  const templatePerks = [
    {
      icon: Smartphone,
      title: L("Har bir ekranda mukammal", "Идеально на любом экране", "Pixel-perfect on every screen"),
      description: L(
        "Har bir maket avvalo mobil telefonlar uchun ishlab chiqilgan, so'ng keng ekranlarga moslashtirilgan.",
        "Каждый макет создан с приоритетом под смартфоны и аккуратно масштабируется на большие мониторы.",
        "Each layout is mobile-tuned first, then scaled gracefully up to ultra-wide desktops."
      ),
    },
    {
      icon: SlidersHorizontal,
      title: L("Ma'lumotlarni yo'qotmasdan almashtirish", "Смена без потери данных", "Switch without losing data"),
      description: L(
        "Havolalar, to'plamlar va biongiz temadan alohida saqlanadi — istalgan vaqtda almashtiring.",
        "Ваши ссылки, коллекции и био не зависят от темы — меняйте оформление свободно в любой момент.",
        "Your links, collections, and bio live separately from the theme — swap freely, anytime."
      ),
    },
    {
      icon: Palette,
      title: L("To'liq moslashtirish", "Полная кастомизация", "Fully themeable"),
      description: L(
        "Har bir shablonda ranglar, gradientlar, tugma shakllari va shriftlarni o'zingizga moslang.",
        "Меняйте цвета, градиенты, скругления и шрифты в любом шаблоне под ваш бренд.",
        "Every template exposes colors, gradients, radii, and typography so it becomes truly yours."
      ),
    },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-[#e9c0e9]">
      <MarketingNavbar floating />
      <main className="flex-1">
        <section className="relative isolate overflow-hidden bg-[#e9c0e9] pb-16 pt-28 text-[#1e2330] sm:pb-20 sm:pt-32 lg:pt-36">
          <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
            <div className="mx-auto max-w-3xl text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#502274]/10 px-4 py-1.5 text-[11px] font-black uppercase tracking-[0.14em] text-[#502274]">
                <Sparkles className="h-3.5 w-3.5" />
                {L("Dizayner shablonlari", "Дизайнерские шаблоны", "Designer Templates")}
              </span>
              <h1 className="mt-5 font-heading text-[2.5rem] font-black leading-[0.98] tracking-[-0.045em] text-[#502274] sm:text-6xl lg:text-[4.25rem]">
                {L("20+ tayyor zamonaviy shablonlar.", "20+ авторских шаблонов.", "20+ handcrafted themes.")}
              </h1>
              <p className="mx-auto mt-5 max-w-2xl text-[15px] font-medium leading-relaxed text-[#3d1b59] sm:text-lg">
                {L(
                  "Har bir shablon mobil qurilmalarga moslashtirilgan va to'liq tahrirlanadi. Havolalaringizni qaytadan kiritmasdan istalgan vaqtda almashtiring.",
                  "Каждый шаблон адаптирован под смартфоны и полностью настраивается. Переключайте дизайн в один клик без потери ссылок.",
                  "Every template is pixel-perfect, mobile-optimized, and fully customizable. Switch anytime without re-entering your links."
                )}
              </p>
              <div className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-2.5">
                {[
                  `${templates.length || "20+"} ${L("jonli shablonlar", "живых шаблонов", "live templates")}`,
                  L("5 xil maket tizimi", "5 систем макетов", "5 layout systems"),
                  L("Bepul sinab ko'rish", "Бесплатный просмотр", "Free to preview"),
                ].map((item) => (
                  <span
                    key={item}
                    className="inline-flex items-center gap-2 rounded-full bg-white/75 px-3.5 py-1.5 text-xs font-extrabold text-[#502274] shadow-xs"
                  >
                    <Check className="h-3.5 w-3.5 text-[#254f1a]" strokeWidth={3} />
                    {item}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="bg-[#f3f3f1] py-20 text-[#1e2330] dark:bg-[#0d1018] dark:text-zinc-100 sm:py-24">
          <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
            {templates.length === 0 ? (
              <div className="mx-auto max-w-lg rounded-[2rem] border border-black/[0.06] bg-white p-10 text-center shadow-soft dark:border-white/10 dark:bg-zinc-900">
                <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#254f1a] text-[#d2e823]">
                  <Sparkles className="h-6 w-6" />
                </span>
                <h2 className="font-heading text-xl font-black text-[#1e2330] dark:text-white">
                  {L("Shablonlar tez orada qo'shiladi", "Шаблоны скоро появятся", "Templates are on the way")}
                </h2>
                <p className="mt-2 text-sm font-medium text-[#535862] dark:text-zinc-400">
                  {L(
                    "Dizayn jamoamiz yangi to'plam ustida ishlamoqda. Hozircha standart maket bilan boshlang.",
                    "Наша команда готовит новую коллекцию. Начните со стандартного макета уже сейчас.",
                    "Our design team is polishing the next collection. Check back soon, or start with the default layout."
                  )}
                </p>
                <Link href="/sign-up" className="mt-6 inline-block">
                  <span className="inline-flex h-12 items-center rounded-full bg-[#254f1a] px-7 text-sm font-black text-[#d2e823]">
                    {L("Bepul boshlash", "Начать бесплатно", "Get started free")}
                  </span>
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {templates.map((tpl) => {
                  let styles: {
                    backgroundColor?: string;
                    textColor?: string;
                    buttonColor?: string;
                    buttonTextColor?: string;
                    buttonRadius?: string;
                    backgroundGradient?: string;
                  } = {
                    backgroundColor: "#0f172a",
                    textColor: "#fff",
                    buttonColor: "#22c55e",
                    buttonRadius: "12px",
                    backgroundGradient: "",
                  };
                  try {
                    styles = JSON.parse(tpl.stylesJson);
                  } catch {}

                  const bgStyle = styles.backgroundGradient
                    ? { background: styles.backgroundGradient }
                    : { backgroundColor: styles.backgroundColor || "#0f172a" };

                  return (
                    <article
                      key={tpl.id}
                      className="group relative flex flex-col overflow-hidden rounded-[2rem] border border-black/[0.06] bg-white p-3.5 text-[#1e2330] shadow-soft transition-transform duration-300 hover:-translate-y-1 dark:border-white/[0.08] dark:bg-zinc-900 dark:text-white"
                    >
                      <div
                        className="relative flex h-60 w-full select-none flex-col items-center justify-between overflow-hidden rounded-[1.5rem] p-4 text-center shadow-inner ring-1 ring-inset ring-black/10"
                        style={{ ...bgStyle, color: styles.textColor || "#fff" }}
                      >
                        <div className="relative flex w-full items-center justify-between text-[9px] font-bold uppercase tracking-[0.12em] opacity-80">
                          <span>{tpl.layout}</span>
                          <div className="flex items-center gap-1">
                            {tpl.isFeatured && (
                              <span className="flex items-center gap-0.5 rounded-full bg-[#d2e823] px-2 py-0.5 text-[8px] font-black text-[#1e2330]">
                                <Star className="h-2 w-2 fill-[#1e2330]" />
                                {L("TOP", "ТОП", "FEATURED")}
                              </span>
                            )}
                            {tpl.isPro && (
                              <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[8px] font-black text-[#1e2330]">
                                PRO
                              </span>
                            )}
                            {!tpl.isPro && !tpl.isFeatured && (
                              <span className="rounded-full bg-white/20 px-2 py-0.5 text-[8px] font-black backdrop-blur-sm">
                                {L("BEPUL", "FREE", "FREE")}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="relative flex flex-col items-center">
                          <div className="mb-1.5 flex h-12 w-12 items-center justify-center rounded-full border-2 border-white/30 bg-white/20 text-[10px] font-black">
                            BIO
                          </div>
                          <div className="text-xs font-extrabold">{tpl.name}</div>
                          <div className="text-[10px] opacity-75">@{tpl.slug}</div>
                        </div>

                        <div className="relative w-full space-y-1.5 px-2">
                          <div
                            className="w-full truncate py-1.5 text-[10px] font-bold shadow-sm"
                            style={{
                              backgroundColor: styles.buttonColor || "#fff",
                              color: styles.buttonTextColor || "#000",
                              borderRadius: styles.buttonRadius || "8px",
                            }}
                          >
                            {L("Asosiy loyihalar", "Главные проекты", "Featured Work & Updates")}
                          </div>
                          <div
                            className="w-full truncate py-1.5 text-[10px] font-bold opacity-90 shadow-sm"
                            style={{
                              backgroundColor: styles.buttonColor || "#fff",
                              color: styles.buttonTextColor || "#000",
                              borderRadius: styles.buttonRadius || "8px",
                            }}
                          >
                            {L("Meni kuzating", "Подписаться", "Follow My Journey")}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-1 flex-col px-1.5 pb-1.5 pt-4">
                        <div>
                          <div className="mb-1 flex items-center justify-between gap-2">
                            <h2 className="truncate font-heading text-base font-black text-[#1e2330] dark:text-white">
                              {tpl.name}
                            </h2>
                            <span className="shrink-0 rounded-full bg-[#eff0ec] px-2.5 py-0.5 text-[10px] font-extrabold text-[#535862] dark:bg-white/10 dark:text-zinc-300">
                              {tpl.category}
                            </span>
                          </div>
                          <p className="mb-3 line-clamp-2 text-xs font-medium leading-relaxed text-[#535862] dark:text-zinc-400">
                            {tpl.description}
                          </p>
                        </div>

                        <div className="mb-auto flex items-center gap-1.5 text-[11px] font-semibold text-[#535862] dark:text-zinc-400">
                          <Users className="h-3.5 w-3.5" />
                          <span>
                            {L(
                              `${tpl.useCount.toLocaleString()} ijodkor foydalanmoqda`,
                              `Используют ${tpl.useCount.toLocaleString()} авторов`,
                              `Used by ${tpl.useCount.toLocaleString()} creators`
                            )}
                          </span>
                        </div>

                        <Link href={`/sign-up?template=${tpl.slug}`} className="mt-4 block">
                          <span className="group/btn flex h-11 w-full items-center justify-center gap-1.5 rounded-full bg-[#1e2330] text-xs font-black text-white transition-all hover:bg-[#254f1a] hover:text-[#d2e823] dark:bg-[#d2e823] dark:text-[#1e2330] dark:hover:brightness-95">
                            <span>{L("Shablonni qo'llash", "Выбрать шаблон", "Use This Template")}</span>
                            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover/btn:translate-x-0.5" />
                          </span>
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        <section className="bg-[#254f1a] py-20 text-white sm:py-24">
          <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
            <div className="mx-auto mb-12 max-w-2xl text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#d2e823]/15 px-3.5 py-1.5 text-[11px] font-black uppercase tracking-[0.14em] text-[#d2e823]">
                <Sparkles className="h-3.5 w-3.5" />
                {L("Haqiqiy dizayn tizimi", "Настоящая дизайн-система", "Built on a real design system")}
              </span>
              <h2 className="mt-4 font-heading text-3xl font-black tracking-[-0.04em] text-[#d2e823] sm:text-5xl">
                {L("Shablon — bu faqat boshlanishi.", "Шаблон — это только начало.", "A template is just the starting point.")}
              </h2>
            </div>
            <div className="mx-auto grid max-w-5xl grid-cols-1 gap-6 md:grid-cols-3">
              {templatePerks.map((perk) => {
                const Icon = perk.icon;
                return (
                  <div
                    key={perk.title}
                    className="rounded-[2rem] border border-white/15 bg-white/10 p-7 backdrop-blur-sm transition-transform duration-300 hover:-translate-y-1"
                  >
                    <span className="mb-5 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#d2e823] text-[#1e2330]">
                      <Icon className="h-5 w-5" strokeWidth={2.3} />
                    </span>
                    <h3 className="font-heading text-lg font-black text-white">{perk.title}</h3>
                    <p className="mt-2 text-sm font-medium leading-relaxed text-white/80">
                      {perk.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section className="bg-[#502274] pb-14 pt-20 text-center text-[#e9c0e9] sm:pb-16 sm:pt-28">
          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <h2 className="font-heading text-4xl font-black leading-[1.01] tracking-[-0.045em] text-[#e9c0e9] sm:text-6xl">
              {L("Shablon tanlang va o'zingiznikiga aylantiring.", "Выберите шаблон и сделайте его своим.", "Pick a template. Make it yours.")}
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-[15px] font-medium text-white/85 sm:text-lg">
              {L(
                "Username band qiling, dizayn tanlang va 2 daqiqada nashr eting — dizayn ko'nikmasi shart emas.",
                "Займите имя, выберите макет и опубликуйте за 2 минуты — без навыков дизайна.",
                "Claim your username, choose a layout, and publish in under two minutes — no design skills required."
              )}
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link href="/sign-up" className="w-full sm:w-auto">
                <span className="group inline-flex h-14 w-full items-center justify-center gap-2 rounded-full bg-[#d2e823] px-8 text-[15px] font-black text-[#1e2330] shadow-lg transition-all hover:brightness-95 active:scale-[0.98] sm:w-auto">
                  <span>{L("Havolangizni oling", "Получить ссылку", "Claim your link")}</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
              <Link href="/features" className="w-full sm:w-auto">
                <span className="inline-flex h-14 w-full items-center justify-center rounded-full border-2 border-[#e9c0e9]/40 px-7 text-[15px] font-extrabold text-[#e9c0e9] transition-colors hover:bg-white/10 sm:w-auto">
                  {L("Barcha imkoniyatlar", "Все возможности", "See all features")}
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
