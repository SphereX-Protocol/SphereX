"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowLeft,
  Award,
  Check,
  Copy,
  Database,
  Download,
  ExternalLink,
  Globe,
  Lock,
  Moon,
  Sun,
} from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useSphereStore } from "@/lib/sphereStore";
import { clientResolveIpfsUrl } from "@/lib/onchainWrite";
import { TEIZA_DEVNET } from "@/lib/teiza";
import {
  ASSET_USD_RATE,
  AVAILABILITY_META,
  TIER_META,
  fmtNumber,
  fmtUsd,
  shortAddr,
  shortCid,
  type AssetSymbol,
} from "@/lib/types";
import { computeAchievements, computeReputation } from "@/lib/reputation";
import { AchievementsModal } from "./AchievementsModal";
import { BadgeArtwork } from "./BadgeArtwork";
import { BadgeTooltip } from "./BadgeTooltip";
import { BuilderAvatar } from "./BuilderAvatar";
import { DitherBackground } from "./DitherBackground";
import { DottedAreaChart } from "./DottedAreaChart";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { PortfolioV2Sections } from "./PortfolioV2Sections";
import { SphereXLogo } from "./SphereXLogo";
import { ToastStack, type ToastItem } from "./ToastBanner";
import { TvetBadge } from "./TvetBadge";
import { VerifiedBadge } from "./VerifiedBadge";
import { useTheme } from "./useTheme";

type ProfileTabId = "overview" | "projects" | "badges" | "resume";

