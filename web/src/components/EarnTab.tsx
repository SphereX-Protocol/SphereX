"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  Award,
  Clock,
  Lock,
  ShieldCheck,
  Trophy,
  Users,
} from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useSphereStore } from "@/lib/sphereStore";
import {
  OPPORTUNITY_CATEGORIES,
  daysUntil,
  fmtNumber,
  fmtUsd,
  type AssetSymbol,
  type ComplianceTier,
  type OpportunityCategory,
  type OpportunityKind,
} from "@/lib/types";
import { useWallet } from "./WalletContext";

export function EarnTab() {
  const { opportunities, getProfileByAddress } = useSphereStore();
  const { address } = useWallet();
  const { t } = useI18n();

  const [kindFilter, setKindFilter] = useState<"all" | OpportunityKind>("all");
  const [categoryFilter, setCategoryFilter] = useState<"all" | OpportunityCategory>("all");
  const [assetFilter, setAssetFilter] = useState<"all" | AssetSymbol>("all");
  const [tierFilter, setTierFilter] = useState<"all" | ComplianceTier>("all");
  const [shariahOnly, setShariahOnly] = useState(false);

  const profile = getProfileByAddress(address);
  const shariahCount = useMemo(
    () => opportunities.filter((o) => Boolean(o.shariahCompliant)).length,
    [opportunities]
  );

  const filtered = useMemo(() => {
    return opportunities.filter((o) => {
      if (kindFilter !== "all" && o.kind !== kindFilter) return false;
      if (categoryFilter !== "all" && o.category !== categoryFilter) return false;
      if (assetFilter !== "all" && o.assetSymbol !== assetFilter) return false;
      if (tierFilter !== "all" && o.minTier !== tierFilter) return false;
      if (shariahOnly && !o.shariahCompliant) return false;
      return true;
    });
  }, [opportunities, kindFilter, categoryFilter, assetFilter, tierFilter, shariahOnly]);

  const totalOpenPoolUsd = useMemo(
    () =>
      opportunities
        .filter((o) => o.status === "open")
        .reduce((acc, o) => acc + o.usdEquivalent, 0),
    [opportunities]
  );

  return (
    <div className="space-y-6">
      {/* Top Banner Strip */}
      <div className="flex flex-col justify-between gap-4 rounded-3xl bg-surface p-6 sm:flex-row sm:items-center sm:p-8">
        <div>
          <span className="rounded-full bg-inset px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-wider text-fgSecondary">
            {t("earn.eyebrow")}
          </span>
          <h1 className="mt-3 text-2xl font-semibold tracking-tight text-fg sm:text-3xl">
            {t("earn.title")}
          </h1>
          <p className="mt-1.5 max-w-xl text-xs text-fgSecondary sm:text-sm">
            {t("earn.subtitle")}
          </p>
        </div>
        <div className="shrink-0 rounded-2xl bg-inset px-5 py-4 text-left sm:text-right">
          <div className="text-[10px] font-medium uppercase tracking-wider text-fgMuted">
            {t("earn.activePools")}
          </div>
          <div className="mt-1 font-mono text-2xl font-semibold text-success tabular-nums">
            {fmtUsd(totalOpenPoolUsd)}
          </div>
          <div className="text-[11px] text-fgMuted">
            {opportunities.filter((o) => o.status === "open").length} {t("earn.openListings")}
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-3">
        <div className="flex flex-nowrap items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 sm:flex-wrap sm:overflow-visible sm:pb-0">
          {(["all", "hackathon", "bounty", "grant"] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setKindFilter(k)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium capitalize transition ${
                kindFilter === k
                  ? "bg-cta text-ctaFg"
                  : "bg-surface text-fgSecondary hover:bg-elevated hover:text-fg"
              }`}
            >
              {k === "all"
                ? t("earn.allTracks")
                : k === "bounty"
                  ? t("earn.bounties")
                  : k === "hackathon"
                    ? t("earn.hackathons")
                    : t("earn.grants")}
            </button>
          ))}
        </div>

        <div className="flex flex-nowrap items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 sm:flex-wrap sm:overflow-visible sm:pb-0">
          {(["all", "MYRC", "TEIZA", "USDC"] as const).map((a) => (
            <button
              key={a}
              type="button"
              onClick={() => setAssetFilter(a)}
              className={`shrink-0 rounded-full px-3 py-1.5 font-mono text-[11px] font-medium transition ${
                assetFilter === a
                  ? "bg-elevated text-fg"
                  : "bg-surface text-fgMuted hover:text-fg"
              }`}
            >
              {a === "all" ? t("earn.allAssets") : a}
            </button>
          ))}
          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as "all" | OpportunityCategory)}
            className="shrink-0 rounded-full bg-surface px-3 py-1.5 text-xs text-fgSecondary outline-none hover:bg-elevated"
          >
            <option value="all">{t("earn.allCategories")}</option>
            {OPPORTUNITY_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by identity tier"
            value={tierFilter}
            onChange={(e) =>
              setTierFilter(
                e.target.value === "all" ? "all" : (Number(e.target.value) as ComplianceTier)
              )
            }
            className="shrink-0 rounded-full bg-surface px-3 py-1.5 text-xs text-fgSecondary outline-none hover:bg-elevated"
          >
            <option value="all">{t("earn.allTiers")}</option>
            <option value="0">Tier 0 Open</option>
            <option value="1">Tier 1 SSDID</option>
            <option value="2">Tier 2 SOVRA</option>
          </select>
          <button
            type="button"
            onClick={() => setShariahOnly((prev) => !prev)}
            className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-medium transition ${
              shariahOnly
                ? "bg-cta text-ctaFg"
                : "bg-surface text-fgMuted hover:text-fg"
            }`}
          >
            Shariah / Ju&apos;alah ({shariahCount})
          </button>
        </div>
      </div>

      {/* Listings Feed: clicks route directly to /earn/[id] */}
      <div className="space-y-2.5">
        {filtered.length === 0 ? (
          <div className="rounded-2xl bg-surface px-6 py-14 text-center text-xs text-fgMuted">
            {t("earn.noListings")}
          </div>
        ) : (
          filtered.map((o) => {
            const eligible = !profile ? o.minTier === 0 : profile.tier >= o.minTier;
            return (
              <Link
                key={o.id}
                href={`/earn/${o.id}`}
                className="flex w-full flex-col gap-3 rounded-2xl bg-surface p-4 text-left transition hover:bg-elevated sm:flex-row sm:items-center sm:justify-between sm:p-5"
              >
                <div className="flex min-w-0 items-start gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-inset text-fg">
                    {o.kind === "hackathon" ? (
                      <Trophy className="h-4 w-4" />
                    ) : o.kind === "grant" ? (
                      <ShieldCheck className="h-4 w-4" />
                    ) : (
                      <Award className="h-4 w-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="line-clamp-2 text-sm font-semibold text-fg sm:truncate">
                        {o.title}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 font-mono text-[9px] font-medium uppercase ${
                          o.status === "open" ? "text-success" : "bg-inset text-fgMuted"
                        }`}
                        style={
                          o.status === "open"
                            ? { backgroundColor: "var(--success-bg)" }
                            : undefined
                        }
                      >
                        {o.status}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-fgMuted">
                      <span className="text-fgSecondary">{o.sponsorName}</span>
                      <span className="capitalize">{o.kind}</span>
                      <span>{o.category}</span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3 w-3" />
                        {o.submissions.length} {t("earn.submissions")}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {daysUntil(o.deadline) > 0 ? `${daysUntil(o.deadline)}${t("earn.daysLeft")}` : t("earn.ended")}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center justify-between gap-4 sm:flex-col sm:items-end sm:gap-1">
                  <div className="flex items-center gap-2 font-mono text-base font-semibold text-fg tabular-nums">
                    <span>
                      {fmtNumber(o.totalBudget)}{" "}
                      <span className="text-xs font-medium text-fgSecondary">{o.assetSymbol}</span>
                    </span>
                    <ArrowRight className="hidden h-3.5 w-3.5 text-fgMuted sm:inline" />
                  </div>
                  <div className="flex items-center gap-1.5">
                    {o.minTier > 0 && (
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[9px] font-medium uppercase ${
                          eligible ? "text-success" : "bg-inset text-fgMuted"
                        }`}
                        style={eligible ? { backgroundColor: "var(--success-bg)" } : undefined}
                      >
                        <Lock className="h-2.5 w-2.5" />
                        Tier {o.minTier}+
                      </span>
                    )}
                    <span
                      className={`rounded-full px-2 py-0.5 font-mono text-[9px] uppercase ${
                        o.shariahCompliant ? "text-success" : "bg-inset text-fgMuted"
                      }`}
                      style={
                        o.shariahCompliant ? { backgroundColor: "var(--success-bg)" } : undefined
                      }
                    >
                      {o.shariahCompliant ? "Shariah · Ju'alah" : "0% Yield Escrow"}
                    </span>
                  </div>
                </div>
              </Link>
            );
          })
        )}
      </div>
    </div>
  );
}
