"use client";

import React from "react";
import { MarketingNavbar } from "@/components/layout/marketing-navbar";
import { MarketingFooter } from "@/components/layout/marketing-footer";
import { useI18n } from "@/components/i18n-provider";
import { FileText } from "lucide-react";

export default function TermsPage() {
  const { L, t } = useI18n();

  return (
    <div className="flex min-h-screen flex-col bg-[#254f1a]">
      <MarketingNavbar floating />
      <main className="flex-1">
        <section className="bg-[#254f1a] pb-14 pt-28 text-center text-white sm:pb-16 sm:pt-32 lg:pt-36">
          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#d2e823]/15 px-4 py-1.5 text-[11px] font-black uppercase tracking-[0.14em] text-[#d2e823]">
              <FileText className="h-3.5 w-3.5" />
              {t.footer.columns.legal}
            </span>
            <h1 className="mt-5 font-heading text-4xl font-black leading-[1.01] tracking-[-0.045em] text-[#d2e823] sm:text-6xl">
              {t.footer.links.terms}
            </h1>
            <p className="mt-3 text-sm font-semibold text-white/80">
              {L("Kuchga kirish sanasi: 2026-yil", "Дата вступления в силу: 2026", "Effective Date: October 2026")}
            </p>
          </div>
        </section>

        <section className="bg-[#f3f3f1] py-16 text-[#1e2330] dark:bg-[#0d1018] dark:text-zinc-100 sm:py-20">
          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <article className="rounded-[2rem] border border-black/[0.06] bg-white p-8 shadow-soft dark:border-white/[0.08] dark:bg-zinc-900 sm:p-12">
              <div className="space-y-8 text-[15px] leading-relaxed text-[#535862] dark:text-zinc-300">
                <div>
                  <h2 className="font-heading text-xl font-black text-[#1e2330] dark:text-white">
                    {L("1. Shartlarni qabul qilish", "1. Принятие условий", "1. Acceptance of Terms")}
                  </h2>
                  <p className="mt-2.5">
                    {L(
                      "BioSpace xizmatiga kirish va undan foydalanish orqali siz ushbu Foydalanish shartlariga rozilik bildirasiz.",
                      "Используя платформу BioSpace, вы соглашаетесь соблюдать настоящие Условия использования.",
                      "By accessing or using BioSpace, you agree to comply with and be bound by these Terms of Service."
                    )}
                  </p>
                </div>

                <div className="border-t border-black/[0.06] pt-7 dark:border-white/[0.08]">
                  <h2 className="font-heading text-xl font-black text-[#1e2330] dark:text-white">
                    {L("2. Foydalanuvchi majburiyatlari va taqiqlangan kontent", "2. Обязанности и запрещённый контент", "2. User Responsibilities & Prohibited Content")}
                  </h2>
                  <p className="mt-2.5">
                    {L(
                      "Zararli havolalar, fishing, viruslar, mualliflik huquqini buzuvchi yoki qonunga zid materiallarni joylashtirish taqiqlanadi. BioSpace avtomatik xavfsizlik tekshiruvi va moderatsiya orqali qoidabuzar kontentni o'chirish huquqini saqlab qoladi.",
                      "Запрещено публиковать вредоносные ссылки, фишинг, вирусы, незаконный контент и материалы, нарушающие авторские права. BioSpace применяет автоматические проверки и модерацию для удаления нарушений.",
                      "You agree not to publish any malicious links, phishing URLs, malware, unauthorized copyrighted material, or illegal content. BioSpace maintains automated security checks and manual admin moderation to remove non-compliant content and suspend abusive accounts."
                    )}
                  </p>
                </div>

                <div className="border-t border-black/[0.06] pt-7 dark:border-white/[0.08]">
                  <h2 className="font-heading text-xl font-black text-[#1e2330] dark:text-white">
                    {L("3. Hisobni to'xtatish", "3. Приостановка аккаунта", "3. Termination")}
                  </h2>
                  <p className="mt-2.5">
                    {L(
                      "BioSpace jamiyat qoidalarini buzgan yoki zararli faoliyat olib borgan hisoblarni vaqtincha cheklash yoki o'chirish huquqiga ega.",
                      "BioSpace оставляет за собой право приостановить или заблокировать аккаунты, нарушающие правила сообщества.",
                      "BioSpace reserves the right to suspend or terminate accounts that violate our community guidelines or engage in abusive activities."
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
