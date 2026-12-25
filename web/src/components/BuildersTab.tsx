"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, Award, Search, ShieldCheck } from "lucide-react";
import { useSphereStore } from "@/lib/sphereStore";
import {
  AVAILABILITY_META,
  BUILDER_CATEGORIES,
  TIER_META,
  fmtUsd,
  type BuilderCategory,
  type ComplianceTier,
} from "@/lib/types";
import { computeReputation } from "@/lib/reputation";
import { BuilderAvatar } from "./BuilderAvatar";
import { TvetBadge } from "./TvetBadge";

export function BuildersTab() {
  const { builders } = useSphereStore();
  const [query, setQuery] = useState("");
  const [tierFilter, setTierFilter] = useState<"all" | ComplianceTier>("all");
  const [categoryFilter, setCategoryFilter] = useState<"all" | BuilderCategory>("all");
  const [tvetOnly, setTvetOnly] = useState(false);

  const tvetCount = useMemo(() => builders.filter((b) => Boolean(b.tvet)).length, [builders]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const b of builders) {
      const cat = b.category || "Engineer";
      counts[cat] = (counts[cat] ?? 0) + 1;
    }
    return counts;
  }, [builders]);

  const ranked = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...builders]
      .filter((b) => {
        if (tierFilter !== "all" && b.tier !== tierFilter) return false;
        if (categoryFilter !== "all" && (b.category || "Engineer") !== categoryFilter) return false;
        if (tvetOnly && !b.tvet) return false;
        if (!q) return true;
        return (
          b.handle.toLowerCase().includes(q) ||
          b.displayName.toLowerCase().includes(q) ||
          (b.category || "").toLowerCase().includes(q) ||
          (b.tvet?.level || "").toLowerCase().includes(q) ||
          (b.tvet?.field || "").toLowerCase().includes(q) ||
          b.location.toLowerCase().includes(q) ||
          b.skills.some((s) => s.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => b.totalEarnedUsd - a.totalEarnedUsd);
  }, [builders, query, tierFilter, categoryFilter, tvetOnly]);

  return (
    <div className="space-y-6">
      <div className="rounded-3xl bg-surface p-6 sm:p-8">
        <span className="rounded-full bg-inset px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-wider text-fgSecondary">
          Verified Proof-of-Work
        </span>
        <h1 className="mt-3 text-2xl font-semibold tracking-tight text-fg sm:text-3xl">
          Builder Leaderboard &amp; Directory
        </h1>
        <p className="mt-1.5 max-w-xl text-xs text-fgSecondary sm:text-sm">
          Discover top contributors across Malaysia, Tajikistan, and the broader TEIZA ecosystem.
          Every ranking is backed by locked ERC-5192 credentials and audit receipts.
        </p>

        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 items-center gap-2 rounded-xl bg-inset px-3.5 py-2.5 sm:max-w-sm">
            <Search className="h-4 w-4 text-fgMuted" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search handle, skill, or city..."
              className="w-full bg-transparent text-xs text-fg outline-none placeholder:text-fgMuted"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(["all", 2, 1, 0] as const).map((t) => (
              <button
                key={String(t)}
                type="button"
                onClick={() => setTierFilter(t)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                  tierFilter === t
                    ? "bg-cta text-ctaFg"
                    : "bg-inset text-fgSecondary hover:bg-elevated hover:text-fg"
                }`}
              >
                {t === "all" ? "All Tiers" : TIER_META[t].short}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setTvetOnly((prev) => !prev)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                tvetOnly
                  ? "bg-cta text-ctaFg"
                  : "bg-inset text-fgSecondary hover:bg-elevated hover:text-fg"
              }`}
            >
              TVET Certified ({tvetCount})
            </button>
          </div>
        </div>

        <div className="mt-3 flex flex-nowrap gap-1.5 overflow-x-auto no-scrollbar pb-0.5 sm:flex-wrap sm:overflow-visible sm:pb-0">
          <button
            type="button"
            onClick={() => setCategoryFilter("all")}
            className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-medium transition ${
              categoryFilter === "all"
                ? "bg-elevated text-fg"
                : "bg-inset text-fgMuted hover:text-fg"
            }`}
          >
            All Categories ({builders.length})
          </button>
          {BUILDER_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-medium transition ${
                categoryFilter === cat
                  ? "bg-elevated text-fg"
                  : "bg-inset text-fgMuted hover:text-fg"
              }`}
            >
              {cat} ({categoryCounts[cat] ?? 0})
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {ranked.map((b, idx) => (
          <Link
            key={b.handle}
            href={`/u/${b.handle}`}
            className="flex flex-col justify-between rounded-2xl bg-surface p-5 transition hover:bg-elevated"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-mono text-[11px] text-fgMuted">#{idx + 1}</span>
                  <span className="rounded-md bg-inset px-2 py-0.5 text-[10px] font-medium text-fgSecondary">
                    {b.category || "Engineer"}
                  </span>
                  <TvetBadge tvet={b.tvet} compact />
                </div>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[9px] font-medium uppercase ${
                    b.tier > 0 ? "text-success" : "bg-inset text-fgMuted"
                  }`}
                  style={b.tier > 0 ? { backgroundColor: "var(--success-bg)" } : undefined}
                >
                  {b.tier > 0 && <ShieldCheck className="h-2.5 w-2.5" />}
                  {TIER_META[b.tier].short}
                </span>
              </div>

              <div className="flex items-center gap-3 mt-3">
                <BuilderAvatar
                  seed={b.handle}
                  avatarUri={b.avatarUri}
                  size="lg"
                  tier={b.tier}
                />
                <div className="min-w-0">
                  <h2 className="truncate text-base font-semibold text-fg">{b.handle}.teiza</h2>
                  <div className="truncate text-xs text-fgMuted">
                    {b.displayName} · {b.location}
                  </div>
                </div>
              </div>
              <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-fgSecondary">{b.bio}</p>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {b.skills.slice(0, 3).map((s) => (
                  <span key={s} className="rounded-md bg-inset px-2 py-0.5 text-[10px] text-fgSecondary">
                    {s}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between pt-2">
              <div>
                <div className="font-mono text-sm font-semibold text-success tabular-nums">
                  {fmtUsd(b.totalEarnedUsd)}
                </div>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] text-fgMuted">
                  <span className="inline-flex items-center gap-1">
                    <Award className="h-3 w-3" />
                    {computeReputation(b).rank} ({computeReputation(b).score})
                  </span>
                  <span>· {b.certificates?.length ?? 0} certs</span>
                  <span className="inline-flex items-center gap-1">
                    <span className={`h-1.5 w-1.5 rounded-full ${AVAILABILITY_META[b.availability || "available"].dotClass}`} />
                    {AVAILABILITY_META[b.availability || "available"].short}
                  </span>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-fgMuted" />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
