"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowRight, Award, Search, Trophy, User, X } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useSphereStore } from "@/lib/sphereStore";
import { TIER_META, fmtNumber } from "@/lib/types";

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onSelectOpportunity: (id: string) => void;
  onSelectBuilder: (handle: string) => void;
}

interface PaletteItem {
  id: string;
  section: "Opportunities" | "Builders";
  title: string;
  subtitle: string;
  meta: string;
  kind: "opp" | "builder";
  iconType: "bounty" | "hackathon" | "grant" | "builder";
}

export function CommandPalette({
  open,
  onClose,
  onSelectOpportunity,
  onSelectBuilder,
}: CommandPaletteProps) {
  const { opportunities, builders } = useSphereStore();
  const { t } = useI18n();
  const [mounted, setMounted] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) {
      setQuery("");
      setActiveIndex(0);
      return;
    }
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const t = setTimeout(() => inputRef.current?.focus(), 20);
    return () => {
      document.body.style.overflow = prev;
      clearTimeout(t);
    };
  }, [open]);

  const items = useMemo<PaletteItem[]>(() => {
    const q = query.trim().toLowerCase();
    const out: PaletteItem[] = [];

    for (const o of opportunities) {
      if (
        !q ||
        o.title.toLowerCase().includes(q) ||
        o.sponsorName.toLowerCase().includes(q) ||
        o.kind.toLowerCase().includes(q) ||
        o.assetSymbol.toLowerCase().includes(q)
      ) {
        out.push({
          id: o.id,
          section: "Opportunities",
          title: o.title,
          subtitle: `${o.sponsorName} · ${o.kind.toUpperCase()}`,
          meta: `${fmtNumber(o.totalBudget)} ${o.assetSymbol}`,
          kind: "opp",
          iconType: o.kind,
        });
      }
    }

    for (const b of builders) {
      if (
        !q ||
        b.handle.toLowerCase().includes(q) ||
        b.displayName.toLowerCase().includes(q) ||
        b.skills.some((s) => s.toLowerCase().includes(q))
      ) {
        out.push({
          id: b.handle,
          section: "Builders",
          title: `${b.handle}.teiza`,
          subtitle: `${b.displayName} · ${TIER_META[b.tier].short}`,
          meta: `${b.credentials.length} badges`,
          kind: "builder",
          iconType: "builder",
        });
      }
    }

    return out.slice(0, 14);
  }, [opportunities, builders, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex((i) => Math.min(Math.max(0, items.length - 1), i + 1));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex((i) => Math.max(0, i - 1));
      } else if (e.key === "Enter" && items[activeIndex]) {
        e.preventDefault();
        const chosen = items[activeIndex];
        if (chosen.kind === "opp") onSelectOpportunity(chosen.id);
        else onSelectBuilder(chosen.id);
        onClose();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, items, activeIndex, onClose, onSelectOpportunity, onSelectBuilder]);

  if (!mounted || !open) return null;

  let lastSection = "";

  return createPortal(
    <div
      className="fixed inset-0 z-[110] flex items-start justify-center bg-black/60 px-3 pt-14 backdrop-blur-sm sm:pt-24"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="flex max-h-[82dvh] w-full max-w-lg flex-col overflow-hidden rounded-3xl bg-surface shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 bg-inset px-4 py-3.5">
          <Search className="h-4 w-4 shrink-0 text-fgMuted" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("nav.searchPlaceholder")}
            className="min-w-0 flex-1 bg-transparent text-sm text-fg placeholder:text-fgMuted outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="rounded-lg p-1 text-fgMuted hover:text-fg"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-surface px-2 py-1 font-mono text-[10px] text-fgMuted hover:text-fg"
          >
            ESC
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-2.5">
          {items.length === 0 ? (
            <div className="py-12 text-center text-xs text-fgMuted">
              No matches for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            <div className="space-y-1">
              {items.map((item, idx) => {
                const showHeader = item.section !== lastSection;
                lastSection = item.section;
                const active = idx === activeIndex;
                return (
                  <div key={`${item.kind}-${item.id}`}>
                    {showHeader && (
                      <div className="px-3 pb-1 pt-2.5 text-[10px] font-medium uppercase tracking-wider text-fgMuted">
                        {item.section}
                      </div>
                    )}
                    <button
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => {
                        if (item.kind === "opp") onSelectOpportunity(item.id);
                        else onSelectBuilder(item.id);
                        onClose();
                      }}
                      className={`flex w-full items-center justify-between gap-2.5 rounded-2xl px-3 py-2.5 text-left transition ${
                        active ? "bg-elevated" : "hover:bg-inset"
                      }`}
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-2.5">
                        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-inset text-fgSecondary">
                          {item.iconType === "hackathon" ? (
                            <Trophy className="h-3.5 w-3.5" />
                          ) : item.iconType === "builder" ? (
                            <User className="h-3.5 w-3.5" />
                          ) : (
                            <Award className="h-3.5 w-3.5" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="truncate text-xs font-semibold text-fg">{item.title}</div>
                          <div className="truncate text-[10px] text-fgMuted">{item.subtitle}</div>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <span className="font-mono text-xs font-medium text-fgSecondary tabular-nums">
                          {item.meta}
                        </span>
                        <ArrowRight className="hidden h-3 w-3 text-fgMuted sm:block" />
                      </div>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="hidden items-center justify-between bg-inset px-4 py-2 text-[10px] text-fgMuted sm:flex">
          <span>Use ↑↓ to navigate · Enter to open</span>
          <span className="font-mono">⌘K or /</span>
        </div>
      </div>
    </div>,
    document.body
  );
}
