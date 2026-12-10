"use client";

import React, { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { SignUp } from "@clerk/nextjs";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Crown,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  User,
} from "lucide-react";
import { cn } from "@/lib/utils";

type UsernameCheckState = "idle" | "checking" | "available" | "premium" | "taken";

export function AuthSignUpCard() {
  const searchParams = useSearchParams();
  const initialUsername = (searchParams.get("username") || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "");
  const redirectUrl = searchParams.get("redirect_url") || "/dashboard";

  const [mode, setMode] = useState<"native" | "clerk">("native");
  const [name, setName] = useState("");
  const [username, setUsername] = useState(initialUsername);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [usernameState, setUsernameState] = useState<UsernameCheckState>("idle");
  const [usernameNote, setUsernameNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    const clean = username.trim().toLowerCase();
    if (!clean) {
      setUsernameState("idle");
      setUsernameNote("");
      return;
    }
    if (clean.length < 3) {
      setUsernameState("taken");
      setUsernameNote("Username kamida 3 ta belgidan iborat bo'lishi kerak");
      return;
    }

    let cancelled = false;
    setUsernameState("checking");
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/profile/check-username?username=${encodeURIComponent(clean)}`,
          { cache: "no-store" }
        );
        const data = await res.json();
        if (cancelled) return;
        if (data.available) {
          if (data.isPremium && !data.ownedByUser) {
            setUsernameState("premium");
            setUsernameNote(
              `@${clean} — noyob pullik username ($${data.price}). Avval bepul username tanlang.`
            );
          } else {
            setUsernameState("available");
            setUsernameNote(`biospace.site/${clean} — bo'sh va bepul!`);
          }
        } else {
          setUsernameState("taken");
          setUsernameNote(data.message || "Bu username band qilingan");
        }
      } catch {
        if (!cancelled) {
          setUsernameState("idle");
          setUsernameNote("");
        }
      }
    }, 320);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [username]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    const cleanUsername = username.trim().toLowerCase().replace(/[^a-z0-9_-]/g, "");
    if (cleanUsername.length < 3) {
      setErrorMsg("Username kamida 3 ta harf yoki raqamdan iborat bo'lishi kerak.");
      return;
    }
    if (usernameState === "taken" || usernameState === "premium") {
      setErrorMsg(usernameNote || "Boshqa bepul username tanlang.");
      return;
    }
    if (!email.trim() || !email.includes("@")) {
      setErrorMsg("To'g'ri email manzil kiriting.");
      return;
    }
    if (password.length < 6) {
      setErrorMsg("Parol kamida 6 ta belgidan iborat bo'lishi kerak.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim() || cleanUsername,
          username: cleanUsername,
          email: email.trim().toLowerCase(),
          password,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || "Ro'yxatdan o'tishda xatolik yuz berdi.");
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
      {/* Mode Switcher */}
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
          Email &amp; Username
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
            {/* Username */}
            <div>
              <label className="mb-1.5 block text-xs font-extrabold text-[#1e2330] dark:text-zinc-200">
                Username (BioSpace manzilingiz)
              </label>
              <div
                className={cn(
                  "flex h-12 items-center rounded-2xl border bg-[#f7f7f5] px-3.5 transition-colors focus-within:bg-white dark:bg-zinc-800/80 dark:focus-within:bg-zinc-800",
                  usernameState === "available"
                    ? "border-emerald-500"
                    : usernameState === "taken" || usernameState === "premium"
                      ? "border-rose-500"
                      : "border-black/[0.1] focus-within:border-[#254f1a] dark:border-white/[0.12] dark:focus-within:border-[#d2e823]"
                )}
              >
                <span className="shrink-0 select-none font-mono text-xs font-bold text-[#6b7280] dark:text-zinc-400">
                  biospace.site/
                </span>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={30}
                  value={username}
                  onChange={(e) =>
                    setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ""))
                  }
                  placeholder="username"
                  autoComplete="username"
                  className="min-w-0 flex-1 bg-transparent font-mono text-sm font-extrabold text-[#1e2330] outline-none dark:text-white"
                />
                {usernameState === "checking" && (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin text-zinc-400" />
                )}
                {usernameState === "available" && (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                )}
                {usernameState === "premium" && (
                  <Crown className="h-4 w-4 shrink-0 text-amber-500" />
                )}
                {usernameState === "taken" && (
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />
                )}
              </div>
              {usernameNote && (
                <p
                  className={cn(
                    "mt-1.5 text-[11px] font-semibold",
                    usernameState === "available"
                      ? "text-emerald-600 dark:text-emerald-400"
                      : usernameState === "premium"
                        ? "text-amber-600 dark:text-amber-400"
                        : "text-rose-600 dark:text-rose-400"
                  )}
                >
                  {usernameNote}
                </p>
              )}
            </div>

            {/* Display Name */}
            <div>
              <label className="mb-1.5 block text-xs font-extrabold text-[#1e2330] dark:text-zinc-200">
                Ismingiz
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <input
                  type="text"
                  required
                  maxLength={60}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Masalan: Aziz Karimov"
                  autoComplete="name"
                  className="h-12 w-full rounded-2xl border border-black/[0.1] bg-[#f7f7f5] pl-10 pr-4 text-sm font-semibold text-[#1e2330] outline-none focus:border-[#254f1a] focus:bg-white dark:border-white/[0.12] dark:bg-zinc-800/80 dark:text-white dark:focus:border-[#d2e823]"
                />
              </div>
            </div>

            {/* Email */}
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

            {/* Password */}
            <div>
              <label className="mb-1.5 block text-xs font-extrabold text-[#1e2330] dark:text-zinc-200">
                Parol (kamida 6 ta belgi)
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="new-password"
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
              disabled={submitting || usernameState === "checking"}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#254f1a] text-sm font-extrabold text-[#d2e823] shadow-sm transition-transform hover:scale-[1.01] active:scale-[0.99] disabled:opacity-55 dark:bg-[#d2e823] dark:text-[#1e2330] cursor-pointer"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <span>Ro&apos;yxatdan o&apos;tish</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>
        </div>
      ) : (
        <div className="flex justify-center rounded-[2rem] border border-black/[0.06] bg-white p-2 shadow-soft dark:border-white/[0.08] dark:bg-zinc-900">
          <SignUp
            appearance={{
              variables: {
                colorPrimary: "#254f1a",
                borderRadius: "1rem",
              },
            }}
            initialValues={initialUsername ? { username: initialUsername } : undefined}
            routing="path"
            path="/sign-up"
            signInUrl="/sign-in"
            fallbackRedirectUrl="/dashboard"
          />
        </div>
      )}
    </div>
  );
}
