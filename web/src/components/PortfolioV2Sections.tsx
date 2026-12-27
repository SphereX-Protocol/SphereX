"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Award,
  Briefcase,
  Check,
  ExternalLink,
  GraduationCap,
  Lock,
  MessageSquarePlus,
  Plus,
  Send,
  ShieldCheck,
  X,
} from "lucide-react";
import { BADGE_TIER_LABEL } from "@/lib/badges";
import { useI18n } from "@/lib/i18n";
import { computeAchievements, computeReputation } from "@/lib/reputation";
import { useSphereStore } from "@/lib/sphereStore";
import {
  TIER_META,
  fmtNumber,
  shortCid,
  type AssetSymbol,
  type BuilderProfile,
  type Certificate,
  type ExperienceItem,
} from "@/lib/types";
import { AchievementsModal } from "./AchievementsModal";
import { ActivityHeatmap } from "./ActivityHeatmap";
import { BadgeArtwork } from "./BadgeArtwork";
import { BadgeTooltip } from "./BadgeTooltip";
import { BuilderAvatar } from "./BuilderAvatar";
import { CertificateModal } from "./CertificateModal";
import { useWallet } from "./WalletContext";

export type PortfolioSectionFilter = "all" | "overview" | "badges" | "resume" | "none";

interface PortfolioV2SectionsProps {
  profile: BuilderProfile;
  isOwner: boolean;
  activeSection?: PortfolioSectionFilter;
  onToast?: (msg: string, tone?: "success" | "info" | "danger") => void;
  openHireModal?: boolean;
  onCloseHireModal?: () => void;
}