export function PublicProfilePage({ handle }: { handle: string }) {
  const { theme, toggleTheme } = useTheme();
  const { t } = useI18n();
  const { verificationClaims, getProfileByHandle } = useSphereStore();
  const [copied, setCopied] = useState(false);
  const [hireOpen, setHireOpen] = useState(false);
  const [achievementsOpen, setAchievementsOpen] = useState(false);
  const [profileTab, setProfileTab] = useState<ProfileTabId>("overview");
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const profile = getProfileByHandle(handle);
  const reputation = useMemo(() => (profile ? computeReputation(profile) : null), [profile]);
  const achievements = useMemo(
    () => (profile ? computeAchievements(profile, verificationClaims) : []),
    [profile, verificationClaims]
  );
  const unlockedAchievements = useMemo(
    () => achievements.filter((a) => a.unlocked),
    [achievements]
  );

  function pushToast(message: string, tone: ToastItem["tone"] = "info") {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, message, tone }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3500);
  }

  const assetTotals = useMemo(() => {
    if (!profile) return { entries: [], totalUsd: 1 };
    const entries: Array<{ symbol: AssetSymbol; amount: number; usd: number }> = (
      ["MYRC", "USDC", "TEIZA"] as AssetSymbol[]
    )
      .map((symbol) => {
        const amount = profile.earningsByAsset[symbol] ?? 0;
        return { symbol, amount, usd: Math.round(amount * ASSET_USD_RATE[symbol]) };
      })
      .filter((e) => e.amount > 0);
    return { entries, totalUsd: entries.reduce((a, b) => a + b.usd, 0) || 1 };
  }, [profile]);

  function copyLink() {
    navigator.clipboard?.writeText(window.location.href).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  function exportJson() {
    if (!profile) return;
    const vp = {
      "@context": ["https://www.w3.org/2018/credentials/v1"],
      type: ["VerifiablePresentation", "SphereXSovereignPassport"],
      holder: profile.did,
      wallet: profile.address,
      avatarUri: profile.avatarUri ?? null,
      ipfsCid: profile.ipfsCid ?? null,
      complianceTier: TIER_META[profile.tier].label,
      ssdidCommitment: profile.credentialCommitment ?? null,
      issuer: profile.issuerLabel ?? null,
      projects: profile.projects,
      credentials: profile.credentials,
      contractsDeployed: profile.contractsDeployed,
    };
    const blob = new Blob([JSON.stringify(vp, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${profile.handle}-teiza-vp.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="min-h-screen bg-canvas text-fg">
      <header className="sticky top-0 z-30 w-full bg-canvas/85 backdrop-blur-md">
        <div className="flex h-16 w-full items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cta text-ctaFg">
              <SphereXLogo className="h-5 w-5" />
            </div>
            <span className="text-[15px] font-semibold tracking-tight text-fg">SphereX</span>
          </Link>
          <div className="flex items-center gap-2">
            <Link
              href="/app?tab=builders"
              className="inline-flex items-center gap-1.5 rounded-xl bg-surface px-3 py-2 text-xs font-medium text-fgSecondary hover:bg-elevated hover:text-fg"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {t("nav.directory")}
            </Link>
            <Link
              href="/app?tab=portfolio"
              className="hidden items-center gap-1.5 rounded-xl bg-surface px-3 py-2 text-xs font-medium text-fgSecondary hover:bg-elevated hover:text-fg sm:inline-flex"
            >
              {t("nav.openApp")}
            </Link>
            <LanguageSwitcher />
            <button
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="rounded-xl bg-surface p-2 text-fgSecondary hover:bg-elevated hover:text-fg"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1160px] space-y-6 px-4 pb-20 pt-6 sm:px-6">
        {!profile ? (
          <div className="rounded-3xl bg-surface p-16 text-center">
            <h1 className="text-xl font-semibold text-fg">{handle}.teiza not found</h1>
            <p className="mt-2 text-xs text-fgSecondary">
              This handle hasn&apos;t been registered yet. Claim it inside your Passport.
            </p>
            <Link
              href="/app?tab=passport"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-cta px-5 py-2.5 text-xs font-medium text-ctaFg hover:bg-ctaHover"
            >
              Claim {handle}.teiza
            </Link>
          </div>
        ) : (
          <>
            {/* Hero Profile Banner */}
            <section className="relative overflow-hidden rounded-3xl bg-surface p-6 sm:p-10">
              <DitherBackground variant="band" />
              <div className="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
                <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                  <BuilderAvatar
                    seed={profile.handle}
                    avatarUri={profile.avatarUri}
                    size="xl"
                    tier={profile.tier}
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-inset/90 px-2.5 py-0.5 font-mono text-[10px] text-fgSecondary">
                        {profile.did}
                      </span>
                      <span className="rounded-full bg-inset/90 px-2.5 py-0.5 font-mono text-[10px] text-fgSecondary">
                        {profile.category || "Engineer"}
                      </span>
                      <TvetBadge tvet={profile.tvet} linkToVerify />
                      {reputation && (
                        <span className="rounded-full bg-inset/90 px-2.5 py-0.5 font-mono text-[10px] text-fg">
                          {reputation.rank} · {reputation.score}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-inset/90 px-2.5 py-0.5 text-[10px] text-fgSecondary">
                        <span className={`h-1.5 w-1.5 rounded-full ${AVAILABILITY_META[profile.availability || "available"].dotClass}`} />
                        {AVAILABILITY_META[profile.availability || "available"].short}
                      </span>
                    </div>
                    <h1 className="mt-3 flex flex-wrap items-center gap-2 text-3xl font-semibold tracking-tight text-fg sm:text-4xl">
                      <span>{profile.handle}.teiza</span>
                      <VerifiedBadge tier={profile.tier} issuerLabel={profile.issuerLabel} size="lg" />
                    </h1>
                    <p className="mt-1 text-sm text-fgSecondary">
                      {profile.displayName} · {profile.location}
                    </p>
                    <p className="mt-2.5 max-w-xl text-xs leading-relaxed text-fgSecondary sm:text-sm">
                      {profile.bio}
                    </p>
                    <div className="mt-3.5 flex flex-wrap items-center gap-2">
                      {profile.skills.map((s) => (
                        <span
                          key={s}
                          className="rounded-md bg-inset/90 px-2.5 py-1 text-[11px] text-fgSecondary"
                        >
                          {s}
                        </span>
                      ))}
                      {profile.ipfsCid && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-inset/90 px-2.5 py-1 font-mono text-[10px] text-success">
                          <Database className="h-3 w-3" />
                          ipfs://{shortCid(profile.ipfsCid)}
                        </span>
                      )}
                    </div>

                    {profile.tvet && (
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-inset/90 px-4 py-2.5 text-xs">
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-fgSecondary">
                          <span className="font-semibold text-fg">
                            {profile.tvet.level} · {profile.tvet.field}
                          </span>
                          <span className="text-fgMuted">·</span>
                          <span>{profile.tvet.institution}</span>
                          <span className="font-mono text-[10px] text-fgMuted">
                            ({profile.tvet.authority} · NOSS {profile.tvet.nossCode})
                          </span>
                        </div>
                        <span className={`font-mono text-[10px] ${profile.tvet.verified ? "text-success" : "text-fgMuted"}`}>
                          {profile.tvet.verified ? "Verified · 0B PII" : "Pending"}
                        </span>
                      </div>
                    )}

                    <div className="mt-4 flex flex-wrap items-center gap-2.5">
                      <div className="flex items-center gap-1.5">
                        {unlockedAchievements.slice(0, 6).map((a) => (
                          <BadgeTooltip
                            key={a.id}
                            badgeCode={a.code}
                            tier={a.tier}
                            unlocked={a.unlocked}
                            title={a.title}
                            description={a.description}
                            statusLabel={a.source === "admin" ? "Admin Verified" : "Unlocked"}
                            statusTone="success"
                            metaLines={a.assignedBy ? [`Issued by ${a.assignedBy}`] : [`Code: ${a.code}`]}
                          >
                            <button
                              type="button"
                              onClick={() => setAchievementsOpen(true)}
                              aria-label={`${a.title} — View all achievements`}
                              className="rounded-lg transition hover:scale-110 focus:outline-none"
                            >
                              <BadgeArtwork code={a.code} tier={a.tier} unlocked size="sm" />
                            </button>
                          </BadgeTooltip>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => setAchievementsOpen(true)}
                        className="inline-flex items-center gap-1 rounded-full bg-inset/90 px-3 py-1 text-[11px] font-medium text-fgSecondary transition hover:bg-elevated hover:text-fg"
                      >
                        {t("portfolio.viewAllAchievements")} ({unlockedAchievements.length}/{achievements.length}) →
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap gap-2">
                  <button
                    onClick={() => setHireOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-cta px-4 py-2.5 text-xs font-medium text-ctaFg hover:bg-ctaHover"
                  >
                    {t("portfolio.hireEscrow")}
                  </button>
                  <button
                    onClick={copyLink}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-inset px-3.5 py-2.5 text-xs font-medium text-fg hover:bg-elevated"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? t("common.copied") : t("common.share")}
                  </button>
                  <button
                    onClick={exportJson}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-inset px-3.5 py-2.5 text-xs font-medium text-fg hover:bg-elevated"
                  >
                    <Download className="h-3.5 w-3.5" />
                    W3C VP JSON
                  </button>
                </div>
              </div>
            </section>

            {/* Telemetry Row */}
            <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-2xl bg-surface p-5">
                <div className="text-[10px] uppercase tracking-wider text-fgMuted">{t("portfolio.verifiedEarnings")}</div>
                <div className="mt-1.5 font-mono text-2xl font-semibold text-success tabular-nums">
                  {fmtUsd(profile.totalEarnedUsd)}
                </div>
              </div>
              <div className="rounded-2xl bg-surface p-5">
                <div className="text-[10px] uppercase tracking-wider text-fgMuted">{t("portfolio.shippedProjects")}</div>
                <div className="mt-1.5 font-mono text-2xl font-semibold text-fg tabular-nums">
                  {profile.projects.length}
                </div>
              </div>
              <div className="rounded-2xl bg-surface p-5">
                <div className="text-[10px] uppercase tracking-wider text-fgMuted">{t("portfolio.soulboundBadges")}</div>
                <div className="mt-1.5 font-mono text-2xl font-semibold text-fg tabular-nums">
                  {profile.credentials.length}
                </div>
              </div>
              <div className="rounded-2xl bg-surface p-5">
                <div className="text-[10px] uppercase tracking-wider text-fgMuted">{t("portfolio.teizaContracts")}</div>
                <div className="mt-1.5 font-mono text-2xl font-semibold text-fg tabular-nums">
                  {profile.contractsDeployed.length}
                </div>
              </div>
            </section>

            {/* Profile Section Tabs */}
            <nav
              aria-label="Profile sections"
              className="flex flex-nowrap items-center gap-1.5 overflow-x-auto no-scrollbar rounded-2xl bg-surface p-1.5"
            >
              {(
                [
                  { id: "overview", label: t("portfolio.tabOverview") },
                  { id: "projects", label: `${t("portfolio.tabProjects")} (${profile.projects.length})` },
                  {
                    id: "badges",
                    label: `${t("portfolio.tabBadges")} (${unlockedAchievements.length + (profile.certificates?.length ?? 0)})`,
                  },
                  {
                    id: "resume",
                    label: `${t("portfolio.tabResume")} (${(profile.experience?.length ?? 0) + (profile.endorsements?.length ?? 0)})`,
                  },
                ] as Array<{ id: ProfileTabId; label: string }>
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setProfileTab(t.id)}
                  className={`shrink-0 rounded-xl px-4 py-2 text-xs font-medium transition ${
                    profileTab === t.id
                      ? "bg-cta text-ctaFg"
                      : "text-fgSecondary hover:bg-elevated hover:text-fg"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </nav>

            {/* Earnings Chart + Asset Breakdown */}
            {profileTab === "overview" && (
            <section className="grid gap-6 lg:grid-cols-12">
              <div className="rounded-3xl bg-surface p-6 lg:col-span-7">
                <h2 className="mb-3 text-base font-semibold text-fg">
                  {t("portfolio.cumulativeEarnings")}
                </h2>
                <DottedAreaChart
                  points={profile.earningsHistory}
                  tone="success"
                  formatValue={(v) => fmtUsd(Math.round(v))}
                  headerLabel="Verified Payouts (USD Est.)"
                />
              </div>

              <div className="rounded-3xl bg-surface p-6 lg:col-span-5">
                <h2 className="text-base font-semibold text-fg">{t("portfolio.assetSplit")}</h2>
                <div className="mt-4 flex h-2.5 w-full overflow-hidden rounded-full bg-inset">
                  {assetTotals.entries.map((e) => (
                    <div
                      key={e.symbol}
                      style={{
                        width: `${Math.max(4, Math.round((e.usd / assetTotals.totalUsd) * 100))}%`,
                        backgroundColor:
                          e.symbol === "MYRC"
                            ? "var(--success)"
                            : e.symbol === "USDC"
                              ? "var(--fg-primary)"
                              : "var(--fg-muted)",
                      }}
                    />
                  ))}
                </div>
                <div className="mt-4 space-y-2">
                  {assetTotals.entries.map((e) => (
                    <div
                      key={e.symbol}
                      className="flex items-center justify-between rounded-xl bg-inset px-3.5 py-2.5 text-xs"
                    >
                      <span className="font-semibold text-fg">{e.symbol}</span>
                      <span className="font-mono text-fgSecondary">
                        {fmtNumber(e.amount)} ({fmtUsd(e.usd)})
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </section>
            )}

            {/* Shipped Projects Grid */}
            {profileTab === "projects" && (
              profile.projects.length === 0 ? (
                <div className="rounded-3xl bg-surface p-12 text-center text-xs text-fgMuted">
                  {t("portfolio.noProjects")}
                </div>
              ) : (
              <section className="space-y-3">
                <h2 className="text-lg font-semibold text-fg">{t("portfolio.shippedProjects")}</h2>
                <div className="grid gap-4 md:grid-cols-2">
                  {profile.projects.map((p) => {
                    const coverSrc = clientResolveIpfsUrl(p.coverUri);
                    return (
                      <article key={p.id} className="overflow-hidden rounded-3xl bg-surface">
                        <div className="relative h-36 bg-inset">
                          {coverSrc && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={coverSrc} alt={p.title} className="h-full w-full object-cover opacity-80" />
                          )}
                          <div className="absolute inset-0 bg-gradient-to-t from-surface via-surface/30 to-transparent" />
                          <span className="absolute bottom-3 left-4 rounded-full bg-canvas/85 px-2.5 py-0.5 text-[10px] font-medium text-fg backdrop-blur-sm">
                            {p.role}
                          </span>
                        </div>
                        <div className="p-5">
                          <h3 className="text-base font-semibold text-fg">{p.title}</h3>
                          <p className="mt-1 text-xs text-fgSecondary">{p.tagline}</p>
                          <p className="mt-2 text-xs leading-relaxed text-fgMuted">{p.summary}</p>
                          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                            <div className="flex gap-3">
                              {p.repoUrl && (
                                <a href={p.repoUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-fg hover:underline">
                                  Code <ExternalLink className="h-3 w-3" />
                                </a>
                              )}
                              {p.liveUrl && (
                                <a href={p.liveUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-fg hover:underline">
                                  <Globe className="h-3 w-3" /> Demo
                                </a>
                              )}
                            </div>
                            <span className="font-mono text-[10px] text-fgMuted">{shortCid(p.ipfsCid)}</span>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
              )
            )}

            {/* V2 Reputation, Achievements, Certificates, Heatmap, Experience & Endorsements */}
            <PortfolioV2Sections
              profile={profile}
              isOwner={false}
              activeSection={profileTab === "projects" ? "none" : profileTab}
              onToast={pushToast}
              openHireModal={hireOpen}
              onCloseHireModal={() => setHireOpen(false)}
            />

            {/* Soulbound Credentials (inside Badges & Certs tab) */}
            {profileTab === "badges" && (
            <section className="space-y-3">
              <h2 className="text-lg font-semibold text-fg">
                Verifiable Proof-of-Work Credentials (ERC-5192)
              </h2>
              {profile.credentials.length === 0 ? (
                <div className="rounded-2xl bg-surface p-10 text-center text-xs text-fgMuted">
                  No credentials issued yet.
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {profile.credentials.map((c) => (
                    <div key={c.id} className="rounded-2xl bg-surface p-5">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1 rounded-full bg-inset px-2.5 py-0.5 font-mono text-[10px] uppercase text-fgSecondary">
                          <Lock className="h-3 w-3" />
                          Token #{c.tokenId} · {c.kind}
                        </span>
                        <Award className="h-4 w-4 text-fgSecondary" />
                      </div>
                      <h3 className="mt-3 text-sm font-semibold text-fg">{c.title}</h3>
                      <p className="mt-1 text-xs text-fgMuted">Issued by {c.issuer}</p>
                      <div className="mt-4 flex items-center justify-between font-mono text-[11px]">
                        <span className="text-success">
                          {c.awardAmount > 0 ? `${fmtNumber(c.awardAmount)} ${c.assetSymbol}` : "Attested"}
                        </span>
                        <span className="text-fgMuted">{shortAddr(c.proofHash)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
            )}
          </>
        )}
      </main>
      <ToastStack
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />

      {profile && (
        <AchievementsModal
          open={achievementsOpen}
          onClose={() => setAchievementsOpen(false)}
          profile={profile}
          isOwner={false}
          onToast={pushToast}
        />
      )}
    </div>
  );
}
