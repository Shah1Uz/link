"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Check,
  ChevronDown,
  ChevronUp,
  EyeOff,
  Globe,
  Languages,
  MousePointerClick,
  Pencil,
  X,
  Zap,
} from "lucide-react";
import {
  LINK_RULE_COUNTRIES,
  LINK_RULE_LANGUAGES,
  LINK_RULE_PLATFORMS,
  type LinkRule,
  type LinkRuleAction,
  type LinkRuleConditionType,
  type LinkRuleOperator,
} from "@/lib/message-me";

interface MessageMeRuleModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultTitle: string;
  isPro: boolean;
  onSaveRule: (rule: LinkRule) => Promise<void> | void;
}

const CONDITION_META: Array<{
  id: LinkRuleConditionType;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: "location",
    label: "Location",
    desc: "The country they are in",
    icon: Globe,
  },
  {
    id: "platform",
    label: "Platform",
    desc: "The website they come from",
    icon: MousePointerClick,
  },
  {
    id: "language",
    label: "Language",
    desc: "The language of their browser",
    icon: Languages,
  },
];

export function MessageMeRuleModal({
  isOpen,
  onClose,
  defaultTitle,
  isPro,
  onSaveRule,
}: MessageMeRuleModalProps) {
  const [conditionType, setConditionType] =
    useState<LinkRuleConditionType>("platform");
  const [operator, setOperator] = useState<LinkRuleOperator>("is");
  const [selectedValues, setSelectedValues] = useState<string[]>([]);
  const [action, setAction] = useState<LinkRuleAction>("change_title");
  const [alternativeTitle, setAlternativeTitle] = useState(
    defaultTitle || "Message me"
  );

  const [openDropdown, setOpenDropdown] = useState<
    null | "condition" | "operator" | "values" | "action"
  >(null);
  const [isSaving, setIsSaving] = useState(false);

  if (!isOpen) return null;

  const activeCondition =
    CONDITION_META.find((c) => c.id === conditionType) || CONDITION_META[0];
  const ActiveConditionIcon = activeCondition.icon;

  const valueOptions: Array<{
    id: string;
    label: string;
    color?: string;
    short?: string;
  }> =
    conditionType === "platform"
      ? [...LINK_RULE_PLATFORMS]
      : conditionType === "location"
        ? [...LINK_RULE_COUNTRIES]
        : [...LINK_RULE_LANGUAGES];

  const toggleValue = (id: string) => {
    setSelectedValues((prev) =>
      prev.includes(id) ? prev.filter((v) => v !== id) : [...prev, id]
    );
  };

  const canApply =
    selectedValues.length > 0 &&
    (action === "hide" || alternativeTitle.trim().length > 0);

  const handleApply = async () => {
    if (!canApply || !isPro) return;
    setIsSaving(true);
    try {
      await onSaveRule({
        id: `rule_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        conditionType,
        operator,
        values: selectedValues,
        action,
        alternativeTitle:
          action === "change_title" ? alternativeTitle.trim() : undefined,
      });
      setSelectedValues([]);
      setOpenDropdown(null);
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Add link rule"
      onClick={onClose}
      className="fixed inset-0 z-[95] flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs animate-in fade-in duration-150"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-[490px] rounded-[28px] bg-white p-6 text-zinc-950 shadow-2xl sm:p-7"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-heading text-[22px] font-black tracking-[-0.025em] text-zinc-950">
              Add link rule
            </h3>
            <p className="mt-1 text-[13px] leading-relaxed text-zinc-500">
              Change the visibility or details based on who is visiting your page.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-950"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Rule Builder Card */}
        <div className="mt-5 rounded-[22px] border border-zinc-200/80 bg-[#f9f9f8]">
          {/* IF Section */}
          <div className="space-y-2.5 p-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="w-8 text-[13px] font-bold text-zinc-900">If</span>

              {/* Condition Type Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() =>
                    setOpenDropdown(
                      openDropdown === "condition" ? null : "condition"
                    )
                  }
                  className="inline-flex h-10 items-center gap-2 rounded-full border border-zinc-200 bg-white px-3.5 text-[13px] font-semibold text-zinc-900 shadow-2xs transition-colors hover:border-zinc-300"
                >
                  <ActiveConditionIcon className="h-4 w-4 text-zinc-700" />
                  <span>{activeCondition.label}</span>
                  {openDropdown === "condition" ? (
                    <ChevronUp className="h-3.5 w-3.5 text-zinc-500" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5 text-zinc-500" />
                  )}
                </button>

                {openDropdown === "condition" && (
                  <div className="absolute left-0 top-12 z-30 w-64 overflow-hidden rounded-2xl border border-zinc-200 bg-white p-1.5 shadow-xl">
                    {CONDITION_META.map((item) => {
                      const Icon = item.icon;
                      const isActive = item.id === conditionType;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setConditionType(item.id);
                            setSelectedValues([]);
                            setOpenDropdown(null);
                          }}
                          className={`flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                            isActive ? "bg-zinc-100" : "hover:bg-zinc-50"
                          }`}
                        >
                          <Icon className="mt-0.5 h-4 w-4 shrink-0 text-zinc-700" />
                          <div>
                            <p className="text-[13px] font-bold text-zinc-950">
                              {item.label}
                            </p>
                            <p className="text-[11px] text-zinc-500">
                              {item.desc}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Operator Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() =>
                    setOpenDropdown(
                      openDropdown === "operator" ? null : "operator"
                    )
                  }
                  className="inline-flex h-10 min-w-[96px] items-center justify-between gap-2 rounded-full border border-zinc-200 bg-white px-3.5 text-[13px] font-semibold text-zinc-900 shadow-2xs transition-colors hover:border-zinc-300"
                >
                  <span>{operator === "is" ? "is" : "is not"}</span>
                  <ChevronDown className="h-3.5 w-3.5 text-zinc-500" />
                </button>

                {openDropdown === "operator" && (
                  <div className="absolute left-0 top-12 z-30 w-36 overflow-hidden rounded-2xl border border-zinc-200 bg-white p-1.5 shadow-xl">
                    {(["is", "is_not"] as const).map((op) => (
                      <button
                        key={op}
                        type="button"
                        onClick={() => {
                          setOperator(op);
                          setOpenDropdown(null);
                        }}
                        className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-[13px] font-semibold ${
                          operator === op
                            ? "bg-zinc-100 text-zinc-950"
                            : "text-zinc-700 hover:bg-zinc-50"
                        }`}
                      >
                        <span>{op === "is" ? "is" : "is not"}</span>
                        {operator === op && <Check className="h-3.5 w-3.5" />}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Multi-select Value Picker */}
            <div className="relative pl-10">
              <div
                role="button"
                tabIndex={0}
                onClick={() =>
                  setOpenDropdown(openDropdown === "values" ? null : "values")
                }
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setOpenDropdown(openDropdown === "values" ? null : "values");
                  }
                }}
                className="flex min-h-10 cursor-pointer flex-wrap items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-3 py-1.5 text-[13px] shadow-2xs transition-colors hover:border-zinc-300"
              >
                {selectedValues.length === 0 ? (
                  <span className="pl-1 text-zinc-400">
                    {conditionType === "platform"
                      ? "Select platforms"
                      : conditionType === "location"
                        ? "Select countries"
                        : "Select languages"}
                  </span>
                ) : (
                  selectedValues.map((val) => {
                    const opt = valueOptions.find((o) => o.id === val);
                    return (
                      <span
                        key={val}
                        className="inline-flex items-center gap-1.5 rounded-full bg-zinc-100 px-2.5 py-0.5 text-[12px] font-semibold text-zinc-900"
                      >
                        {opt?.color && (
                          <span
                            className="inline-flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-black text-white"
                            style={{
                              backgroundColor: opt.color,
                              color: opt.id === "snapchat" ? "#111" : "#fff",
                            }}
                          >
                            {opt.short}
                          </span>
                        )}
                        <span>{opt?.label || val}</span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleValue(val);
                          }}
                          className="text-zinc-500 hover:text-zinc-950"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    );
                  })
                )}
                <ChevronDown className="ml-auto h-3.5 w-3.5 shrink-0 text-zinc-500" />
              </div>

              {openDropdown === "values" && (
                <div className="absolute left-10 top-12 z-30 max-h-64 w-64 overflow-y-auto rounded-2xl border border-zinc-200 bg-white p-2 shadow-xl">
                  <p className="px-2.5 py-1 text-[11px] font-semibold text-zinc-400">
                    {conditionType === "platform"
                      ? "All platforms"
                      : conditionType === "location"
                        ? "All countries"
                        : "All languages"}
                  </p>
                  {valueOptions.map((opt) => {
                    const checked = selectedValues.includes(opt.id);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => toggleValue(opt.id)}
                        className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[13px] font-semibold text-zinc-900 transition-colors hover:bg-zinc-50"
                      >
                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                            checked
                              ? "border-zinc-950 bg-zinc-950 text-white"
                              : "border-zinc-300 bg-white"
                          }`}
                        >
                          {checked && <Check className="h-3 w-3" />}
                        </span>
                        {opt.color && (
                          <span
                            className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[10px] font-black"
                            style={{
                              backgroundColor: opt.color,
                              color: opt.id === "snapchat" ? "#111" : "#fff",
                            }}
                          >
                            {opt.short}
                          </span>
                        )}
                        <span className="truncate">{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="h-px bg-zinc-200/80" />

          {/* THEN Section */}
          <div className="space-y-2.5 p-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="w-10 text-[13px] font-bold text-zinc-900">
                Then
              </span>

              <div className="relative">
                <button
                  type="button"
                  onClick={() =>
                    setOpenDropdown(openDropdown === "action" ? null : "action")
                  }
                  className="inline-flex h-10 items-center gap-2 rounded-full border border-zinc-200 bg-white px-3.5 text-[13px] font-semibold text-zinc-900 shadow-2xs transition-colors hover:border-zinc-300"
                >
                  {action === "hide" ? (
                    <EyeOff className="h-4 w-4 text-zinc-700" />
                  ) : (
                    <Pencil className="h-4 w-4 text-zinc-700" />
                  )}
                  <span>
                    {action === "hide" ? "Hide link" : "Change link title"}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 text-zinc-500" />
                </button>

                {openDropdown === "action" && (
                  <div className="absolute left-0 top-12 z-30 w-64 overflow-hidden rounded-2xl border border-zinc-200 bg-white p-1.5 shadow-xl">
                    <button
                      type="button"
                      onClick={() => {
                        setAction("hide");
                        setOpenDropdown(null);
                      }}
                      className={`flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                        action === "hide" ? "bg-zinc-100" : "hover:bg-zinc-50"
                      }`}
                    >
                      <EyeOff className="mt-0.5 h-4 w-4 shrink-0 text-zinc-700" />
                      <div>
                        <p className="text-[13px] font-bold text-zinc-950">
                          Hide link
                        </p>
                        <p className="text-[11px] text-zinc-500">
                          Remove from your BioSpace
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setAction("change_title");
                        setOpenDropdown(null);
                      }}
                      className={`flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                        action === "change_title"
                          ? "bg-zinc-100"
                          : "hover:bg-zinc-50"
                      }`}
                    >
                      <Pencil className="mt-0.5 h-4 w-4 shrink-0 text-zinc-700" />
                      <div>
                        <p className="text-[13px] font-bold text-zinc-950">
                          Change link title
                        </p>
                        <p className="text-[11px] text-zinc-500">
                          Alternative title
                        </p>
                      </div>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {action === "change_title" && (
              <div className="flex items-center gap-2 pl-6">
                <span className="h-5 w-4 rounded-bl-lg border-b border-l border-zinc-300" />
                <div className="relative flex-1">
                  <input
                    type="text"
                    value={alternativeTitle}
                    onChange={(e) => setAlternativeTitle(e.target.value)}
                    maxLength={80}
                    placeholder="Alternative title"
                    className="h-10 w-full rounded-full border border-zinc-200 bg-white pl-4 pr-9 text-[13px] font-medium text-zinc-950 outline-none focus:border-zinc-950"
                  />
                  <Pencil className="pointer-events-none absolute right-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer CTA */}
        <div className="mt-5">
          {isPro ? (
            <button
              type="button"
              disabled={!canApply || isSaving}
              onClick={handleApply}
              className="flex h-12 w-full items-center justify-center rounded-full bg-zinc-950 text-[14px] font-bold text-white transition-all hover:bg-zinc-800 active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-400"
            >
              {isSaving ? "Saving..." : "Apply"}
            </button>
          ) : (
            <div className="space-y-3 text-center">
              <p className="text-[12px] font-medium text-zinc-500">
                Upgrade to BioSpace PRO to save your first rule.
              </p>
              <Link
                href="/dashboard/upgrade"
                className="flex h-12 w-full items-center justify-center gap-1.5 rounded-full bg-zinc-950 text-[14px] font-bold text-white transition-all hover:bg-zinc-800 active:scale-[0.99]"
              >
                <Zap className="h-4 w-4 fill-current" />
                <span>Upgrade now</span>
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
