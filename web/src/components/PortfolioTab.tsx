"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import {
  Award,
  Camera,
  Check,
  Copy,
  Database,
  ExternalLink,
  FileJson,
  Globe,
  Lock,
  Pencil,
  Plus,
  Settings,
  X,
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
  type AvailabilityStatus,
  type BuilderProfile,
} from "@/lib/types";
import { computeAchievements, computeReputation } from "@/lib/reputation";
import { AchievementsModal } from "./AchievementsModal";
import { BadgeArtwork } from "./BadgeArtwork";
import { BadgeTooltip } from "./BadgeTooltip";
import { BuilderAvatar } from "./BuilderAvatar";
import { DottedAreaChart } from "./DottedAreaChart";
import { PortfolioV2Sections } from "./PortfolioV2Sections";
import { TvetBadge } from "./TvetBadge";
import { VerifiedBadge } from "./VerifiedBadge";
import { useWallet } from "./WalletContext";

type ProfileTabId = "overview" | "projects" | "badges" | "resume";

interface PortfolioTabProps {
  onGoToPassport: () => void;
  onToast: (msg: string, tone?: "success" | "info" | "danger") => void;
}

export function PortfolioTab({ onGoToPassport, onToast }: PortfolioTabProps) {
  const { address, email, account, openModal, getProvider } = useWallet();
  const { t } = useI18n();
  const { builders, verificationClaims, getProfileByAddress, updateAvatar, updateAvailability, addPortfolioProject } =
    useSphereStore();

  const ownProfile = getProfileByAddress(address);
  const [previewHandle, setPreviewHandle] = useState("amira");
  const profile: BuilderProfile = useMemo(() => {
    if (ownProfile) return ownProfile;
    return builders.find((b) => b.handle === previewHandle) ?? builders[0];
  }, [ownProfile, builders, previewHandle]);

  const isOwner = Boolean(ownProfile && ownProfile.address.toLowerCase() === profile.address.toLowerCase());
  const reputation = useMemo(() => computeReputation(profile), [profile]);
  const achievements = useMemo(
    () => computeAchievements(profile, verificationClaims),
    [profile, verificationClaims]
  );
  const unlockedAchievements = useMemo(
    () => achievements.filter((a) => a.unlocked),
    [achievements]
  );
  const [hireModalOpen, setHireModalOpen] = useState(false);
  const [achievementsOpen, setAchievementsOpen] = useState(false);
  const [profileTab, setProfileTab] = useState<ProfileTabId>("overview");

  const fileInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  const [uploadingPfp, setUploadingPfp] = useState(false);
  const [copiedCid, setCopiedCid] = useState(false);
  const [inspectOpen, setInspectOpen] = useState(false);
  const [inspectJson, setInspectJson] = useState<string>("");
  const [addModalOpen, setAddModalOpen] = useState(false);

  // Add project form state
  const [pTitle, setPTitle] = useState("");
  const [pTagline, setPTagline] = useState("");
  const [pRole, setPRole] = useState("Lead Developer");
  const [pSummary, setPSummary] = useState("");
  const [pTags, setPTags] = useState("Solidity, Foundry, TEIZA");
  const [pRepo, setPRepo] = useState("");
  const [pLive, setPLive] = useState("");
  const [pContract, setPContract] = useState("");
  const [pCoverUri, setPCoverUri] = useState<string | undefined>(undefined);
  const [savingProject, setSavingProject] = useState(false);

  const assetTotals = useMemo(() => {
    const entries: Array<{ symbol: AssetSymbol; amount: number; usd: number }> = (
      ["MYRC", "USDC", "TEIZA"] as AssetSymbol[]
    )
      .map((symbol) => {
        const amount = profile.earningsByAsset[symbol] ?? 0;
        return { symbol, amount, usd: Math.round(amount * ASSET_USD_RATE[symbol]) };
      })
      .filter((e) => e.amount > 0);
    const totalUsd = entries.reduce((a, b) => a + b.usd, 0) || 1;
    return { entries, totalUsd };
  }, [profile]);

  const timeline = useMemo(() => {
    const items: Array<{ id: string; date: string; kind: string; title: string; sub: string; meta: string }> = [];
    for (const c of profile.credentials) {
      items.push({
        id: c.id,
        date: c.issuedAt,
        kind: c.kind.toUpperCase(),
        title: c.title,
        sub: c.issuer,
        meta: c.awardAmount > 0 ? `+${fmtNumber(c.awardAmount)} ${c.assetSymbol}` : `Token #${c.tokenId}`,
      });
    }
    for (const p of profile.projects) {
      items.push({
        id: p.id,
        date: p.shippedAt,
        kind: "PROJECT",
        title: p.title,
        sub: p.role,
        meta: shortCid(p.ipfsCid),
      });
    }
    return items.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [profile]);

  async function uploadImageToIpfs(file: File): Promise<string | null> {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/ipfs/file", { method: "POST", body: fd });
    const data = (await res.json()) as { ok?: boolean; uri?: string; error?: string };
    if (!res.ok || !data.ok || !data.uri) {
      onToast(data.error || "IPFS upload failed", "danger");
      return null;
    }
    return data.uri;
  }

  async function handlePfpChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !address) return;
    setUploadingPfp(true);
    try {
      const uri = await uploadImageToIpfs(file);
      if (!uri) return;
      const res = await updateAvatar(address, uri, getProvider());
      if (!res.ok) {
        onToast(res.error || "Failed to update PFP", "danger");
        return;
      }
      onToast(`PFP pinned to IPFS (${shortCid(res.ipfsCid)})`, "success");
    } finally {
      setUploadingPfp(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleCoverChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const uri = await uploadImageToIpfs(file);
    if (uri) {
      setPCoverUri(uri);
      onToast("Project cover pinned to IPFS", "info");
    }
  }

  async function handleAddProject() {
    if (!address) {
      openModal();
      return;
    }
    setSavingProject(true);
    try {
      const res = await addPortfolioProject(address, {
        title: pTitle,
        tagline: pTagline,
        role: pRole,
        summary: pSummary,
        tags: pTags.split(",").map((s) => s.trim()).filter(Boolean),
        repoUrl: pRepo,
        liveUrl: pLive,
        deployedContract: pContract,
        coverUri: pCoverUri,
        provider: getProvider(),
      });
      if (!res.ok) {
        onToast(res.error || "Could not save project", "danger");
        return;
      }
      onToast(`Pinned project to IPFS · ${shortCid(res.ipfsCid)}`, "success");
      setPTitle("");
      setPTagline("");
      setPSummary("");
      setPRepo("");
      setPLive("");
      setPContract("");
      setPCoverUri(undefined);
      setAddModalOpen(false);
    } finally {
      setSavingProject(false);
    }
  }

  async function openIpfsInspector() {
    const fallback = {
      "@context": ["https://www.w3.org/2018/credentials/v1"],
      type: "SphereXBuilderProfile",
      did: profile.did,
      handle: `${profile.handle}.teiza`,
      wallet: profile.address,
      avatarUri: profile.avatarUri ?? null,
      ipfsCid: profile.ipfsCid ?? null,
      tier: TIER_META[profile.tier].label,
      ssdidCommitment: profile.credentialCommitment ?? null,
      projects: profile.projects.map((p) => ({
        title: p.title,
        ipfsCid: p.ipfsCid,
        deployedContract: p.deployedContract ?? null,
      })),
      credentials: profile.credentials.length,
    };

    if (profile.ipfsCid) {
      try {
        const res = await fetch(`/api/ipfs/${profile.ipfsCid}`);
        if (res.ok) {
          const text = await res.text();
          setInspectJson(text);
          setInspectOpen(true);
          return;
        }
      } catch {
        // show reconstructed manifest
      }
    }
    setInspectJson(JSON.stringify(fallback, null, 2));
    setInspectOpen(true);
  }

  return (
    <div className="space-y-6">
      {/* Onboarding banner when signed in with no profile yet, or preview switcher when signed out */}
      {!ownProfile && address ? (
        <div className="space-y-4 rounded-3xl bg-surface p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-inset px-3 py-1 font-mono text-[10px] font-medium uppercase tracking-wider text-fgSecondary">
                {t("portfolio.newAccount")}
              </span>
              <h2 className="mt-3 text-xl font-semibold tracking-tight text-fg">
                {t("portfolio.welcomeClaim")}
              </h2>
              <p className="mt-1.5 max-w-xl text-xs leading-relaxed text-fgSecondary sm:text-sm">
                Signed in as{" "}
                <span className="font-mono text-fg">{email ?? shortAddr(address)}</span>. You
                haven&apos;t claimed a <span className="font-medium text-fg">.teiza</span> handle yet —
                set up your profile to unlock PFP upload, projects, certificates, and TVET badges.
                Below is a live example portfolio.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onGoToPassport}
                className="inline-flex items-center gap-2 rounded-xl bg-cta px-5 py-2.5 text-xs font-semibold text-ctaFg transition hover:bg-ctaHover"
              >
                <Pencil className="h-3.5 w-3.5" />
                {t("portfolio.claimAndEdit")}
              </button>
              <button
                type="button"
                onClick={openModal}
                aria-label="Account settings"
                title="Account Settings"
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-inset text-fgSecondary transition hover:bg-elevated hover:text-fg"
              >
                <Settings className="h-4 w-4" />
              </button>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-inset px-4 py-3 text-xs">
            <span className="text-fgMuted">{t("portfolio.examplePreview")}</span>
            {["amira", "nurul", "hakim", "farrukh"]
              .map((h) => builders.find((b) => b.handle === h))
              .filter((b): b is BuilderProfile => Boolean(b))
              .map((b) => (
                <button
                  key={b.handle}
                  type="button"
                  onClick={() => setPreviewHandle(b.handle)}
                  className={`rounded-full px-3 py-1 font-medium transition ${
                    profile.handle === b.handle
                      ? "bg-cta text-ctaFg"
                      : "bg-surface text-fgSecondary hover:text-fg"
                  }`}
                >
                  {b.handle}.teiza
                </button>
              ))}
          </div>
        </div>
      ) : !ownProfile ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-surface px-4 py-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-fgMuted">Previewing Portfolio:</span>
            {["amira", "nurul", "hakim", "farrukh"]
              .map((h) => builders.find((b) => b.handle === h))
              .filter((b): b is BuilderProfile => Boolean(b))
              .map((b) => (
                <button
                  key={b.handle}
                  type="button"
                  onClick={() => setPreviewHandle(b.handle)}
                  className={`rounded-full px-3 py-1 font-medium transition ${
                    profile.handle === b.handle
                      ? "bg-cta text-ctaFg"
                      : "bg-inset text-fgSecondary hover:text-fg"
                  }`}
                >
                  {b.handle}.teiza
                </button>
              ))}
          </div>
          <Link
            href="/signin?next=%2Fapp%3Ftab%3Dportfolio"
            className="text-xs font-medium text-fg underline underline-offset-4 hover:text-success"
          >
            Sign In →
          </Link>
        </div>
      ) : null}

      {/* Flagship Portfolio Hero Card */}
      <section className="rounded-3xl bg-surface p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-start">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <div className="relative w-fit">
              <BuilderAvatar
                seed={profile.handle}
                avatarUri={profile.avatarUri}
                size="xl"
                tier={profile.tier}
              />
              {isOwner && (
                <>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={handlePfpChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={uploadingPfp}
                    onClick={() => fileInputRef.current?.click()}
                    title="Upload PFP to IPFS"
                    className="absolute -bottom-1 -left-1 flex h-8 w-8 items-center justify-center rounded-xl bg-cta text-ctaFg shadow-lg transition hover:bg-ctaHover disabled:opacity-50"
                  >
                    <Camera className="h-3.5 w-3.5" />
                  </button>
                </>
              )}
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-inset px-2.5 py-0.5 font-mono text-[10px] text-fgSecondary">
                  {profile.did}
                </span>
                <span className="rounded-full bg-inset px-2.5 py-0.5 font-mono text-[10px] text-fgSecondary">
                  {profile.category || "Engineer"}
                </span>
                <TvetBadge tvet={profile.tvet} linkToVerify />
                <span className="rounded-full bg-inset px-2.5 py-0.5 font-mono text-[10px] text-fg">
                  {reputation.rank} · {reputation.score}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-inset px-2.5 py-0.5 text-[10px] text-fgSecondary">
                  <span className={`h-1.5 w-1.5 rounded-full ${AVAILABILITY_META[profile.availability || "available"].dotClass}`} />
                  {AVAILABILITY_META[profile.availability || "available"].short}
                  {profile.hourlyRateUsd ? ` · $${profile.hourlyRateUsd}/hr` : ""}
                </span>
              </div>

              <h1 className="mt-2.5 flex flex-wrap items-center gap-2 text-2xl font-semibold tracking-tight text-fg sm:text-4xl">
                <span>{profile.handle}.teiza</span>
                <VerifiedBadge tier={profile.tier} issuerLabel={profile.issuerLabel} size="lg" />
              </h1>
              <p className="mt-0.5 text-xs text-fgMuted sm:text-sm">
                {profile.displayName} · {profile.location}
              </p>
              <p className="mt-2.5 max-w-2xl text-xs leading-relaxed text-fgSecondary sm:text-sm">
                {profile.bio}
              </p>

              <div className="mt-3.5 flex flex-wrap gap-1.5">
                {profile.skills.map((s) => (
                  <span key={s} className="rounded-md bg-inset px-2.5 py-1 text-[11px] text-fgSecondary">
                    {s}
                  </span>
                ))}
              </div>

              {profile.tvet && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-inset px-4 py-2.5 text-xs">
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
                  <div className="flex items-center gap-2 font-mono text-[10px]">
                    <span className={profile.tvet.verified ? "text-success" : "text-fgMuted"}>
                      {profile.tvet.verified ? "Verified · 0B PII" : "Pending Verification"}
                    </span>
                    {profile.tvet.certCode && (
                      <Link
                        href={`/verify/${profile.tvet.certCode}`}
                        className="text-fg underline"
                      >
                        Verify
                      </Link>
                    )}
                  </div>
                </div>
              )}

              {/* Badge Showcase Strip */}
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
                  className="inline-flex items-center gap-1 rounded-full bg-inset px-3 py-1 text-[11px] font-medium text-fgSecondary transition hover:bg-elevated hover:text-fg"
                >
                  {t("portfolio.viewAllAchievements")} ({unlockedAchievements.length}/{achievements.length}) →
                </button>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap gap-2">
            {isOwner ? (
              <>
                <select
                  aria-label="Availability status"
                  value={profile.availability || "available"}
                  onChange={(e) => {
                    const next = e.target.value as AvailabilityStatus;
                    if (address) updateAvailability(address, next);
                    onToast(`Status set to ${AVAILABILITY_META[next].short}`, "info");
                  }}
                  className="rounded-xl bg-inset px-3 py-2.5 text-xs font-medium text-fg outline-none hover:bg-elevated"
                >
                  <option value="available">Available</option>
                  <option value="sovra-rfp">Open to SOVRA RFPs</option>
                  <option value="booked">Booked</option>
                </select>
                <button
                  type="button"
                  onClick={onGoToPassport}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-inset px-3.5 py-2.5 text-xs font-medium text-fg hover:bg-elevated"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  {t("portfolio.editProfile")}
                </button>
                <button
                  type="button"
                  onClick={() => setAddModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-cta px-4 py-2.5 text-xs font-medium text-ctaFg hover:bg-ctaHover"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {t("portfolio.addProject")}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setHireModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-cta px-4 py-2.5 text-xs font-medium text-ctaFg hover:bg-ctaHover"
              >
                {t("portfolio.hireEscrow")}
              </button>
            )}
            <button
              type="button"
              onClick={openIpfsInspector}
              className="inline-flex items-center gap-1.5 rounded-xl bg-inset px-3.5 py-2.5 text-xs font-medium text-fg hover:bg-elevated"
            >
              <FileJson className="h-3.5 w-3.5" />
              {t("portfolio.ipfsRecord")}
            </button>
            <Link
              href={`/u/${profile.handle}`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-inset px-3.5 py-2.5 text-xs font-medium text-fg hover:bg-elevated"
            >
              {t("portfolio.publicLink")}
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
            {Boolean(address) && (
              <button
                type="button"
                onClick={openModal}
                aria-label="Wallet and account settings"
                title="Wallet & Account Settings"
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-inset text-fgSecondary transition hover:bg-elevated hover:text-fg"
              >
                <Settings className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Decentralized Storage Proof Bar */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-inset px-4 py-3 text-xs">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <span className="inline-flex items-center gap-1.5 font-medium text-fg">
              <Database className="h-3.5 w-3.5 text-success" />
              Storage: IPFS CIDv1 + TEIZA Devnet
            </span>
            <button
              type="button"
              onClick={() => {
                if (!profile.ipfsCid) return;
                navigator.clipboard?.writeText(`ipfs://${profile.ipfsCid}`).catch(() => {});
                setCopiedCid(true);
                setTimeout(() => setCopiedCid(false), 1500);
                onToast("Copied IPFS URI", "info");
              }}
              className="inline-flex items-center gap-1.5 font-mono text-[11px] text-fgSecondary hover:text-fg"
            >
              {copiedCid ? <Check className="h-3 w-3 text-success" /> : <Copy className="h-3 w-3" />}
              ipfs://{shortCid(profile.ipfsCid)}
            </button>
          </div>
          <a
            href={`${TEIZA_DEVNET.explorerUrl}/address/${profile.address}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-mono text-[11px] text-fgSecondary hover:text-fg"
          >
            {shortAddr(profile.address)}
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </section>

      {/* KPI Strip */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl bg-surface p-5">
          <div className="text-[10px] font-medium uppercase tracking-wider text-fgMuted">
            {t("portfolio.verifiedEarnings")}
          </div>
          <div className="mt-1.5 font-mono text-2xl font-semibold text-success tabular-nums">
            {fmtUsd(profile.totalEarnedUsd)}
          </div>
        </div>
        <div className="rounded-2xl bg-surface p-5">
          <div className="text-[10px] font-medium uppercase tracking-wider text-fgMuted">
            {t("portfolio.shippedProjects")}
          </div>
          <div className="mt-1.5 font-mono text-2xl font-semibold text-fg tabular-nums">
            {profile.projects.length}
          </div>
        </div>
        <div className="rounded-2xl bg-surface p-5">
          <div className="text-[10px] font-medium uppercase tracking-wider text-fgMuted">
            {t("portfolio.soulboundBadges")}
          </div>
          <div className="mt-1.5 font-mono text-2xl font-semibold text-fg tabular-nums">
            {profile.credentials.length}
          </div>
        </div>
        <div className="rounded-2xl bg-surface p-5">
          <div className="text-[10px] font-medium uppercase tracking-wider text-fgMuted">
            {t("portfolio.teizaContracts")}
          </div>
          <div className="mt-1.5 font-mono text-2xl font-semibold text-fg tabular-nums">
            {profile.contractsDeployed.length}
          </div>
        </div>
      </section>

      {/* Profile Section Tabs */}
      <nav
        aria-label="Portfolio sections"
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

      {/* Analytics Row: DottedAreaChart + Asset Breakdown (Overview) */}
      {profileTab === "overview" && (
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-3xl bg-surface p-6 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-fg">{t("portfolio.cumulativeEarnings")}</h2>
              <p className="text-xs text-fgMuted">Hover or scrub to inspect verified payout milestones.</p>
            </div>
            <span className="rounded-full bg-inset px-2.5 py-1 font-mono text-[10px] text-success">
              On-Chain Audit
            </span>
          </div>
          <DottedAreaChart
            points={profile.earningsHistory}
            tone="success"
            formatValue={(v) => fmtUsd(Math.round(v))}
            headerLabel="Total Verified Payouts (USD Est.)"
          />
        </div>

        <div className="flex flex-col justify-between rounded-3xl bg-surface p-6 lg:col-span-5">
          <div>
            <h2 className="text-base font-semibold text-fg">{t("portfolio.assetSplit")}</h2>
            <p className="mt-0.5 text-xs text-fgMuted">
              Earned across MYRC, USDC, and TEIZA zero-yield pools.
            </p>

            {/* Stacked proportion bar */}
            <div className="mt-5 flex h-2.5 w-full overflow-hidden rounded-full bg-inset">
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

            <div className="mt-4 space-y-2.5">
              {assetTotals.entries.length === 0 ? (
                <div className="rounded-xl bg-inset p-4 text-xs text-fgMuted">
                  No payouts earned yet.
                </div>
              ) : (
                assetTotals.entries.map((e) => {
                  const pct = Math.round((e.usd / assetTotals.totalUsd) * 100);
                  return (
                    <div
                      key={e.symbol}
                      className="flex items-center justify-between rounded-xl bg-inset px-3.5 py-2.5 text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{
                            backgroundColor:
                              e.symbol === "MYRC"
                                ? "var(--success)"
                                : e.symbol === "USDC"
                                  ? "var(--fg-primary)"
                                  : "var(--fg-muted)",
                          }}
                        />
                        <span className="font-semibold text-fg">{e.symbol}</span>
                        <span className="font-mono text-[10px] text-fgMuted">{pct}%</span>
                      </div>
                      <div className="text-right font-mono tabular-nums">
                        <div className="font-medium text-fg">{fmtNumber(e.amount)}</div>
                        <div className="text-[10px] text-fgMuted">{fmtUsd(e.usd)}</div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {isOwner && account && (
            <div className="mt-4 flex items-center justify-between rounded-xl bg-inset px-3.5 py-2.5 font-mono text-[11px] text-fgSecondary">
              <span className="font-sans text-fgMuted">Live Devnet Wallet</span>
              <span className="text-fg">
                {account.balanceFormatted} TTT · {account.recentTxCount} txs
              </span>
            </div>
          )}
        </div>
      </section>
      )}

      {/* Shipped Projects & Case Studies (Projects Tab) */}
      {profileTab === "projects" && (
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-fg">
              Shipped Projects &amp; Case Studies ({profile.projects.length})
            </h2>
            <p className="text-xs text-fgMuted">
              Project manifests and cover assets pinned to IPFS with optional TEIZA Devnet contract links.
            </p>
          </div>
          {isOwner && (
            <button
              type="button"
              onClick={() => setAddModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-cta px-4 py-2 text-xs font-medium text-ctaFg hover:bg-ctaHover"
            >
              <Plus className="h-3.5 w-3.5" />
              {t("portfolio.addCaseStudy")}
            </button>
          )}
        </div>

        {profile.projects.length === 0 ? (
          <div className="rounded-3xl bg-surface p-12 text-center text-xs text-fgMuted">
            {t("portfolio.noProjects")}
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {profile.projects.map((p) => {
              const coverSrc = clientResolveIpfsUrl(p.coverUri);
              return (
                <article
                  key={p.id}
                  className="flex flex-col overflow-hidden rounded-3xl bg-surface transition hover:bg-rowHover"
                >
                  <div className="relative h-40 w-full overflow-hidden bg-inset">
                    {coverSrc ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={coverSrc} alt={p.title} className="h-full w-full object-cover opacity-80" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center font-mono text-xs text-fgMuted">
                        ipfs://{shortCid(p.ipfsCid)}
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-surface via-surface/30 to-transparent" />
                    <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between gap-2">
                      <span className="rounded-full bg-canvas/85 px-2.5 py-0.5 text-[10px] font-medium text-fg backdrop-blur-sm">
                        {p.role}
                      </span>
                      {p.verifiedOnTeiza && (
                        <span
                          className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[9px] font-medium uppercase text-success backdrop-blur-sm"
                          style={{ backgroundColor: "var(--success-bg)" }}
                        >
                          <Check className="h-2.5 w-2.5" />
                          TEIZA Verified
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <h3 className="text-base font-semibold text-fg">{p.title}</h3>
                      <p className="mt-1 text-xs font-medium text-fgSecondary">{p.tagline}</p>
                      <p className="mt-2.5 text-xs leading-relaxed text-fgMuted">{p.summary}</p>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {p.tags.map((t) => (
                          <span key={t} className="rounded-md bg-inset px-2 py-0.5 text-[10px] text-fgSecondary">
                            {t}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-2 pt-2 text-[11px]">
                      <div className="flex flex-wrap items-center gap-3">
                        {p.repoUrl && (
                          <a
                            href={p.repoUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-medium text-fg hover:underline"
                          >
                            Code
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                        {p.liveUrl && (
                          <a
                            href={p.liveUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-medium text-fg hover:underline"
                          >
                            <Globe className="h-3 w-3" />
                            Demo
                          </a>
                        )}
                        {p.deployedContract && (
                          <a
                            href={`${TEIZA_DEVNET.explorerUrl}/address/${p.deployedContract}`}
                            target="_blank"
                            rel="noreferrer"
                            className="font-mono text-fgSecondary hover:text-fg"
                          >
                            {shortAddr(p.deployedContract)}
                          </a>
                        )}
                      </div>
                      <span className="font-mono text-[10px] text-fgMuted">
                        {shortCid(p.ipfsCid)}
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
      )}

      {/* V2 Reputation, Achievements, Certificates, Heatmap, Experience & Endorsements */}
      <PortfolioV2Sections
        profile={profile}
        isOwner={isOwner}
        activeSection={profileTab === "projects" ? "none" : profileTab}
        onToast={onToast}
        openHireModal={hireModalOpen}
        onCloseHireModal={() => setHireModalOpen(false)}
      />

      <AchievementsModal
        open={achievementsOpen}
        onClose={() => setAchievementsOpen(false)}
        profile={profile}
        isOwner={isOwner}
        onToast={onToast}
      />

      {/* Proof-of-Work & Credentials Timeline (Projects Tab) */}
      {profileTab === "projects" && (
      <section className="rounded-3xl bg-surface p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Award className="h-4 w-4 text-fg" />
            <h2 className="text-base font-semibold text-fg">{t("portfolio.timelineTitle")}</h2>
          </div>
          <span className="font-mono text-[10px] text-fgMuted">{timeline.length} events</span>
        </div>

        <div className="mt-4 space-y-2">
          {timeline.map((item) => (
            <div
              key={item.id}
              className="flex flex-col justify-between gap-2 rounded-2xl bg-inset px-4 py-3 text-xs sm:flex-row sm:items-center"
            >
              <div className="flex items-center gap-3">
                <span className="inline-flex w-24 shrink-0 items-center justify-center rounded-md bg-surface px-2 py-1 font-mono text-[9px] font-medium uppercase text-fgSecondary">
                  <Lock className="mr-1 h-2.5 w-2.5" />
                  {item.kind}
                </span>
                <div>
                  <div className="font-semibold text-fg">{item.title}</div>
                  <div className="text-[11px] text-fgMuted">{item.sub}</div>
                </div>
              </div>
              <div className="text-left font-mono text-[11px] sm:text-right">
                <div className="font-medium text-success">{item.meta}</div>
                <div className="text-[10px] text-fgMuted">
                  {new Date(item.date).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
      )}

      {/* Add Project Modal */}
      {addModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 backdrop-blur-sm md:items-center md:p-4"
          onClick={() => setAddModalOpen(false)}
        >
          <div
            className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-surface p-6 shadow-2xl md:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-fg">Publish Portfolio Project</h2>
                <p className="text-[11px] text-fgMuted">
                  Pinned to IPFS CIDv1 &amp; anchored via SphereXIdentity.addProject()
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="rounded-xl bg-inset p-2 text-fgSecondary hover:text-fg"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <input
                type="text"
                placeholder="Project Title"
                value={pTitle}
                onChange={(e) => setPTitle(e.target.value)}
                className="w-full rounded-xl bg-inset px-3.5 py-2.5 text-xs text-fg outline-none placeholder:text-fgMuted"
              />
              <input
                type="text"
                placeholder="One-line tagline"
                value={pTagline}
                onChange={(e) => setPTagline(e.target.value)}
                className="w-full rounded-xl bg-inset px-3.5 py-2.5 text-xs text-fg outline-none placeholder:text-fgMuted"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  placeholder="Your Role"
                  value={pRole}
                  onChange={(e) => setPRole(e.target.value)}
                  className="w-full rounded-xl bg-inset px-3.5 py-2.5 text-xs text-fg outline-none placeholder:text-fgMuted"
                />
                <input
                  type="text"
                  placeholder="Tags (comma-separated)"
                  value={pTags}
                  onChange={(e) => setPTags(e.target.value)}
                  className="w-full rounded-xl bg-inset px-3.5 py-2.5 text-xs text-fg outline-none placeholder:text-fgMuted"
                />
              </div>
              <textarea
                rows={3}
                placeholder="What problem did you solve and how does it run on TEIZA?"
                value={pSummary}
                onChange={(e) => setPSummary(e.target.value)}
                className="w-full rounded-xl bg-inset px-3.5 py-2.5 text-xs text-fg outline-none placeholder:text-fgMuted"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="url"
                  placeholder="GitHub URL"
                  value={pRepo}
                  onChange={(e) => setPRepo(e.target.value)}
                  className="w-full rounded-xl bg-inset px-3.5 py-2.5 text-xs text-fg outline-none placeholder:text-fgMuted"
                />
                <input
                  type="url"
                  placeholder="Live Demo URL"
                  value={pLive}
                  onChange={(e) => setPLive(e.target.value)}
                  className="w-full rounded-xl bg-inset px-3.5 py-2.5 text-xs text-fg outline-none placeholder:text-fgMuted"
                />
              </div>
              <input
                type="text"
                placeholder="Deployed TEIZA Devnet Contract (0x...)"
                value={pContract}
                onChange={(e) => setPContract(e.target.value)}
                className="w-full rounded-xl bg-inset px-3.5 py-2.5 font-mono text-xs text-fg outline-none placeholder:text-fgMuted"
              />

              <div className="flex items-center justify-between rounded-xl bg-inset px-3.5 py-2.5 text-xs">
                <span className="text-fgSecondary">
                  {pCoverUri ? "Cover image pinned to IPFS" : "Optional cover image (PNG/JPG)"}
                </span>
                <input
                  ref={coverInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={handleCoverChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => coverInputRef.current?.click()}
                  className="rounded-lg bg-surface px-3 py-1 text-[11px] font-medium text-fg hover:bg-elevated"
                >
                  {pCoverUri ? "Replace" : "Upload"}
                </button>
              </div>

              <button
                type="button"
                disabled={savingProject}
                onClick={handleAddProject}
                className="w-full rounded-xl bg-cta py-3 text-xs font-medium text-ctaFg hover:bg-ctaHover disabled:opacity-50"
              >
                {savingProject ? "Pinning to IPFS…" : "Pin to IPFS & Publish Project"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Raw IPFS JSON Inspector Modal */}
      {inspectOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => setInspectOpen(false)}
        >
          <div
            className="max-h-[90dvh] w-full max-w-xl overflow-y-auto rounded-t-3xl bg-surface p-5 pb-safe shadow-2xl sm:rounded-3xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-fg">IPFS Profile Manifest</h2>
                <p className="font-mono text-[10px] text-fgMuted">
                  ipfs://{profile.ipfsCid ?? "local"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectOpen(false)}
                className="rounded-xl bg-inset p-2 text-fgSecondary hover:text-fg"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <pre className="mt-4 overflow-x-auto rounded-2xl bg-code p-4 text-[11px] text-fgSecondary">
              <code>{inspectJson}</code>
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
