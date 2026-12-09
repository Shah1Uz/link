"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Contact2,
  Download,
  ExternalLink,
  Loader2,
  Mail,
  Phone,
  QrCode,
  Save,
  Sparkles,
  Trash2,
  UserCheck,
  Wifi,
} from "lucide-react";
import { DashboardHeader } from "@/components/layout/dashboard-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  ContactDropOverlay,
  type ReceivedExchangeContact,
} from "@/components/profile/contact-drop-overlay";
import { toast } from "sonner";

interface ContactDropProfileInfo {
  id: string;
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
  bio: string | null;
  category: string;
  contactDropEnabled: boolean;
  contactDropPhone: string | null;
  contactDropEmail: string | null;
  contactDropRole: string | null;
}

export default function ContactDropDashboardPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [profileInfo, setProfileInfo] = useState<ContactDropProfileInfo | null>(null);
  const [enabled, setEnabled] = useState(true);
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("");

  const [exchanges, setExchanges] = useState<ReceivedExchangeContact[]>([]);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Full-screen NameDrop Overlay states
  const [hostOverlayOpen, setHostOverlayOpen] = useState(false);
  const [demoOverlayOpen, setDemoOverlayOpen] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/contact-drop", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (data.profile) {
        setProfileInfo(data.profile);
        setEnabled(data.profile.contactDropEnabled !== false);
        setPhone(data.profile.contactDropPhone || "");
        setEmail(data.profile.contactDropEmail || "");
        setRole(data.profile.contactDropRole || "");
      }
      setExchanges(Array.isArray(data.exchanges) ? data.exchanges : []);
    } catch (err) {
      console.error("Failed to load Contact Drop:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/contact-drop", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contactDropEnabled: enabled,
          contactDropPhone: phone.trim() || null,
          contactDropEmail: email.trim() || null,
          contactDropRole: role.trim() || null,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(json.error || "Saqlab bo'lmadi");
        return;
      }
      toast.success("Contact Drop sozlamalari saqlandi!");
      await loadData();
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteContact = async (id: string) => {
    setDeletingId(id);
    try {
      const res = await fetch(`/api/contact-drop/exchange/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        toast.error("O'chirib bo'lmadi");
        return;
      }
      setExchanges((prev) => prev.filter((item) => item.id !== id));
      toast.success("Kontakt o'chirildi");
    } finally {
      setDeletingId(null);
    }
  };

  const overlayProfile = {
    username: profileInfo?.username || "creator",
    displayName: profileInfo?.displayName || profileInfo?.username || "BioSpace Creator",
    avatarUrl: profileInfo?.avatarUrl || null,
    bio: profileInfo?.bio || null,
    contactDropPhone: phone.trim() || null,
    contactDropEmail: email.trim() || null,
    contactDropRole: role.trim() || null,
  };

  return (
    <div className="min-h-screen w-full pb-20">
      <DashboardHeader
        title="Contact Drop (Share Your Contact)"
        description="iPhone NameDrop uslubida iPhone, Android va kompyuter o'rtasida 2 tomonlama kontakt va BioSpace almashish."
        action={
          <button
            type="button"
            onClick={() => setHostOverlayOpen(true)}
            className="inline-flex items-center gap-2 rounded-full bg-[#09090b] px-4 py-2 text-xs font-extrabold text-white shadow-sm transition-transform hover:scale-[1.02] dark:bg-white dark:text-[#09090b] cursor-pointer"
          >
            <Wifi className="h-3.5 w-3.5 text-sky-400" />
            <span>Contact Drop boshlash</span>
          </button>
        }
      />

      <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6">
        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="h-6 w-6 animate-spin text-[#254f1a] dark:text-[#d2e823]" />
          </div>
        ) : (
          <>
            {/* Hero NameDrop Launcher Card */}
            <div className="relative overflow-hidden rounded-[28px] bg-[#0b0e17] p-6 text-white shadow-xl sm:p-7">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-sky-500/30 blur-[70px]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-16 left-10 h-48 w-64 rounded-full bg-amber-400/20 blur-[80px]"
              />

              <div className="relative z-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
                <div className="space-y-2 max-w-lg">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/30 bg-sky-500/15 px-3 py-1 text-[10.5px] font-black uppercase tracking-wider text-sky-300">
                    <Sparkles className="h-3 w-3" />
                    iPhone + Android + Web
                  </span>
                  <h2 className="font-heading text-2xl font-black tracking-tight">
                    2 tomonlama jonli kontakt almashish
                  </h2>
                  <p className="text-xs leading-relaxed text-white/75">
                    QR kod yoki 4 xonali Drop kodi orqali boshqa telefon bilan ulaning: sizning to&apos;liq BioSpace va kontakt kartangiz (`.vcf`) ularga, ularning ma&apos;lumotlari esa bir zumda sizga o&apos;tadi!
                  </p>
                </div>

                <div className="flex flex-wrap gap-2.5 sm:flex-col">
                  <button
                    type="button"
                    onClick={() => setHostOverlayOpen(true)}
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-extrabold text-[#09090b] shadow-lg transition-transform hover:scale-[1.02] cursor-pointer"
                  >
                    <QrCode className="h-4 w-4" />
                    <span>Jonli Drop (QR + Kod)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDemoOverlayOpen(true)}
                    className="inline-flex items-center justify-center gap-2 rounded-full border border-white/20 bg-white/10 px-5 py-2.5 text-xs font-bold text-white backdrop-blur-md hover:bg-white/15 cursor-pointer"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                    <span>Animatsiyani ko&apos;rish</span>
                  </button>
                  {profileInfo?.username && (
                    <a
                      href={`/api/vcard/${encodeURIComponent(profileInfo.username)}`}
                      className="inline-flex items-center justify-center gap-2 rounded-full border border-white/15 px-5 py-2 text-[11px] font-semibold text-white/80 hover:bg-white/10"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Mening .vcf kartam</span>
                    </a>
                  )}
                </div>
              </div>
            </div>

            {/* Settings Card */}
            <Card className="rounded-3xl border border-black/[0.07] p-6 dark:border-white/[0.08]">
              <form onSubmit={handleSaveSettings} className="space-y-4">
                <div className="flex items-center justify-between gap-4 border-b border-black/[0.06] pb-4 dark:border-white/[0.07]">
                  <div>
                    <h3 className="font-heading text-base font-black text-foreground">
                      Kontakt Karta Sozlamalari
                    </h3>
                    <p className="text-xs text-text-secondary">
                      Foydalanuvchilar kontaktingizni telefonga saqlaganda ko&apos;rinadigan ma&apos;lumotlar.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-text-secondary">
                      {enabled ? "Yoqilgan" : "O'chirilgan"}
                    </span>
                    <Switch checked={enabled} onCheckedChange={setEnabled} />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <Label className="mb-1.5 block text-xs font-bold">
                      Lavozim / Yo&apos;nalish
                    </Label>
                    <Input
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                      placeholder="Founder · Creator"
                      className="rounded-xl"
                    />
                  </div>
                  <div>
                    <Label className="mb-1.5 block text-xs font-bold">
                      Telefon raqam (ixtiyoriy)
                    </Label>
                    <Input
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+998 90 123 45 67"
                      className="rounded-xl"
                    />
                  </div>
                  <div>
                    <Label className="mb-1.5 block text-xs font-bold">
                      Ochiq Email (ixtiyoriy)
                    </Label>
                    <Input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="hello@domain.com"
                      className="rounded-xl"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-1">
                  <Button
                    type="submit"
                    disabled={saving}
                    className="gap-2 rounded-full bg-[#254f1a] px-5 text-xs font-extrabold text-[#d2e823] hover:bg-[#1e4015] dark:bg-[#d2e823] dark:text-[#1e2330]"
                  >
                    {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                    <span>Saqlash</span>
                  </Button>
                </div>
              </form>
            </Card>

            {/* Received / Exchanged Contacts Inbox */}
            <Card className="rounded-3xl border border-black/[0.07] p-6 dark:border-white/[0.08]">
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <UserCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  <h3 className="font-heading text-base font-black text-foreground">
                    Almashilgan Kontaktlar ({exchanges.length})
                  </h3>
                </div>
              </div>

              {exchanges.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-black/[0.1] py-12 text-center dark:border-white/[0.1]">
                  <Contact2 className="mx-auto h-8 w-8 text-zinc-400" />
                  <p className="mt-2 text-sm font-bold text-foreground">
                    Hali almashilgan kontaktlar yo&apos;q
                  </p>
                  <p className="mx-auto mt-1 max-w-xs text-xs text-text-secondary">
                    &quot;Jonli Drop&quot; tugmasini bosing yoki profilingizdagi &quot;Share Contact&quot; orqali boshqalar bilan kontakt almashing.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {exchanges.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-black/[0.06] bg-surface/40 p-4 dark:border-white/[0.07]"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-sky-500 to-indigo-600 text-sm font-black text-white">
                          {item.senderAvatarUrl ? (
                            <img
                              src={item.senderAvatarUrl}
                              alt={item.senderName}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            item.senderName.slice(0, 1).toUpperCase()
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="truncate text-sm font-extrabold text-foreground">
                              {item.senderName}
                            </p>
                            {item.senderUsername && (
                              <span className="rounded-full bg-sky-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-sky-600 dark:text-sky-300">
                                @{item.senderUsername}
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11.5px] text-text-secondary">
                            {item.senderPhone && (
                              <span className="inline-flex items-center gap-1">
                                <Phone className="h-3 w-3" />
                                {item.senderPhone}
                              </span>
                            )}
                            {item.senderEmail && (
                              <span className="inline-flex items-center gap-1">
                                <Mail className="h-3 w-3" />
                                {item.senderEmail}
                              </span>
                            )}
                            {item.senderTelegram && (
                              <span>TG: @{item.senderTelegram.replace(/^@/, "")}</span>
                            )}
                            {item.senderInstagram && (
                              <span>IG: @{item.senderInstagram.replace(/^@/, "")}</span>
                            )}
                          </div>
                          {item.note && (
                            <p className="mt-1 text-[11px] italic text-text-secondary">
                              &ldquo;{item.note}&rdquo;
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {item.senderBioUrl && (
                          <a
                            href={item.senderBioUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-full border border-black/[0.08] px-3 py-1.5 text-xs font-bold text-foreground hover:bg-black/[0.04] dark:border-white/[0.1] dark:hover:bg-white/[0.06]"
                          >
                            <span>BioSpace</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                        <a
                          href={`/api/vcard/exchange/${encodeURIComponent(item.id)}`}
                          className="inline-flex items-center gap-1 rounded-full bg-[#09090b] px-3.5 py-1.5 text-xs font-extrabold text-white hover:opacity-90 dark:bg-white dark:text-[#09090b]"
                        >
                          <Download className="h-3 w-3" />
                          <span>.vcf</span>
                        </a>
                        <button
                          type="button"
                          disabled={deletingId === item.id}
                          onClick={() => handleDeleteContact(item.id)}
                          className="flex h-8 w-8 items-center justify-center rounded-full text-zinc-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-400 cursor-pointer"
                          aria-label="O'chirish"
                        >
                          {deletingId === item.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </>
        )}
      </div>

      {/* Live Host Mode (QR + 4-digit code + instant NameDrop receive) */}
      <ContactDropOverlay
        open={hostOverlayOpen}
        onClose={() => setHostOverlayOpen(false)}
        mode="host"
        profile={overlayProfile}
        onContactReceived={(newContact) => {
          setExchanges((prev) => [newContact, ...prev]);
        }}
      />

      {/* Interactive Visitor Demo Mode */}
      <ContactDropOverlay
        open={demoOverlayOpen}
        onClose={() => setDemoOverlayOpen(false)}
        mode="visitor"
        profile={overlayProfile}
      />
    </div>
  );
}
