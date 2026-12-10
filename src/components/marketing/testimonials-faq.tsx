"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Star, ChevronDown, Sparkles, ArrowRight, MessageSquare } from "lucide-react";
import { cn } from "@/lib/utils";
import { useI18n } from "@/components/i18n-provider";

export function TestimonialsAndFAQ() {
  const { L } = useI18n();
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const testimonials = [
    {
      quote: L(
        "BioSpace birinchi haftadayoq YouTube va telegram kanalimga o'tishlarni 2 barobar oshirdi. Shablonlari professional studiya ishiga o'xshaydi.",
        "BioSpace удвоил конверсию на мой YouTube и рассылку уже в первую неделю. Шаблоны выглядят как работа топовой дизайн-студии.",
        "BioSpace doubled my YouTube and newsletter conversion rates in week one. The templates look like custom design work from a top studio."
      ),
      author: "Elena Rostova",
      role: L("Texno-bloger va ijodkor", "Техно-блогер и создатель", "Tech YouTuber & Indie Hacker"),
      avatar:
        "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80",
      rating: 5,
    },
    {
      quote: L(
        "Rejalashtirilgan havolalar funksiyasi chegirma va drop lar uchun juda qulay. Vaqtni belgilab qo'yaman va hammasi avtomatik ishlaydi.",
        "Отложенные ссылки — просто золото для лимитированных дропов. Ставлю таймер и не переживаю за устаревшие акции.",
        "The scheduled links feature is pure gold for limited fashion drops. I set the expiry timer and go to sleep without worrying about dead inventory links."
      ),
      author: "Marcus Chen",
      role: L("Kiyim brendi asoschisi", "Основатель бренда одежды", "Streetwear Brand Founder"),
      avatar:
        "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80",
      rating: 5,
    },
    {
      quote: L(
        "Eski link-in-bio saytlari bir xil va zerikarli edi. BioSpace ga o'tganimizdan keyin mijozlarimiz sahifalari ancha premium ko'rinishga ega bo'ldi.",
        "Старые сервисы выглядели однообразно. Переход на BioSpace дал клиентам нашего агентства премиальный стиль.",
        "Legacy link-in-bio tools felt stale and generic. Switching to BioSpace gave my agency's client roster the premium aesthetic that matches our branding standards."
      ),
      author: "Sophie Laurent",
      role: L("Studio Luxe kreativ direktori", "Креативный директор Studio Luxe", "Creative Director at Studio Luxe"),
      avatar:
        "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
      rating: 5,
    },
  ];

  const faqs = [
    {
      q: L("BioSpace dan bepul foydalansam bo'ladimi?", "Можно ли пользоваться BioSpace бесплатно?", "Can I use BioSpace for free?"),
      a: L(
        "Ha! Bepul tarifda shaxsiy biospace.site/username manzilingizni olish, 10 tagacha havola qo'shish, standart shablonlardan foydalanish va asosiy statistikani ko'rish umrbod bepul.",
        "Да! На бесплатном тарифе вы получаете свой адрес biospace.site/username, до 10 активных ссылок, стандартные шаблоны и базовую аналитику навсегда.",
        "Yes! BioSpace offers a generous Starter Free plan that allows you to claim your unique URL (biospace.site/yourname), add up to 10 active links, pick from standard templates, and view basic analytics forever."
      ),
    },
    {
      q: L(
        "BioSpace boshqa link-in-bio saytlaridan nimasi bilan farq qiladi?",
        "Чем BioSpace отличается от других сервисов?",
        "How is BioSpace different from legacy link-in-bio tools?"
      ),
      a: L(
        "BioSpace zamonaviy dizayn, Hero/Banner/Glass/Cutout maketlar, Click donat kartasi, 24 soatlik Stories, musiqa pleeri, raqamli do'kon va chuqur tahlilni bitta platformada birlashtiradi.",
        "BioSpace сочетает современный дизайн, макеты Hero/Banner/Glass/Cutout, карту донатов, истории на 24 часа, музыкальный плеер, мини-магазин и глубокую аналитику.",
        "BioSpace offers a more polished modern design aesthetic, full layout customization (Hero, Banner, Glass, Cutout, Modern), link scheduling, deep referrer analytics, vector QR code export, and a much cleaner creator experience."
      ),
    },
    {
      q: L(
        "Havolalarni vaqt bo'yicha avtomatik ochish va yopish mumkinmi?",
        "Можно ли запланировать публикацию и скрытие ссылок?",
        "Can I schedule links to publish and expire automatically?"
      ),
      a: L(
        "Ha! PRO foydalanuvchilar istalgan havola uchun aniq boshlanish va tugash vaqtini belgilashi mumkin — bu aksiyalar, chiptalar va relizlar uchun ideal.",
        "Да! PRO-пользователи могут задать точное время старта и окончания для любой ссылки — идеально для акций, релизов и продаж.",
        "Yes! Pro users can set exact start and end timestamps for any link. This is ideal for ticket sales, podcast launches, sponsor promotions, and product drops."
      ),
    },
    {
      q: L(
        "Shablonni almashtirsam havolalarim o'chib ketmaydimi?",
        "Если сменить шаблон, ссылки сохранятся?",
        "Can I switch templates without losing my links?"
      ),
      a: L(
        "Albatta saqlanadi. Havolalar, to'plamlar va bio matningiz dizayndan alohida saqlanadi — 20+ shablon o'rtasida bir bosishda o'tishingiz mumkin.",
        "Конечно! Ваши ссылки, коллекции и био хранятся отдельно от темы — переключайтесь между 20+ шаблонами в один клик.",
        "Absolutely. Your links, collections, and profile bio are preserved independently of your theme. You can switch between all 20+ templates with a single click at any time."
      ),
    },
    {
      q: L("Maxsus QR-kodlar qanday ishlaydi?", "Как работают брендированные QR-коды?", "How do custom QR codes work?"),
      a: L(
        "Har bir BioSpace profili uchun avtomatik QR-kod yaratiladi. Ranglarini moslab, yuqori sifatli PNG yoki SVG formatda yuklab olishingiz mumkin.",
        "Для каждого профиля создаётся персональный QR-код. Вы можете настроить его цвета и скачать в высоком качестве PNG или SVG.",
        "Every BioSpace profile comes with an automatically generated QR code that links directly to your public page. You can customize the foreground color, background color, and download it in high-res PNG or scalable SVG format."
      ),
    },
    {
      q: L("Xavfsizlik va moderatsiya tizimi bormi?", "Есть ли система модерации и безопасности?", "Is there an admin moderation system?"),
      a: L(
        "Ha. BioSpace server tomonidan himoyalangan moderatsiya, shikoyatlarni ko'rib chiqish, BioSpace Verified tasdiqlash va audit jurnali bilan jihozlangan.",
        "Да. В BioSpace встроена серверная модерация, обработка жалоб, верификация BioSpace Verified и журнал аудита.",
        "Yes. BioSpace features a comprehensive server-side admin dashboard with user management, reported link moderation, audit logs, template editors, and platform settings."
      ),
    },
  ];

  return (
    <>
      {/* Testimonials Band */}
      <section className="relative overflow-hidden bg-[#e9c0e9] py-20 text-[#1e2330] sm:py-28">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
          <div className="mx-auto mb-14 max-w-2xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#502274]/10 px-3.5 py-1.5 text-[11px] font-black uppercase tracking-[0.14em] text-[#502274]">
              <Sparkles className="h-3.5 w-3.5" />
              {L("Ijodkorlar tanlovi", "Выбор авторов", "Loved By Creators")}
            </span>
            <h2 className="mt-4 font-heading text-3xl font-black tracking-[-0.04em] text-[#502274] sm:text-5xl">
              {L("Foydalanuvchilarimiz fikrlari", "Отзывы нашего сообщества", "Hear from our community")}
            </h2>
            <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/80 px-4 py-1.5 text-sm font-bold text-[#1e2330] shadow-xs">
              <div className="flex items-center gap-0.5 text-amber-500">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="h-4 w-4 fill-amber-400" />
                ))}
              </div>
              <span>4.9/5</span>
              <span className="font-medium text-[#535862]">
                {L("2,400+ ijodkor bahosi", "на основе 2 400+ отзывов", "from 2,400+ creator reviews")}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {testimonials.map((item, idx) => (
              <figure
                key={idx}
                className="flex flex-col justify-between rounded-[2rem] bg-white p-7 text-[#1e2330] shadow-[0_20px_50px_-20px_rgba(80,34,116,0.28)] transition-transform duration-300 hover:-translate-y-1"
              >
                <div>
                  <div className="mb-4 flex items-center gap-1 text-amber-400">
                    {[...Array(item.rating)].map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-amber-400" />
                    ))}
                  </div>
                  <blockquote className="text-[15px] font-medium leading-relaxed text-[#1e2330]">
                    &ldquo;{item.quote}&rdquo;
                  </blockquote>
                </div>
                <figcaption className="mt-6 flex items-center gap-3 border-t border-black/[0.06] pt-5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.avatar}
                    alt={item.author}
                    className="h-11 w-11 rounded-full object-cover ring-2 ring-[#502274]/20"
                  />
                  <div>
                    <h4 className="font-heading text-sm font-black text-[#1e2330]">
                      {item.author}
                    </h4>
                    <p className="text-xs font-semibold text-[#535862]">{item.role}</p>
                  </div>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Band */}
      <section id="faq" className="bg-[#2665d6] py-20 text-white sm:py-28">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <div className="mb-12 text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1.5 text-[11px] font-black uppercase tracking-[0.14em] text-[#d2e823]">
              <MessageSquare className="h-3.5 w-3.5" />
              {L("Yordam markazi", "Центр поддержки", "Support Center")}
            </span>
            <h2 className="mt-4 font-heading text-4xl font-black tracking-[-0.04em] text-white sm:text-5xl">
              {L("Ko'p beriladigan savollar", "Частые вопросы", "Frequently Asked Questions")}
            </h2>
            <p className="mt-3 text-[15px] font-medium text-white/85 sm:text-lg">
              {L("Savolingiz bormi? Aniq javoblar shu yerda.", "Есть вопросы? У нас есть понятные ответы.", "Got questions? We have got clear answers.")}
            </p>
          </div>

          <div className="space-y-3.5">
            {faqs.map((faq, index) => {
              const isOpen = openFaq === index;
              return (
                <div
                  key={index}
                  className="overflow-hidden rounded-[22px] bg-white text-[#1e2330] shadow-sm transition-all"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : index)}
                    aria-expanded={isOpen}
                    aria-controls={`faq-panel-${index}`}
                    className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left"
                  >
                    <span className="font-heading text-[16px] font-extrabold leading-snug sm:text-lg">
                      {faq.q}
                    </span>
                    <span
                      className={cn(
                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#eff0ec] text-[#1e2330] transition-transform duration-300",
                        isOpen && "rotate-180 bg-[#2665d6] text-white"
                      )}
                    >
                      <ChevronDown className="h-4 w-4" />
                    </span>
                  </button>
                  {isOpen && (
                    <div
                      id={`faq-panel-${index}`}
                      className="px-6 pb-6 text-sm font-medium leading-relaxed text-[#535862] sm:text-[15px]"
                    >
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-8 flex flex-col items-center justify-between gap-4 rounded-[22px] bg-white/15 p-6 backdrop-blur-sm sm:flex-row">
            <div className="flex items-center gap-3.5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#d2e823] text-[#1e2330]">
                <MessageSquare className="h-5 w-5" />
              </span>
              <div>
                <h3 className="font-heading text-base font-extrabold text-white">
                  {L("Hali ham savolingiz bormi?", "Остались вопросы? Мы поможем.", "Still curious? We are happy to help.")}
                </h3>
                <p className="text-xs font-medium text-white/80 sm:text-sm">
                  {L(
                    "Jamoamiz odatda bir necha soat ichida javob beradi.",
                    "Наша команда обычно отвечает в течение нескольких часов.",
                    "Our team typically replies within a few hours."
                  )}
                </p>
              </div>
            </div>
            <Link href="/contact" className="w-full sm:w-auto">
              <span className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-full bg-white px-6 text-xs font-black text-[#1e2330] transition-transform hover:scale-[1.02] sm:w-auto">
                <span>{L("Bog'lanish", "Связаться с поддержкой", "Contact support")}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
