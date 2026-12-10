"use client";

import React, { useState } from "react";
import Link from "next/link";
import { MarketingNavbar } from "@/components/layout/marketing-navbar";
import { MarketingFooter } from "@/components/layout/marketing-footer";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useI18n } from "@/components/i18n-provider";
import {
  Mail,
  MessageSquare,
  Send,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  Clock,
  User,
  Tag,
  HelpCircle,
  Sparkles,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";

export default function ContactPage() {
  const { L, t } = useI18n();
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const supportPoints = [
    {
      icon: Clock,
      title: L("Tezkor javob", "Быстрые ответы", "Fast replies"),
      description: L(
        "Odatda 2–4 ish soati ichida javob beramiz.",
        "Обычно отвечаем в течение 2–4 рабочих часов.",
        "We typically respond within 2–4 business hours."
      ),
    },
    {
      icon: ShieldCheck,
      title: L("Botlarsiz jonli yordam", "Без ботов и шаблонов", "No bots, no scripts"),
      description: L(
        "Har bir murojaatni jonli mutaxassis o'qiydi va javob beradi.",
        "Каждое сообщение читает и решает реальный специалист.",
        "A real product specialist reads and answers every message."
      ),
    },
    {
      icon: Sparkles,
      title: L("Hamkorlikka ochiqmiz", "Открыты к партнёрству", "Partnerships welcome"),
      description: L(
        "Ijodkorlar, agentliklar va brendlar — birgalikda loyiha qilaylik.",
        "Авторы, агентства и бренды — давайте создавать вместе.",
        "Creators, agencies, and brands — let us build something together."
      ),
    },
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setSubmitted(true);
      toast.success(
        L(
          "Xabar yuborildi! Tez orada siz bilan bog'lanamiz.",
          "Сообщение отправлено! Поддержка скоро свяжется с вами.",
          "Message sent! Our support team will get back to you shortly."
        )
      );
    }, 800);
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#e9c0e9]">
      <MarketingNavbar floating />
      <main className="flex-1">
        <section className="relative isolate overflow-hidden bg-[#e9c0e9] pb-16 pt-28 text-[#1e2330] sm:pb-20 sm:pt-32 lg:pt-36">
          <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#502274]/10 px-4 py-1.5 text-[11px] font-black uppercase tracking-[0.14em] text-[#502274]">
                <MessageSquare className="h-3.5 w-3.5" />
                {L("Aloqa", "Контакты", "Contact")}
              </span>
              <h1 className="mt-5 font-heading text-[2.5rem] font-black leading-[0.98] tracking-[-0.045em] text-[#502274] sm:text-6xl">
                {L("Biz bilan bog'laning.", "Свяжитесь с нами.", "Get in touch.")}
              </h1>
              <p className="mx-auto mt-4 text-[15px] font-medium leading-relaxed text-[#3d1b59] sm:text-lg">
                {L(
                  "Savollaringiz yoki takliflaringiz bormi? Yordam berishga tayyormiz.",
                  "Есть вопросы или предложения? Мы всегда готовы помочь.",
                  "Have questions or feedback? We are here to help."
                )}
              </p>
            </div>
          </div>
        </section>

        <section className="bg-[#f3f3f1] py-16 text-[#1e2330] dark:bg-[#0d1018] dark:text-zinc-100 sm:py-24">
          <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
            <div className="mx-auto grid max-w-5xl grid-cols-1 items-start gap-6 lg:grid-cols-5 lg:gap-8">
              <div className="space-y-5 lg:col-span-2">
                <div className="rounded-[2rem] bg-[#254f1a] p-7 text-white shadow-[0_24px_60px_-20px_rgba(37,79,26,0.45)] sm:p-8">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#d2e823] text-[#1e2330]">
                    <Mail className="h-5 w-5" strokeWidth={2.3} />
                  </span>
                  <h2 className="mt-5 font-heading text-2xl font-black text-[#d2e823]">
                    {L("Mutaxassis bilan bog'laning", "Напишите нам напрямую", "Talk to a human")}
                  </h2>
                  <p className="mt-2 text-sm font-medium leading-relaxed text-white/85">
                    {L(
                      "Email qulayroqmi? To'g'ridan-to'g'ri yozing va darhol yordam beramiz.",
                      "Удобнее по почте? Напишите напрямую, и мы сразу ответим.",
                      "Prefer email? Reach us directly and we will pick it up from there."
                    )}
                  </p>
                  <a
                    href="mailto:support@biospace.site"
                    className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-xs font-extrabold text-white transition-colors hover:bg-white/25"
                  >
                    support@biospace.site
                    <ArrowRight className="h-3.5 w-3.5 text-[#d2e823]" />
                  </a>

                  <div className="mt-6 space-y-4 border-t border-white/15 pt-6">
                    {supportPoints.map((point) => {
                      const Icon = point.icon;
                      return (
                        <div key={point.title} className="flex gap-3">
                          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#d2e823]/20 text-[#d2e823]">
                            <Icon className="h-4 w-4" />
                          </span>
                          <div>
                            <h3 className="text-sm font-extrabold text-white">{point.title}</h3>
                            <p className="mt-0.5 text-xs font-medium leading-relaxed text-white/75">
                              {point.description}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-[2rem] border border-black/[0.06] bg-white p-6 shadow-soft dark:border-white/[0.08] dark:bg-zinc-900">
                  <h3 className="flex items-center gap-2 font-heading text-base font-black text-[#1e2330] dark:text-white">
                    <HelpCircle className="h-4 w-4 text-[#254f1a] dark:text-[#d2e823]" />
                    {L("Tezkor javob qidiryapsizmi?", "Ищете быстрый ответ?", "Looking for quick answers?")}
                  </h3>
                  <p className="mt-1.5 text-xs font-medium leading-relaxed text-[#535862] dark:text-zinc-400">
                    {L(
                      "Ko'pchilik savollarga yordam markazimizda tayyor javob bor.",
                      "На большинство вопросов уже есть ответы в нашем центре поддержки.",
                      "Most questions are already answered in our support center."
                    )}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Link href="/faq">
                      <span className="inline-flex h-10 items-center rounded-full bg-[#eff0ec] px-5 text-xs font-extrabold text-[#1e2330] transition-colors hover:bg-[#e3e5de] dark:bg-white/10 dark:text-white">
                        {L("FAQ ni ko'rish", "Открыть FAQ", "Browse FAQ")}
                      </span>
                    </Link>
                    <Link href="/pricing">
                      <span className="inline-flex h-10 items-center rounded-full px-4 text-xs font-bold text-[#535862] transition-colors hover:bg-[#eff0ec] hover:text-[#1e2330] dark:text-zinc-300 dark:hover:bg-white/10">
                        {t.footer.links.pricing}
                      </span>
                    </Link>
                  </div>
                </div>
              </div>

              <div className="rounded-[2rem] border border-black/[0.06] bg-white p-7 shadow-soft dark:border-white/[0.08] dark:bg-zinc-900 sm:p-9 lg:col-span-3">
                {submitted ? (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#254f1a] text-[#d2e823] shadow-md">
                      <CheckCircle2 className="h-8 w-8" />
                    </span>
                    <h3 className="mt-5 font-heading text-2xl font-black text-[#1e2330] dark:text-white">
                      {L("Xabar yetkazildi", "Сообщение доставлено", "Message delivered")}
                    </h3>
                    <p className="mt-2 max-w-sm text-sm font-medium leading-relaxed text-[#535862] dark:text-zinc-400">
                      {L(
                        "Murojaatingiz uchun rahmat. Odatda 2–4 soat ichida javob beramiz.",
                        "Спасибо за обращение. Обычно мы отвечаем в течение 2–4 часов.",
                        "Thank you for reaching out. We typically reply within 2–4 hours."
                      )}
                    </p>
                    <button
                      type="button"
                      onClick={() => setSubmitted(false)}
                      className="mt-6 inline-flex h-12 items-center rounded-full bg-[#eff0ec] px-7 text-sm font-black text-[#1e2330] transition-colors hover:bg-[#e3e5de] dark:bg-white/10 dark:text-white"
                    >
                      {L("Yana xabar yuborish", "Отправить ещё сообщение", "Send Another Message")}
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="mb-6 border-b border-black/[0.07] pb-5 dark:border-white/[0.08]">
                      <h2 className="font-heading text-2xl font-black tracking-[-0.02em] text-[#1e2330] dark:text-white">
                        {L("Bizga xabar yuboring", "Отправьте нам сообщение", "Send us a message")}
                      </h2>
                      <p className="mt-1 text-sm font-medium text-[#535862] dark:text-zinc-400">
                        {L(
                          "Quyidagi maydonlarni to'ldiring va tez orada sizga javob beramiz.",
                          "Заполните форму ниже, и мы свяжемся с вами в ближайшее время.",
                          "Fill in the details below and we will get back to you shortly."
                        )}
                      </p>
                    </div>
                    <form onSubmit={handleSubmit} className="space-y-4">
                      <div>
                        <label
                          htmlFor="contact-name"
                          className="mb-1.5 block text-xs font-extrabold text-[#1e2330] dark:text-zinc-200"
                        >
                          {L("Ismingiz", "Ваше имя", "Your Name")}
                        </label>
                        <Input
                          id="contact-name"
                          required
                          placeholder={L("Aziz Karimov", "Алексей Иванов", "Jane Doe")}
                          leftIcon={<User className="h-4 w-4" />}
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="contact-email"
                          className="mb-1.5 block text-xs font-extrabold text-[#1e2330] dark:text-zinc-200"
                        >
                          {L("Email manzil", "Email адрес", "Email Address")}
                        </label>
                        <Input
                          id="contact-email"
                          type="email"
                          required
                          placeholder="name@example.com"
                          leftIcon={<Mail className="h-4 w-4" />}
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="contact-subject"
                          className="mb-1.5 block text-xs font-extrabold text-[#1e2330] dark:text-zinc-200"
                        >
                          {L("Mavzu", "Тема", "Subject")}
                        </label>
                        <Input
                          id="contact-subject"
                          required
                          placeholder={L(
                            "Hamkorlik / Texnik yordam savoli",
                            "Партнёрство / Вопрос в поддержку",
                            "Partnership inquiry / Support question"
                          )}
                          leftIcon={<Tag className="h-4 w-4" />}
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="contact-message"
                          className="mb-1.5 block text-xs font-extrabold text-[#1e2330] dark:text-zinc-200"
                        >
                          {L("Xabar", "Сообщение", "Message")}
                        </label>
                        <Textarea
                          id="contact-message"
                          required
                          placeholder={L(
                            "Sizga qanday yordam bera olamiz?",
                            "Чем мы можем вам помочь?",
                            "How can we assist you today?"
                          )}
                          rows={4}
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={loading}
                        className="group inline-flex h-13 w-full items-center justify-center gap-2 rounded-full bg-[#1e2330] text-sm font-black text-white shadow-sm transition-all hover:bg-[#254f1a] hover:text-[#d2e823] disabled:opacity-60 dark:bg-[#d2e823] dark:text-[#1e2330] dark:hover:brightness-95"
                      >
                        {loading ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Send className="h-4 w-4 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                        )}
                        <span>
                          {loading
                            ? L("Yuborilmoqda...", "Отправка...", "Sending...")
                            : L("Xabar yuborish", "Отправить сообщение", "Send Message")}
                        </span>
                      </button>
                      <p className="text-center text-[11px] font-medium text-[#535862] dark:text-zinc-400">
                        {L("Xabar yuborish orqali bizning ", "Отправляя сообщение, вы соглашаетесь с нашей ", "By sending this message you agree to our ")}
                        <Link href="/privacy" className="font-bold underline underline-offset-2 hover:text-[#1e2330] dark:hover:text-white">
                          {t.footer.links.privacy}
                        </Link>
                        {L(" ga rozilik bildirasiz.", ".", ".")}
                      </p>
                    </form>
                  </>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>
      <div className="bg-[#502274] pt-10">
        <MarketingFooter variant="linktree" />
      </div>
    </div>
  );
}
