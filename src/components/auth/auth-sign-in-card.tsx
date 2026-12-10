"use client";

import React, { useState } from "react";
import { useSearchParams } from "next/navigation";
import { SignIn } from "@clerk/nextjs";
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
} from "lucide-react";
import { cn } from "@/lib/utils";

export function AuthSignInCard() {
  const searchParams = useSearchParams();
  const redirectUrl = searchParams.get("redirect_url") || "/dashboard";

  const [mode, setMode] = useState<"native" | "clerk">("native");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(
          data.error ||
            "Email yoki parol noto'g'ri. Agar Google orqali kirgan bo'lsangiz, 'Google / Clerk' bo'limini tanlang."
        );
        return;
      }

      const safeRedirect = redirectUrl.startsWith("/") ? redirectUrl : "/dashboard";
      window.location.href = safeRedirect;
    } catch {
      setErrorMsg("Tarmoq xatoligi. Qayta urinib ko'ring.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 rounded-full border border-black/[0.08] bg-white p-1 shadow-xs dark:border-white/[0.1] dark:bg-zinc-900">
        <button
          type="button"
          onClick={() => setMode("native")}
          className={cn(
            "rounded-full py-2 text-xs font-extrabold transition-all cursor-pointer",
            mode === "native"
              ? "bg-[#254f1a] text-[#d2e823] shadow-xs dark:bg-[#d2e823] dark:text-[#1e2330]"
              : "text-[#535862] hover:text-[#1e2330] dark:text-zinc-400 dark:hover:text-white"
          )}
        >
          Email &amp; Parol
        </button>
        <button
          type="button"
          onClick={() => setMode("clerk")}
          className={cn(
            "rounded-full py-2 text-xs font-extrabold transition-all cursor-pointer",
            mode === "clerk"
              ? "bg-[#254f1a] text-[#d2e823] shadow-xs dark:bg-[#d2e823] dark:text-[#1e2330]"
              : "text-[#535862] hover:text-[#1e2330] dark:text-zinc-400 dark:hover:text-white"
          )}
        >
          Google / Clerk
        </button>
      </div>

      {mode === "native" ? (
        <div className="rounded-[2rem] border border-black/[0.07] bg-white p-6 shadow-soft dark:border-white/[0.08] dark:bg-zinc-900">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-extrabold text-[#1e2330] dark:text-zinc-200">
                Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="siz@gmail.com"
                  autoComplete="email"
                  className="h-12 w-full rounded-2xl border border-black/[0.1] bg-[#f7f7f5] pl-10 pr-4 text-sm font-semibold text-[#1e2330] outline-none focus:border-[#254f1a] focus:bg-white dark:border-white/[0.12] dark:bg-zinc-800/80 dark:text-white dark:focus:border-[#d2e823]"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-extrabold text-[#1e2330] dark:text-zinc-200">
                Parol
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  className="h-12 w-full rounded-2xl border border-black/[0.1] bg-[#f7f7f5] pl-10 pr-11 text-sm font-semibold text-[#1e2330] outline-none focus:border-[#254f1a] focus:bg-white dark:border-white/[0.12] dark:bg-zinc-800/80 dark:text-white dark:focus:border-[#d2e823]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer"
                  aria-label="Parolni ko'rsatish"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {errorMsg && (
              <div className="flex items-start gap-2 rounded-2xl border border-rose-500/30 bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#254f1a] text-sm font-extrabold text-[#d2e823] shadow-sm transition-transform hover:scale-[1.01] active:scale-[0.99] disabled:opacity-55 dark:bg-[#d2e823] dark:text-[#1e2330] cursor-pointer"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <span>Kirish</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>

            <p className="text-center text-[11px] font-medium text-[#535862] dark:text-zinc-400">
              Google orqali kirmoqchimisiz?{" "}
              <button
                type="button"
                onClick={() => setMode("clerk")}
                className="font-extrabold text-[#254f1a] hover:underline dark:text-[#d2e823] cursor-pointer"
              >
                Google / Clerk bo&apos;limiga o&apos;ting
              </button>
            </p>
          </form>
        </div>
      ) : (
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
      )}
    </div>
  );
}
