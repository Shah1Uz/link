"use client";

import React from "react";
import { MarketingNavbar } from "@/components/layout/marketing-navbar";
import { MarketingFooter } from "@/components/layout/marketing-footer";
import { useI18n } from "@/components/i18n-provider";
import { ShieldCheck } from "lucide-react";

export default function PrivacyPage() {
  const { L, t } = useI18n();

  return (
    <div className="flex min-h-screen flex-col bg-[#254f1a]">
      <MarketingNavbar floating />
      <main className="flex-1">
        <section className="bg-[#254f1a] pb-14 pt-28 text-center text-white sm:pb-16 sm:pt-32 lg:pt-36">
          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#d2e823]/15 px-4 py-1.5 text-[11px] font-black uppercase tracking-[0.14em] text-[#d2e823]">
              <ShieldCheck className="h-3.5 w-3.5" />
              {t.footer.columns.legal}
            </span>
            <h1 className="mt-5 font-heading text-4xl font-black leading-[1.01] tracking-[-0.045em] text-[#d2e823] sm:text-6xl">
              {t.footer.links.privacy}
            </h1>
            <p className="mt-3 text-sm font-semibold text-white/80">
              {L("Oxirgi yangilanish: 2026-yil", "Последнее обновление: 2026", "Last updated: October 2026")}
            </p>
          </div>
        </section>

        <section className="bg-[#f3f3f1] py-16 text-[#1e2330] dark:bg-[#0d1018] dark:text-zinc-100 sm:py-20">
          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <article className="rounded-[2rem] border border-black/[0.06] bg-white p-8 shadow-soft dark:border-white/[0.08] dark:bg-zinc-900 sm:p-12">
              <div className="space-y-8 text-[15px] leading-relaxed text-[#535862] dark:text-zinc-300">
                <div>
                  <h2 className="font-heading text-xl font-black text-[#1e2330] dark:text-white">
                    {L("1. Biz yig'adigan ma'lumotlar", "1. Какие данные мы собираем", "1. Information We Collect")}
                  </h2>
                  <p className="mt-2.5">
                    {L(
                      "BioSpace da ro'yxatdan o'tganingizda, ommaviy bio sahifangizni yaratish uchun zarur ma'lumotlarni — username, ism, bio matni, avatar rasmi va siz qo'shgan havolalarni saqlaymiz.",
                      "При регистрации в BioSpace мы сохраняем только данные, необходимые для работы вашей публичной страницы: имя пользователя, отображаемое имя, описание, аватар и ваши ссылки.",
                      "When you register for BioSpace, we collect information required to deliver your public link-in-bio page, such as your username, display name, biography, profile avatar, and the URLs you choose to publish."
                    )}
                  </p>
                </div>

                <div className="border-t border-black/[0.06] pt-7 dark:border-white/[0.08]">
                  <h2 className="font-heading text-xl font-black text-[#1e2330] dark:text-white">
                    {L("2. Statistika va maxfiylik", "2. Аналитика и приватность", "2. Analytics and Privacy")}
                  </h2>
                  <p className="mt-2.5">
                    {L(
                      "BioSpace mualliflarga natijalarni ko'rsatish uchun maxfiylikka mos ko'rish va bosish statistikasini yig'adi. Biz shaxsiy ma'lumotlaringizni sotmaymiz va tashrif buyuruvchilarni boshqa saytlarda kuzatmaymiz.",
                      "BioSpace собирает обезличенную статистику просмотров и кликов для аналитики авторов. Мы не продаём личные данные и не отслеживаем пользователей на сторонних сайтах.",
                      "BioSpace collects privacy-compliant profile view and link click metrics to provide creators with performance insights. We do not sell your personal data or track visitors across third-party websites."
                    )}
                  </p>
                </div>

                <div className="border-t border-black/[0.06] pt-7 dark:border-white/[0.08]">
                  <h2 className="font-heading text-xl font-black text-[#1e2330] dark:text-white">
                    {L("3. Ma'lumotlarni saqlash va o'chirish", "3. Хранение и удаление данных", "3. Data Retention and Deletion")}
                  </h2>
                  <p className="mt-2.5">
                    {L(
                      "Siz istalgan vaqtda Sozlamalar bo'limi orqali o'z ma'lumotlaringizni ko'rish, eksport qilish yoki hisobingizni butunlay o'chirish huquqiga egasiz.",
                      "Вы имеете право в любой момент просмотреть, экспортировать или полностью удалить свой аккаунт в разделе настроек профиля.",
                      "You have the right to access, export, or delete your account at any time directly through the User Settings dashboard."
                    )}
                  </p>
                </div>
              </div>
            </article>
          </div>
        </section>
      </main>
      <div className="bg-[#502274] pt-10">
        <MarketingFooter variant="linktree" />
      </div>
    </div>
  );
}
