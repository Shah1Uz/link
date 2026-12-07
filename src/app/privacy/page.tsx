import React from "react";
import { MarketingNavbar } from "@/components/layout/marketing-navbar";
import { MarketingFooter } from "@/components/layout/marketing-footer";
import { ShieldCheck } from "lucide-react";

export default function PrivacyPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#254f1a]">
      <MarketingNavbar floating />
      <main className="flex-1">
        {/* Hero (#254f1a Forest Green) */}
        <section className="bg-[#254f1a] pb-14 pt-28 text-center text-white sm:pb-16 sm:pt-32 lg:pt-36">
          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#d2e823]/15 px-4 py-1.5 text-[11px] font-black uppercase tracking-[0.14em] text-[#d2e823]">
              <ShieldCheck className="h-3.5 w-3.5" />
              Trust &amp; Legal
            </span>
            <h1 className="mt-5 font-heading text-4xl font-black leading-[1.01] tracking-[-0.045em] text-[#d2e823] sm:text-6xl">
              Privacy Policy
            </h1>
            <p className="mt-3 text-sm font-semibold text-white/80">
              Last updated: October 2026
            </p>
          </div>
        </section>

        {/* Document Card (#f3f3f1 Neutral Editorial) */}
        <section className="bg-[#f3f3f1] py-16 text-[#1e2330] dark:bg-[#0d1018] dark:text-zinc-100 sm:py-20">
          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <article className="rounded-[2rem] border border-black/[0.06] bg-white p-8 shadow-soft dark:border-white/[0.08] dark:bg-zinc-900 sm:p-12">
              <div className="space-y-8 text-[15px] leading-relaxed text-[#535862] dark:text-zinc-300">
                <div>
                  <h2 className="font-heading text-xl font-black text-[#1e2330] dark:text-white">
                    1. Information We Collect
                  </h2>
                  <p className="mt-2.5">
                    When you register for BioSpace, we collect information required to deliver your public link-in-bio page, such as your username, display name, biography, profile avatar, and the URLs you choose to publish.
                  </p>
                </div>

                <div className="border-t border-black/[0.06] pt-7 dark:border-white/[0.08]">
                  <h2 className="font-heading text-xl font-black text-[#1e2330] dark:text-white">
                    2. Analytics and Privacy
                  </h2>
                  <p className="mt-2.5">
                    BioSpace collects privacy-compliant profile view and link click metrics to provide creators with performance insights. We do not sell your personal data or track visitors across third-party websites.
                  </p>
                </div>

                <div className="border-t border-black/[0.06] pt-7 dark:border-white/[0.08]">
                  <h2 className="font-heading text-xl font-black text-[#1e2330] dark:text-white">
                    3. Data Retention and Deletion
                  </h2>
                  <p className="mt-2.5">
                    You have the right to access, export, or delete your account at any time directly through the User Settings dashboard.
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