export function PortfolioV2Sections({
  profile,
  isOwner,
  activeSection = "all",
  onToast,
  openHireModal = false,
  onCloseHireModal,
}: PortfolioV2SectionsProps) {
  const showOverview = activeSection === "all" || activeSection === "overview";
  const showBadges = activeSection === "all" || activeSection === "badges";
  const showResume = activeSection === "all" || activeSection === "resume";
  const { address, openModal } = useWallet();
  const { t } = useI18n();
  const { verificationClaims, addExperience, addEndorsement, submitHireRequest } = useSphereStore();

  const reputation = useMemo(() => computeReputation(profile), [profile]);
  const achievements = useMemo(
    () => computeAchievements(profile, verificationClaims),
    [profile, verificationClaims]
  );
  const unlockedCount = achievements.filter((a) => a.unlocked).length;
  const featuredAchievements = useMemo(() => {
    const sorted = [...achievements].sort((a, b) => {
      const score = (x: typeof a) => (x.unlocked ? 2 : x.pendingClaim ? 1 : 0);
      return score(b) - score(a);
    });
    return sorted.slice(0, activeSection === "badges" ? 16 : 8);
  }, [achievements, activeSection]);

  const [activeCert, setActiveCert] = useState<Certificate | null>(null);
  const [achievementsModalOpen, setAchievementsModalOpen] = useState(false);
  const [expModalOpen, setExpModalOpen] = useState(false);
  const [endorseOpen, setEndorseOpen] = useState(false);

  // Experience form
  const [eKind, setEKind] = useState<ExperienceItem["kind"]>("work");
  const [eRole, setERole] = useState("");
  const [eOrg, setEOrg] = useState("");
  const [ePeriod, setEPeriod] = useState("2026 to Present");
  const [eLocation, setELocation] = useState("");
  const [eSummary, setESummary] = useState("");

  // Endorse form
  const [endSkill, setEndSkill] = useState(profile.skills[0] || "Solidity");
  const [endMsg, setEndMsg] = useState("");
  const [endBusy, setEndBusy] = useState(false);

  // Hire request form
  const [hTitle, setHTitle] = useState("");
  const [hOrg, setHOrg] = useState("");
  const [hBudget, setHBudget] = useState(5_000);
  const [hAsset, setHAsset] = useState<AssetSymbol>("MYRC");
  const [hSummary, setHSummary] = useState("");
  const [hBusy, setHBusy] = useState(false);

  function notify(msg: string, tone: "success" | "info" | "danger" = "info") {
    onToast?.(msg, tone);
  }

  function handleAddExperience() {
    if (!address) return;
    const res = addExperience(address, {
      kind: eKind,
      role: eRole,
      org: eOrg,
      period: ePeriod,
      location: eLocation || profile.location,
      summary: eSummary,
    });
    if (!res.ok) {
      notify(res.error || "Failed to add role", "danger");
      return;
    }
    notify("Added timeline entry to your Sovereign Portfolio", "success");
    setERole("");
    setEOrg("");
    setESummary("");
    setExpModalOpen(false);
  }

  async function handleEndorse() {
    if (!address) {
      openModal();
      return;
    }
    setEndBusy(true);
    try {
      const res = await addEndorsement(profile.handle, {
        fromAddress: address,
        skill: endSkill,
        message: endMsg,
      });
      if (!res.ok) {
        notify(res.error || "Could not post endorsement", "danger");
        return;
      }
      notify(`Signed endorsement pinned to IPFS (${shortCid(res.endorsement?.ipfsCid)})`, "success");
      setEndMsg("");
      setEndorseOpen(false);
    } finally {
      setEndBusy(false);
    }
  }

  async function handleHireSubmit() {
    setHBusy(true);
    try {
      const res = await submitHireRequest({
        toHandle: profile.handle,
        fromName: hOrg || "TEIZA Sponsor",
        fromAddress: address || "0x5000000000000000000000000000000000000001",
        title: hTitle,
        budget: Number(hBudget),
        assetSymbol: hAsset,
        summary: hSummary,
      });
      if (!res.ok) {
        notify(res.error || "Failed to send proposal", "danger");
        return;
      }
      notify(`Direct milestone proposal pinned to IPFS (${shortCid(res.request?.ipfsCid)})`, "success");
      setHTitle("");
      setHSummary("");
      onCloseHireModal?.();
    } finally {
      setHBusy(false);
    }
  }

  return (
    <div className={activeSection === "none" ? "" : "space-y-6"}>
      {/* Reputation Score + Rank Breakdown + Activity Heatmap (Overview) */}
      {showOverview && (
        <>
      <section className="rounded-3xl bg-surface p-6">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-5">
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-inset px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-fgSecondary">
                {t("portfolio.reputationTitle")}
              </span>
              <span
                className="rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-success"
                style={{ backgroundColor: "var(--success-bg)" }}
              >
                {reputation.rank}
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="font-mono text-4xl font-semibold tracking-tight text-fg tabular-nums">
                {reputation.score}
              </span>
              <span className="font-mono text-sm text-fgMuted">/ 1,000</span>
            </div>
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-inset">
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${Math.min(100, Math.round((reputation.score / 1000) * 100))}%`,
                  backgroundColor: "var(--success)",
                }}
              />
            </div>
            <p className="mt-2 text-[11px] text-fgMuted">
              {reputation.score >= 760
                ? "Top Sovereign tier unlocked across TEIZA."
                : `${reputation.nextRankAt - reputation.score} pts to next builder rank.`}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:col-span-7">
            {[
              { label: "Earnings", val: reputation.breakdown.earnings, max: 260 },
              { label: "PoW Badges", val: reputation.breakdown.credentials, max: 180 },
              { label: "Certificates", val: reputation.breakdown.certificates, max: 180 },
              { label: "Projects", val: reputation.breakdown.projects, max: 160 },
              { label: "SSDID Tier", val: reputation.breakdown.tier, max: 120 },
              { label: "Endorsements", val: reputation.breakdown.endorsements, max: 100 },
            ].map((m) => (
              <div key={m.label} className="rounded-2xl bg-inset p-3.5">
                <div className="text-[10px] text-fgMuted">{m.label}</div>
                <div className="mt-1 font-mono text-sm font-semibold text-fg tabular-nums">
                  {m.val} <span className="text-[10px] font-normal text-fgMuted">/ {m.max}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 16-Week Activity Heatmap */}
      <ActivityHeatmap days={profile.activityWeeks ?? []} />
        </>
      )}

      {/* Achievements Shelf & Verifiable Certificates Vault */}
      {showBadges && (
        <>
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-fg">
              {t("portfolio.achievementsTitle")} ({unlockedCount} / {achievements.length})
            </h2>
            <p className="text-xs text-fgMuted">
              Hover any badge for details. Includes milestones, TVET, and admin-assigned ecosystem badges.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setAchievementsModalOpen(true)}
            className="inline-flex items-center gap-1 rounded-full bg-surface px-3.5 py-1.5 text-xs font-medium text-fg transition hover:bg-elevated"
          >
            View all ({achievements.length}) →
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {featuredAchievements.map((a) => {
            const pct = a.target > 0 ? Math.min(100, Math.round((a.progress / a.target) * 100)) : 0;
            return (
              <BadgeTooltip
                key={a.id}
                badgeCode={a.code}
                tier={a.tier}
                unlocked={a.unlocked}
                pending={a.pendingClaim}
                title={a.title}
                description={a.description}
                statusLabel={
                  a.unlocked
                    ? a.source === "admin"
                      ? "Admin Verified"
                      : "Unlocked"
                    : a.pendingClaim
                      ? "Pending Review"
                      : "Locked"
                }
                statusTone={a.unlocked ? "success" : a.pendingClaim ? "pending" : "muted"}
                progress={
                  a.category !== "special" ? { value: a.progress, target: a.target } : undefined
                }
                metaLines={
                  a.assignedBy
                    ? [`Issued by ${a.assignedBy}`, a.citation || a.code]
                    : a.criteria
                      ? [a.criteria]
                      : [a.code]
                }
                className="w-full"
              >
                <button
                  type="button"
                  onClick={() => setAchievementsModalOpen(true)}
                  className={`flex w-full flex-col justify-between rounded-2xl p-4 text-left transition hover:bg-elevated ${
                    a.unlocked ? "bg-surface" : "bg-surface/60"
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <BadgeArtwork
                        code={a.code}
                        tier={a.tier}
                        unlocked={a.unlocked}
                        pending={a.pendingClaim}
                        size="md"
                      />
                      <span
                        className={`rounded-md px-2 py-0.5 font-mono text-[9px] font-medium uppercase ${
                          a.unlocked
                            ? "text-success"
                            : a.pendingClaim
                              ? "bg-inset text-fg"
                              : "bg-inset text-fgMuted"
                        }`}
                        style={a.unlocked ? { backgroundColor: "var(--success-bg)" } : undefined}
                      >
                        {a.unlocked
                          ? a.source === "admin"
                            ? "Verified"
                            : "Unlocked"
                          : a.pendingClaim
                            ? "Pending"
                            : BADGE_TIER_LABEL[a.tier]}
                      </span>
                    </div>
                    <h3 className="mt-3 text-xs font-semibold text-fg">{a.title}</h3>
                    <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-fgMuted">
                      {a.description}
                    </p>
                  </div>

                  <div className="mt-4 w-full">
                    <div className="mb-1 flex justify-between font-mono text-[9px] text-fgMuted">
                      <span>{a.code}</span>
                      <span>
                        {a.category === "special"
                          ? a.unlocked
                            ? "Assigned"
                            : a.pendingClaim
                              ? "In Review"
                              : "Claimable"
                          : a.target >= 1000
                            ? `$${fmtNumber(a.progress)}/$${fmtNumber(a.target)}`
                            : `${a.progress}/${a.target}`}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-inset">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${a.unlocked ? 100 : pct}%`,
                          backgroundColor: a.unlocked ? "var(--success)" : "var(--fg-muted)",
                        }}
                      />
                    </div>
                  </div>
                </button>
              </BadgeTooltip>
            );
          })}
        </div>
      </section>

      <AchievementsModal
        open={achievementsModalOpen}
        onClose={() => setAchievementsModalOpen(false)}
        profile={profile}
        isOwner={isOwner}
        onToast={onToast}
      />

      {/* Verifiable Certificates Vault */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-fg">
              {t("portfolio.certificatesTitle")} ({profile.certificates?.length ?? 0})
            </h2>
            <p className="text-xs text-fgMuted">
              Printable, QR-verifiable certificates anchored via ERC-5192 and IPFS CIDv1.
            </p>
          </div>
        </div>

        {!profile.certificates || profile.certificates.length === 0 ? (
          <div className="rounded-3xl bg-surface p-10 text-center text-xs text-fgMuted">
            {t("portfolio.noCertificates")}
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {profile.certificates.map((cert) => (
              <div
                key={cert.id}
                className="flex flex-col justify-between rounded-3xl bg-surface p-6 transition hover:bg-rowHover"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-medium text-success"
                      style={{ backgroundColor: "var(--success-bg)" }}
                    >
                      <ShieldCheck className="h-3 w-3" />
                      {cert.category}
                    </span>
                    <span className="font-mono text-[10px] text-fgMuted">{cert.certCode}</span>
                  </div>
                  <h3 className="mt-3 text-base font-semibold text-fg">{cert.title}</h3>
                  <div className="mt-1 inline-flex items-center gap-1 text-xs text-fgSecondary">
                    Issued by {cert.issuerName}
                    {cert.issuerVerified && <Check className="h-3 w-3 text-success" />}
                  </div>
                  <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-fgMuted">
                    {cert.description}
                  </p>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-2 pt-2">
                  <span className="font-mono text-[10px] text-fgMuted">
                    ipfs://{shortCid(cert.ipfsCid)}
                  </span>
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/verify/${cert.certCode}`}
                      className="inline-flex items-center gap-1 rounded-lg bg-inset px-3 py-1.5 text-[11px] font-medium text-fgSecondary hover:bg-elevated hover:text-fg"
                    >
                      Verify
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => setActiveCert(cert)}
                      className="rounded-lg bg-cta px-3 py-1.5 text-[11px] font-medium text-ctaFg hover:bg-ctaHover"
                    >
                      View / Print
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
        </>
      )}

      {/* Experience & Education + Endorsements */}
      {showResume && (
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-3xl bg-surface p-6 lg:col-span-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-fg">{t("portfolio.experienceTitle")}</h2>
            {isOwner && (
              <button
                type="button"
                onClick={() => setExpModalOpen(true)}
                className="inline-flex items-center gap-1 rounded-lg bg-inset px-3 py-1.5 text-[11px] font-medium text-fg hover:bg-elevated"
              >
                <Plus className="h-3 w-3" />
                Add
              </button>
            )}
          </div>

          {!profile.experience || profile.experience.length === 0 ? (
            <div className="mt-4 rounded-2xl bg-inset p-8 text-center text-xs text-fgMuted">
              {t("portfolio.noExperience")}
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {profile.experience.map((e) => (
                <div key={e.id} className="rounded-2xl bg-inset p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5">
                      <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-surface text-fgSecondary">
                        {e.kind === "education" ? (
                          <GraduationCap className="h-3.5 w-3.5" />
                        ) : e.kind === "hackathon" ? (
                          <Award className="h-3.5 w-3.5" />
                        ) : (
                          <Briefcase className="h-3.5 w-3.5" />
                        )}
                      </div>
                      <div>
                        <div className="text-xs font-semibold text-fg">{e.role}</div>
                        <div className="text-[11px] text-fgSecondary">
                          {e.org} · {e.location}
                        </div>
                      </div>
                    </div>
                    <span className="shrink-0 font-mono text-[10px] text-fgMuted">{e.period}</span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-fgMuted">{e.summary}</p>
                  {e.certId && (
                    <Link
                      href={`/verify/${e.certId}`}
                      className="mt-2 inline-flex items-center gap-1 font-mono text-[10px] text-success hover:underline"
                    >
                      <Lock className="h-2.5 w-2.5" />
                      Linked Certificate: {e.certId}
                    </Link>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-3xl bg-surface p-6 lg:col-span-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-fg">
              {t("portfolio.endorsementsTitle")} ({profile.endorsements?.length ?? 0})
            </h2>
            {!isOwner && (
              <button
                type="button"
                onClick={() => setEndorseOpen(true)}
                className="inline-flex items-center gap-1 rounded-lg bg-inset px-3 py-1.5 text-[11px] font-medium text-fg hover:bg-elevated"
              >
                <MessageSquarePlus className="h-3 w-3" />
                Endorse
              </button>
            )}
          </div>

          {!profile.endorsements || profile.endorsements.length === 0 ? (
            <div className="mt-4 rounded-2xl bg-inset p-8 text-center text-xs text-fgMuted">
              {t("portfolio.noEndorsements")}
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {profile.endorsements.map((end) => (
                <div key={end.id} className="rounded-2xl bg-inset p-4">
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      href={`/u/${end.fromHandle}`}
                      className="inline-flex items-center gap-2 hover:underline"
                    >
                      <BuilderAvatar seed={end.fromHandle} size="sm" />
                      <div>
                        <div className="text-xs font-semibold text-fg">{end.fromName}</div>
                        <div className="text-[10px] text-fgMuted">
                          {end.fromOrg || `${end.fromHandle}.teiza`} · {TIER_META[end.fromTier].short}
                        </div>
                      </div>
                    </Link>
                    <span className="rounded-md bg-surface px-2 py-0.5 font-mono text-[10px] text-fgSecondary">
                      {end.skill}
                    </span>
                  </div>
                  <p className="mt-2.5 text-xs leading-relaxed text-fgSecondary">
                    &ldquo;{end.message}&rdquo;
                  </p>
                  <div className="mt-2 font-mono text-[9px] text-fgMuted">
                    ipfs://{shortCid(end.ipfsCid)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
      )}

      {/* Printable Certificate Modal */}
      {activeCert && <CertificateModal cert={activeCert} onClose={() => setActiveCert(null)} />}

      {/* Add Experience Modal */}
      {expModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => setExpModalOpen(false)}
        >
          <div
            className="max-h-[90dvh] w-full max-w-md space-y-3 overflow-y-auto rounded-t-3xl bg-surface p-5 pb-safe shadow-2xl sm:rounded-3xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-fg">Add Experience / Education</h3>
              <button
                type="button"
                onClick={() => setExpModalOpen(false)}
                className="rounded-xl bg-inset p-2 text-fgSecondary hover:text-fg"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <select
              value={eKind}
              onChange={(e) => setEKind(e.target.value as ExperienceItem["kind"])}
              className="w-full rounded-xl bg-inset px-3.5 py-2.5 text-xs text-fg outline-none"
            >
              <option value="work">Work Role</option>
              <option value="consortium">Consortium / Fellowship</option>
              <option value="hackathon">Hackathon Team</option>
              <option value="education">Education</option>
            </select>
            <input
              type="text"
              placeholder="Role / Degree Title"
              value={eRole}
              onChange={(e) => setERole(e.target.value)}
              className="w-full rounded-xl bg-inset px-3.5 py-2.5 text-xs text-fg outline-none placeholder:text-fgMuted"
            />
            <input
              type="text"
              placeholder="Organization / University"
              value={eOrg}
              onChange={(e) => setEOrg(e.target.value)}
              className="w-full rounded-xl bg-inset px-3.5 py-2.5 text-xs text-fg outline-none placeholder:text-fgMuted"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="2025 to Present"
                value={ePeriod}
                onChange={(e) => setEPeriod(e.target.value)}
                className="rounded-xl bg-inset px-3.5 py-2.5 text-xs text-fg outline-none"
              />
              <input
                type="text"
                placeholder="Location"
                value={eLocation}
                onChange={(e) => setELocation(e.target.value)}
                className="rounded-xl bg-inset px-3.5 py-2.5 text-xs text-fg outline-none placeholder:text-fgMuted"
              />
            </div>
            <textarea
              rows={3}
              placeholder="Impact, outcomes, or shipped systems..."
              value={eSummary}
              onChange={(e) => setESummary(e.target.value)}
              className="w-full rounded-xl bg-inset px-3.5 py-2.5 text-xs text-fg outline-none placeholder:text-fgMuted"
            />
            <button
              type="button"
              onClick={handleAddExperience}
              className="w-full rounded-xl bg-cta py-3 text-xs font-medium text-ctaFg hover:bg-ctaHover"
            >
              Save Timeline Entry
            </button>
          </div>
        </div>
      )}

      {/* Endorse Skill Modal */}
      {endorseOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => setEndorseOpen(false)}
        >
          <div
            className="max-h-[90dvh] w-full max-w-md space-y-3 overflow-y-auto rounded-t-3xl bg-surface p-5 pb-safe shadow-2xl sm:rounded-3xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-fg">Endorse {profile.handle}.teiza</h3>
              <button
                type="button"
                onClick={() => setEndorseOpen(false)}
                className="rounded-xl bg-inset p-2 text-fgSecondary hover:text-fg"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <select
              value={endSkill}
              onChange={(e) => setEndSkill(e.target.value)}
              className="w-full rounded-xl bg-inset px-3.5 py-2.5 text-xs text-fg outline-none"
            >
              {profile.skills.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <textarea
              rows={3}
              placeholder="Share why you vouch for this builder's work..."
              value={endMsg}
              onChange={(e) => setEndMsg(e.target.value)}
              className="w-full rounded-xl bg-inset px-3.5 py-2.5 text-xs text-fg outline-none placeholder:text-fgMuted"
            />
            <button
              type="button"
              disabled={endBusy}
              onClick={handleEndorse}
              className="w-full rounded-xl bg-cta py-3 text-xs font-medium text-ctaFg hover:bg-ctaHover disabled:opacity-50"
            >
              {endBusy ? "Pinning to IPFS…" : "Sign & Pin Endorsement"}
            </button>
          </div>
        </div>
      )}

      {/* Hire Me / Direct Milestone Proposal Modal */}
      {openHireModal && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => onCloseHireModal?.()}
        >
          <div
            className="max-h-[90dvh] w-full max-w-md space-y-3 overflow-y-auto rounded-t-3xl bg-surface p-5 pb-safe shadow-2xl sm:rounded-3xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-fg">
                  Direct Milestone Proposal
                </h3>
                <p className="text-[11px] text-fgMuted">
                  Zero-yield escrow brief (Open or Shariah-ready) for {profile.handle}.teiza
                </p>
              </div>
              <button
                type="button"
                onClick={() => onCloseHireModal?.()}
                className="rounded-xl bg-inset p-2 text-fgSecondary hover:text-fg"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <input
              type="text"
              placeholder="Your Name / Organization"
              value={hOrg}
              onChange={(e) => setHOrg(e.target.value)}
              className="w-full rounded-xl bg-inset px-3.5 py-2.5 text-xs text-fg outline-none placeholder:text-fgMuted"
            />
            <input
              type="text"
              placeholder="Project / Milestone Title"
              value={hTitle}
              onChange={(e) => setHTitle(e.target.value)}
              className="w-full rounded-xl bg-inset px-3.5 py-2.5 text-xs text-fg outline-none placeholder:text-fgMuted"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min={100}
                value={hBudget}
                onChange={(e) => setHBudget(Number(e.target.value))}
                className="rounded-xl bg-inset px-3.5 py-2.5 font-mono text-xs text-fg outline-none"
              />
              <select
                value={hAsset}
                onChange={(e) => setHAsset(e.target.value as AssetSymbol)}
                className="rounded-xl bg-inset px-3.5 py-2.5 text-xs text-fg outline-none"
              >
                <option value="MYRC">MYRC</option>
                <option value="USDC">USDC</option>
                <option value="TEIZA">TEIZA</option>
              </select>
            </div>
            <textarea
              rows={3}
              placeholder="Scope, timeline, and deliverables..."
              value={hSummary}
              onChange={(e) => setHSummary(e.target.value)}
              className="w-full rounded-xl bg-inset px-3.5 py-2.5 text-xs text-fg outline-none placeholder:text-fgMuted"
            />
            <button
              type="button"
              disabled={hBusy}
              onClick={handleHireSubmit}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-cta py-3 text-xs font-medium text-ctaFg hover:bg-ctaHover disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              {hBusy ? "Pinning to IPFS…" : "Send Proposal (IPFS)"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
