"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowRight, Clock, ShieldCheck, X } from "lucide-react";
import { BADGE_TIER_LABEL } from "@/lib/badges";
import { useI18n } from "@/lib/i18n";
import { computeAchievements } from "@/lib/reputation";
import { useSphereStore } from "@/lib/sphereStore";
import { fmtNumber, type Achievement, type BuilderProfile } from "@/lib/types";
import { BadgeArtwork } from "./BadgeArtwork";

type FilterMode = "all" | "unlocked" | "locked" | "special" | "milestone";

interface AchievementsModalProps {
  open: boolean;
  onClose: () => void;
  profile: BuilderProfile;
  isOwner: boolean;
  onToast?: (msg: string, tone?: "success" | "info" | "danger") => void;
}

export function AchievementsModal({
  open,
  onClose,
  profile,
  isOwner,
  onToast,
}: AchievementsModalProps) {
  const { verificationClaims, submitBadgeClaim } = useSphereStore();
  const { t } = useI18n();
  const [mounted, setMounted] = useState(false);
  const [filter, setFilter] = useState<FilterMode>("all");
  const [claimingId, setClaimingId] = useState<string | null>(null);
  const [proofUrl, setProofUrl] = useState("");
  const [claimNote, setClaimNote] = useState("");

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  const achievements = useMemo(
    () => computeAchievements(profile, verificationClaims),
    [profile, verificationClaims]
  );

  const counts = useMemo(() => {
    const unlocked = achievements.filter((a) => a.unlocked).length;
    const pending = achievements.filter((a) => a.pendingClaim && !a.unlocked).length;
    const special = achievements.filter((a) => a.category === "special").length;
    const milestone = achievements.filter((a) => a.category !== "special").length;
    return { total: achievements.length, unlocked, locked: achievements.length - unlocked, pending, special, milestone };
  }, [achievements]);

  const filtered = useMemo(() => {
    if (filter === "unlocked") return achievements.filter((a) => a.unlocked);
    if (filter === "locked") return achievements.filter((a) => !a.unlocked);
    if (filter === "special") return achievements.filter((a) => a.category === "special");
    if (filter === "milestone") return achievements.filter((a) => a.category !== "special");
    return achievements;
  }, [achievements, filter]);

  function handleSubmitClaim(a: Achievement) {
    const res = submitBadgeClaim({
      address: profile.address,
      badgeId: a.id,
      proofUrl,
      note: claimNote,
    });
    if (!res.ok) {
      onToast?.(res.error || "Could not submit claim", "danger");
      return;
    }
    onToast?.(`Submitted ${a.title} for admin verification`, "success");
    setClaimingId(null);
    setProofUrl("");
    setClaimNote("");
  }

  if (!open || !mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[110] flex items-end justify-center bg-black/70 backdrop-blur-sm md:items-center md:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`All achievements for ${profile.handle}.teiza`}
      onClick={onClose}
    >
      <div
        className="flex max-h-[90dvh] w-full max-w-5xl flex-col overflow-hidden rounded-t-3xl bg-canvas shadow-2xl md:rounded-3xl"
        style={{ boxShadow: "0 24px 64px rgba(0,0,0,0.6), inset 0 0 0 1px rgba(255,255,255,0.06)" }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 bg-surface p-5 sm:p-6">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-inset px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-fgSecondary">
                {profile.handle}.teiza
              </span>
              <span
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-medium text-success"
                style={{ backgroundColor: "var(--success-bg)" }}
              >
                <ShieldCheck className="h-3 w-3" />
                {counts.unlocked} / {counts.total} Unlocked
              </span>
              {counts.pending > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-inset px-2.5 py-0.5 font-mono text-[10px] text-fg">
                  <Clock className="h-3 w-3 text-fgMuted" />
                  {counts.pending} Pending Review
                </span>
              )}
            </div>
            <h2 className="mt-2.5 text-xl font-semibold tracking-tight text-fg sm:text-2xl">
              {t("achievements.modalTitle")}
            </h2>
            <p className="mt-1 text-xs text-fgMuted">
              {t("achievements.modalSubtitle")}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close achievements modal"
            className="rounded-xl bg-inset p-2 text-fgSecondary transition hover:bg-elevated hover:text-fg"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-wrap items-center gap-1.5 bg-canvas px-5 py-3.5 sm:px-6">
          {(
            [
              { id: "all", label: `${t("achievements.filterAll")} (${counts.total})` },
              { id: "unlocked", label: `${t("achievements.filterUnlocked")} (${counts.unlocked})` },
              { id: "locked", label: `${t("achievements.filterLocked")} (${counts.locked})` },
              { id: "milestone", label: `${t("achievements.filterMilestones")} (${counts.milestone})` },
              { id: "special", label: `${t("achievements.filterSpecial")} (${counts.special})` },
            ] as Array<{ id: FilterMode; label: string }>
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                filter === tab.id
                  ? "bg-cta text-ctaFg"
                  : "bg-surface text-fgSecondary hover:bg-elevated hover:text-fg"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Grid */}
        <div className="flex-1 overflow-y-auto px-5 pb-6 pt-2 sm:px-6">
          {filtered.length === 0 ? (
            <div className="rounded-2xl bg-surface p-12 text-center text-xs text-fgMuted">
              No badges match this filter yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((a) => {
                const pct =
                  a.target > 0 ? Math.min(100, Math.round((a.progress / a.target) * 100)) : 0;
                const isClaimOpen = claimingId === a.id;

                return (
                  <div
                    key={a.id}
                    className={`flex flex-col justify-between rounded-2xl p-4 transition ${
                      a.unlocked ? "bg-surface" : "bg-surface/65"
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <BadgeArtwork
                          code={a.code}
                          tier={a.tier}
                          unlocked={a.unlocked}
                          pending={a.pendingClaim}
                          size="lg"
                        />
                        <div className="flex flex-col items-end gap-1">
                          <span className="rounded-md bg-inset px-2 py-0.5 font-mono text-[9px] font-medium uppercase tracking-wider text-fgMuted">
                            {BADGE_TIER_LABEL[a.tier]}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 font-mono text-[9px] font-medium ${
                              a.unlocked
                                ? "text-success"
                                : a.pendingClaim
                                  ? "bg-inset text-fg"
                                  : "bg-inset text-fgMuted"
                            }`}
                            style={
                              a.unlocked ? { backgroundColor: "var(--success-bg)" } : undefined
                            }
                          >
                            {a.unlocked
                              ? a.source === "admin"
                                ? "Admin Verified"
                                : "Unlocked"
                              : a.pendingClaim
                                ? "Pending Review"
                                : "Locked"}
                          </span>
                        </div>
                      </div>

                      <h3 className="mt-3.5 text-sm font-semibold text-fg">{a.title}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-fgSecondary">
                        {a.description}
                      </p>
                      {a.criteria && !a.unlocked && (
                        <p className="mt-1.5 font-mono text-[10px] text-fgMuted">
                          Criteria: {a.criteria}
                        </p>
                      )}
                      {a.unlocked && a.assignedBy && (
                        <div className="mt-2.5 rounded-xl bg-inset px-3 py-2 text-[11px] text-fgSecondary">
                          <div className="font-mono text-[9px] uppercase tracking-wider text-fgMuted">
                            Issued by {a.assignedBy}
                            {a.tokenId ? ` · #${a.tokenId}` : ""}
                          </div>
                          {a.citation && <p className="mt-1 leading-snug">{a.citation}</p>}
                        </div>
                      )}
                    </div>

                    <div className="mt-4">
                      {a.category !== "special" && (
                        <div>
                          <div className="mb-1 flex justify-between font-mono text-[9px] text-fgMuted">
                            <span>{a.code}</span>
                            <span>
                              {a.target >= 1000
                                ? `$${fmtNumber(a.progress)}/$${fmtNumber(a.target)}`
                                : `${a.progress}/${a.target}`}
                            </span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-inset">
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${pct}%`,
                                backgroundColor: a.unlocked ? "var(--success)" : "var(--fg-muted)",
                              }}
                            />
                          </div>
                        </div>
                      )}

                      {isOwner && !a.unlocked && !a.pendingClaim && a.claimable && (
                        <div className="mt-3">
                          {!isClaimOpen ? (
                            <button
                              type="button"
                              onClick={() => {
                                setClaimingId(a.id);
                                setProofUrl("");
                                setClaimNote("");
                              }}
                              className="w-full rounded-xl bg-inset py-2 text-xs font-medium text-fg transition hover:bg-elevated"
                            >
                              {t("achievements.requestVerification")}
                            </button>
                          ) : (
                            <div className="space-y-2 rounded-xl bg-inset p-3">
                              <input
                                type="url"
                                placeholder="Proof URL (GitHub, X, event link...)"
                                value={proofUrl}
                                onChange={(e) => setProofUrl(e.target.value)}
                                className="w-full rounded-lg bg-surface px-2.5 py-2 text-[11px] text-fg outline-none placeholder:text-fgMuted"
                              />
                              <textarea
                                rows={2}
                                placeholder="Short note for reviewers..."
                                value={claimNote}
                                onChange={(e) => setClaimNote(e.target.value)}
                                className="w-full rounded-lg bg-surface px-2.5 py-2 text-[11px] text-fg outline-none placeholder:text-fgMuted"
                              />
                              <div className="flex gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleSubmitClaim(a)}
                                  className="flex-1 rounded-lg bg-cta py-1.5 text-[11px] font-medium text-ctaFg hover:bg-ctaHover"
                                >
                                  {t("achievements.submitClaim")}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setClaimingId(null)}
                                  className="rounded-lg bg-surface px-3 py-1.5 text-[11px] text-fgSecondary hover:text-fg"
                                >
                                  {t("common.cancel")}
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {isOwner &&
                        !a.unlocked &&
                        !a.pendingClaim &&
                        (a.id === "ach-tvet" || a.id === "ach-sovra") && (
                          <Link
                            href="/app?tab=passport"
                            onClick={onClose}
                            className="mt-3 inline-flex w-full items-center justify-center gap-1 rounded-xl bg-inset py-2 text-xs font-medium text-fg transition hover:bg-elevated"
                          >
                            {t("achievements.submitInPassport")}
                            <ArrowRight className="h-3 w-3" />
                          </Link>
                        )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
