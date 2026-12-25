"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Globe } from "lucide-react";
import { LOCALE_LIST, useI18n, type LocaleCode } from "@/lib/i18n";

interface LanguageSwitcherProps {
  compact?: boolean;
  align?: "left" | "right";
  className?: string;
}

export function LanguageSwitcher({
  compact = false,
  align = "right",
  className = "",
}: LanguageSwitcherProps) {
  const { locale, meta, setLocale, t } = useI18n();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const handleSelect = (code: LocaleCode) => {
    setLocale(code);
    setOpen(false);
  };

  if (compact) {
    return (
      <div className={`w-full ${className}`}>
        <div className="mb-2 flex items-center gap-1.5 px-1 text-[10px] font-medium uppercase tracking-wider text-fgMuted">
          <Globe className="h-3.5 w-3.5" />
          <span>{t("common.language")}</span>
          <span className="ms-auto font-mono text-[10px] normal-case text-fgSecondary">
            {meta.nativeName}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {LOCALE_LIST.map((item) => {
            const active = item.code === locale;
            return (
              <button
                key={item.code}
                type="button"
                onClick={() => handleSelect(item.code)}
                className={`flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-start text-xs transition ${
                  active
                    ? "bg-cta text-ctaFg"
                    : "bg-inset text-fgSecondary hover:bg-elevated hover:text-fg"
                }`}
              >
                <span className="min-w-0">
                  <span className="block truncate font-medium">{item.nativeName}</span>
                  <span
                    className={`block truncate text-[10px] ${
                      active ? "opacity-75" : "text-fgMuted"
                    }`}
                  >
                    {item.countries}
                  </span>
                </span>
                {active && <Check className="h-3.5 w-3.5 shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={t("common.language")}
        title={`${t("common.language")}: ${meta.nativeName} (${meta.countries})`}
        className="inline-flex h-9 items-center gap-1.5 rounded-full bg-surface/85 px-2.5 text-xs font-medium text-fgSecondary transition hover:bg-elevated hover:text-fg"
      >
        <Globe className="h-3.5 w-3.5 shrink-0" />
        <span className="font-mono text-[11px] uppercase tracking-wide">{locale}</span>
        <ChevronDown
          className={`h-3 w-3 shrink-0 opacity-70 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={t("common.language")}
          className={`absolute top-full z-[80] mt-2 w-64 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl bg-surface shadow-2xl ring-1 ring-fg/10 ${
            align === "left" ? "start-0" : "end-0"
          }`}
        >
          <div className="bg-inset/60 px-3.5 py-2.5">
            <p className="text-[10px] font-medium uppercase tracking-wider text-fgMuted">
              {t("common.language")} · 16 {meta.code === "ar" ? "دولة" : "Countries"}
            </p>
          </div>
          <div className="max-h-72 overflow-y-auto p-1.5">
            {LOCALE_LIST.map((item) => {
              const active = item.code === locale;
              return (
                <button
                  key={item.code}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => handleSelect(item.code)}
                  className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-start transition ${
                    active
                      ? "bg-elevated text-fg"
                      : "text-fgSecondary hover:bg-inset hover:text-fg"
                  }`}
                >
                  <span className="min-w-0">
                    <span className="flex items-center gap-2">
                      <span className="truncate text-[13px] font-medium">{item.nativeName}</span>
                      {item.dir === "rtl" && (
                        <span className="rounded bg-inset px-1 py-0.5 font-mono text-[9px] uppercase text-fgMuted">
                          RTL
                        </span>
                      )}
                    </span>
                    <span className="block truncate text-[10px] text-fgMuted">
                      {item.englishName} · {item.countries}
                    </span>
                  </span>
                  {active && <Check className="h-3.5 w-3.5 shrink-0 text-fg" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
