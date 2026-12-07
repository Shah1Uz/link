"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Star, ChevronDown, Sparkles, ArrowRight, MessageSquare } from "lucide-react";
import { cn } from "@/lib/utils";

const testimonials = [
  {
    quote:
      "BioSpace doubled my YouTube and newsletter conversion rates in week one. The templates look like custom design work from a top studio.",
    author: "Elena Rostova",
    role: "Tech YouTuber & Indie Hacker",
    avatar:
      "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80",
    rating: 5,
  },
  {
    quote:
      "The scheduled links feature is pure gold for limited fashion drops. I set the expiry timer and go to sleep without worrying about dead inventory links.",
    author: "Marcus Chen",
    role: "Streetwear Brand Founder",
    avatar:
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80",
    rating: 5,
  },
  {
    quote:
      "Legacy link-in-bio tools felt stale and generic. Switching to BioSpace gave my agency's client roster the premium aesthetic that matches our branding standards.",
    author: "Sophie Laurent",
    role: "Creative Director at Studio Luxe",
    avatar:
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
    rating: 5,
  },
];

const faqs = [
  {
    q: "Can I use BioSpace for free?",
    a: "Yes! BioSpace offers a generous Starter Free plan that allows you to claim your unique URL (biospace.site/yourname), add up to 10 active links, pick from standard templates, and view basic analytics forever.",
  },
  {
    q: "How is BioSpace different from legacy link-in-bio tools?",
    a: "BioSpace offers a more polished modern design aesthetic, full layout customization (Hero, Banner, Glass, Cutout, Modern), link scheduling, deep referrer analytics, vector QR code export, and a much cleaner creator experience.",
  },
  {
    q: "Can I schedule links to publish and expire automatically?",
    a: "Yes! Pro users can set exact start and end timestamps for any link. This is ideal for ticket sales, podcast launches, sponsor promotions, and product drops.",
  },
  {
    q: "Can I switch templates without losing my links?",
    a: "Absolutely. Your links, collections, and profile bio are preserved independently of your theme. You can switch between all 20+ templates with a single click at any time.",
  },
  {
    q: "How do custom QR codes work?",
    a: "Every BioSpace profile comes with an automatically generated QR code that links directly to your public page. You can customize the foreground color, background color, and download it in high-res PNG or scalable SVG format.",
  },
  {
    q: "Is there an admin moderation system?",
    a: "Yes. BioSpace features a comprehensive server-side admin dashboard with user management, reported link moderation, audit logs, template editors, and platform settings.",
  },
];

export function TestimonialsAndFAQ() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <>
      {/* Testimonials Band (#e9c0e9 Soft Lavender) */}
      <section className="relative overflow-hidden bg-[#e9c0e9] py-20 text-[#1e2330] sm:py-28">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
          <div className="mx-auto mb-14 max-w-2xl text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#502274]/10 px-3.5 py-1.5 text-[11px] font-black uppercase tracking-[0.14em] text-[#502274]">
              <Sparkles className="h-3.5 w-3.5" />
              Loved By Creators
            </span>
            <h2 className="mt-4 font-heading text-3xl font-black tracking-[-0.04em] text-[#502274] sm:text-5xl">
              Hear from our community
            </h2>
            <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/80 px-4 py-1.5 text-sm font-bold text-[#1e2330] shadow-xs">
              <div className="flex items-center gap-0.5 text-amber-500">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="h-4 w-4 fill-amber-400" />
                ))}
              </div>
              <span>4.9/5</span>
              <span className="font-medium text-[#535862]">from 2,400+ creator reviews</span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {testimonials.map((t, idx) => (
              <figure
                key={idx}
                className="flex flex-col justify-between rounded-[2rem] bg-white p-7 text-[#1e2330] shadow-[0_20px_50px_-20px_rgba(80,34,116,0.28)] transition-transform duration-300 hover:-translate-y-1"
              >
                <div>
                  <div className="mb-4 flex items-center gap-1 text-amber-400">
                    {[...Array(t.rating)].map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-amber-400" />
                    ))}
                  </div>
                  <blockquote className="text-[15px] font-medium leading-relaxed text-[#1e2330]">
                    &ldquo;{t.quote}&rdquo;
                  </blockquote>
                </div>
                <figcaption className="mt-6 flex items-center gap-3 border-t border-black/[0.06] pt-5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={t.avatar}
                    alt={t.author}
                    className="h-11 w-11 rounded-full object-cover ring-2 ring-[#502274]/20"
                  />
                  <div>
                    <h4 className="font-heading text-sm font-black text-[#1e2330]">
                      {t.author}
                    </h4>
                    <p className="text-xs font-semibold text-[#535862]">{t.role}</p>
                  </div>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Band (#2665d6 Cobalt Blue — exact match to homepage FAQ) */}
      <section id="faq" className="bg-[#2665d6] py-20 text-white sm:py-28">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <div className="mb-12 text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1.5 text-[11px] font-black uppercase tracking-[0.14em] text-[#d2e823]">
              <MessageSquare className="h-3.5 w-3.5" />
              Support Center
            </span>
            <h2 className="mt-4 font-heading text-4xl font-black tracking-[-0.04em] text-white sm:text-5xl">
              Frequently Asked Questions
            </h2>
            <p className="mt-3 text-[15px] font-medium text-white/85 sm:text-lg">
              Got questions? We have got clear answers.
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

          {/* Still have questions */}
          <div className="mt-8 flex flex-col items-center justify-between gap-4 rounded-[22px] bg-white/15 p-6 backdrop-blur-sm sm:flex-row">
            <div className="flex items-center gap-3.5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#d2e823] text-[#1e2330]">
                <MessageSquare className="h-5 w-5" />
              </span>
              <div>
                <h3 className="font-heading text-base font-extrabold text-white">
                  Still curious? We are happy to help.
                </h3>
                <p className="text-xs font-medium text-white/80 sm:text-sm">
                  Our team typically replies within a few hours.
                </p>
              </div>
            </div>
            <Link href="/contact" className="w-full sm:w-auto">
              <span className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-full bg-white px-6 text-xs font-black text-[#1e2330] transition-transform hover:scale-[1.02] sm:w-auto">
                <span>Contact support</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
