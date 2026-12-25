"use client";

import type { ReactNode } from "react";
import { BADGE_TIER_LABEL } from "@/lib/badges";
import { fmtNumber, type BadgeTier } from "@/lib/types";
import { BadgeArtwork } from "./BadgeArtwork";

interface BadgeTooltipProps {
  children: ReactNode;
  title: string;
  description: string;
  badgeCode?: string;
  tier?: BadgeTier;
  unlocked?: boolean;
  pending?: boolean;
  statusLabel: string;
  statusTone?: "success" | "pending" | "muted";
  metaLines?: string[];
  progress?: { value: number; target: number };
  align?: "center" | "left" | "right";
  className?: string;
}

export function BadgeTooltip({
  children,
  title,
  description,
  badgeCode,
  tier = "silver",
  unlocked = true,
  pending = false,
  statusLabel,
  statusTone = "success",
  metaLines = [],
  progress,
  align = "center",
  className = "",
}: BadgeTooltipProps) {
  const alignClass =
    align === "left"
      ? "left-0"
      : align === "right"
        ? "right-0"
        : "left-1/2 -translate-x-1/2";

  const pct =
    progress && progress.target > 0
      ? Math.min(100, Math.round((progress.value / progress.target) * 100))
      : null;

  return (
    <span className={`group/tip relative inline-flex ${className}`}>
      {children}
      <span
        role="tooltip"
        className={`pointer-events-none invisible absolute bottom-full z-[70] mb-2.5 w-64 rounded-2xl bg-elevated p-3.5 text-left opacity-0 shadow-2xl transition-all duration-150 group-hover/tip:visible group-hover/tip:translate-y-0 group-hover/tip:opacity-100 group-focus-within/tip:visible group-focus-within/tip:translate-y-0 group-focus-within/tip:opacity-100 translate-y-1 ${alignClass}`}
        style={{ boxShadow: "0 18px 42px rgba(0,0,0,0.45), inset 0 0 0 1px rgba(255,255,255,0.08)" }}
      >
        <span className="flex items-start gap-2.5">
          {badgeCode && (
            <BadgeArtwork
              code={badgeCode}
              tier={tier}
              unlocked={unlocked}
              pending={pending}
              size="sm"
            />
          )}
          <span className="min-w-0 flex-1">
            <span className="flex items-center justify-between gap-1.5">
              <span className="font-mono text-[9px] font-medium uppercase tracking-wider text-fgMuted">
                {BADGE_TIER_LABEL[tier]}
              </span>
              <span
                className={`rounded-full px-1.5 py-0.5 font-mono text-[9px] font-medium ${
                  statusTone === "success"
                    ? "text-success"
                    : statusTone === "pending"
                      ? "bg-inset text-fg"
                      : "bg-inset text-fgMuted"
                }`}
                style={
                  statusTone === "success"
                    ? { backgroundColor: "var(--success-bg)" }
                    : undefined
                }
              >
                {statusLabel}
              </span>
            </span>
            <span className="mt-1 block text-xs font-semibold leading-snug text-fg">
              {title}
            </span>
          </span>
        </span>

        <span className="mt-2 block text-[11px] leading-relaxed text-fgSecondary">
          {description}
        </span>

        {pct !== null && progress && (
          <span className="mt-2.5 block">
            <span className="mb-1 flex justify-between font-mono text-[9px] text-fgMuted">
              <span>Progress</span>
              <span>
                {progress.target >= 1000
                  ? `$${fmtNumber(progress.value)} / $${fmtNumber(progress.target)}`
                  : `${progress.value} / ${progress.target}`}
              </span>
            </span>
            <span className="block h-1.5 w-full overflow-hidden rounded-full bg-inset">
              <span
                className="block h-full rounded-full"
                style={{
                  width: `${pct}%`,
                  backgroundColor: unlocked ? "var(--success)" : "var(--fg-muted)",
                }}
              />
            </span>
          </span>
        )}

        {metaLines.length > 0 && (
          <span className="mt-2.5 block space-y-0.5 rounded-xl bg-inset px-2.5 py-2 font-mono text-[9px] text-fgMuted">
            {metaLines.map((line, i) => (
              <span key={i} className="block truncate">
                {line}
              </span>
            ))}
          </span>
        )}
      </span>
    </span>
  );
}
