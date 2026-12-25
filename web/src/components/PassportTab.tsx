"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  Award,
  Camera,
  Check,
  Copy,
  Database,
  Download,
  ExternalLink,
  GraduationCap,
  Lock,
  Settings,
  ShieldCheck,
  Sparkles,
  Wallet,
} from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useSphereStore } from "@/lib/sphereStore";
import { getHandleQuote } from "@/lib/handlePricing";
import { TEIZA_DEVNET } from "@/lib/teiza";
import {
  BUILDER_CATEGORIES,
  SUPPORTED_COUNTRIES,
  TIER_META,
  TVET_LEVELS,
  fmtNumber,
  fmtUsd,
  inferCountryFromLocation,
  isMalaysianProfile,
  shortAddr,
  shortCid,
  type BuilderCategory,
  type ComplianceTier,
  type TvetAuthority,
  type TvetLevel,
} from "@/lib/types";
import { BuilderAvatar } from "./BuilderAvatar";
import { VerifiedBadge } from "./VerifiedBadge";
import { useWallet } from "./WalletContext";

interface PassportTabProps {
  onToast: (msg: string, tone?: "success" | "info" | "danger") => void;
}

const ISSUER_OPTIONS = [
  { tier: 1 as ComplianceTier, issuer: "IT Park Dushanbe", label: "Verify Tier 1 · IT Park Resident" },
  { tier: 1 as ComplianceTier, issuer: "Malaysia Digital Talent", label: "Verify Tier 1 · University / Digital Talent" },
  { tier: 2 as ComplianceTier, issuer: "TEIZA Consortium", label: "Upgrade Tier 2 · SOVRA Consortium Pass" },
];

export function PassportTab({ onToast }: PassportTabProps) {
  const { address, email, account, openModal, getProvider } = useWallet();
  const { t } = useI18n();
  const {
    verificationClaims,
    handleVouchers,
    getProfileByAddress,
    registerOrUpdateProfile,
    renewHandle,
    updateAvatar,
    attachTvetCredential,
    submitTierVerificationClaim,
  } = useSphereStore();

  const profile = getProfileByAddress(address);
  const pfpRef = useRef<HTMLInputElement>(null);

  const [handle, setHandle] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [category, setCategory] = useState<BuilderCategory>("Engineer");
  const [bio, setBio] = useState("");
  const [location, setLocation] = useState("");
  const [country, setCountry] = useState("OTHER");
  const [skillsText, setSkillsText] = useState("Solidity, Foundry, TypeScript");
  const [github, setGithub] = useState("");
  const [xHandle, setXHandle] = useState("");
  const [website, setWebsite] = useState("");
  const [hourlyRate, setHourlyRate] = useState("");
  const [voucherCode, setVoucherCode] = useState("");
  const [renewing, setRenewing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingPfp, setUploadingPfp] = useState(false);
  const [copied, setCopied] = useState(false);

  // TVET Malaysia credential form
  const [showTvetForm, setShowTvetForm] = useState(false);
  const [tvetLevel, setTvetLevel] = useState<TvetLevel>("DKM (L4)");
  const [tvetAuthority, setTvetAuthority] = useState<TvetAuthority>("JPK");
  const [tvetNoss, setTvetNoss] = useState("");
  const [tvetField, setTvetField] = useState("");
  const [tvetInstitution, setTvetInstitution] = useState("");
  const [tvetSerial, setTvetSerial] = useState("");
  const [tvetProofUrl, setTvetProofUrl] = useState("");
  const [tierProofUrl, setTierProofUrl] = useState("");
  const [savingTvet, setSavingTvet] = useState(false);

  useEffect(() => {
    if (profile) {
      setHandle(profile.handle);
      setDisplayName(profile.displayName);
      setCategory(profile.category ?? "Engineer");
      setBio(profile.bio);
      setLocation(profile.location);
      setCountry(profile.country || inferCountryFromLocation(profile.location));
      setSkillsText(profile.skills.join(", "));
      setGithub(profile.github ?? "");
      setXHandle(profile.xHandle ?? "");
      setWebsite(profile.website ?? "");
      setHourlyRate(profile.hourlyRateUsd ? String(profile.hourlyRateUsd) : "");
    } else {
      setHandle("");
      setDisplayName("");
      setCategory("Engineer");
      setBio("");
      setLocation("");
      setCountry("OTHER");
      setSkillsText("Solidity, Foundry, TypeScript");
      setGithub("");
      setXHandle("");
      setWebsite("");
      setHourlyRate("");
    }
  }, [profile]);

  if (!address) {
    return (
      <div className="rounded-3xl bg-surface px-6 py-16 text-center sm:p-20">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-inset text-fg">
          <Wallet className="h-5 w-5" />
        </div>
        <h2 className="mt-4 text-xl font-semibold text-fg">{t("passport.connectTitle")}</h2>
        <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-fgSecondary sm:text-sm">
          {t("passport.connectSubtitle")}
        </p>
        <Link
          href="/signin?next=%2Fapp%3Ftab%3Dpassport"
          className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-cta px-6 py-3 text-xs font-medium text-ctaFg transition hover:bg-ctaHover"
        >
          {t("passport.signInConnect")}
        </Link>
      </div>
    );
  }

  async function handlePfpUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !address) return;
    if (!profile) {
      onToast("Claim your .teiza handle first before uploading a PFP.", "info");
      if (pfpRef.current) pfpRef.current.value = "";
      return;
    }
    setUploadingPfp(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const up = await fetch("/api/ipfs/file", { method: "POST", body: fd });
      const json = (await up.json()) as { ok?: boolean; uri?: string; error?: string };
      if (!up.ok || !json.ok || !json.uri) {
        onToast(json.error || "PFP upload failed", "danger");
        return;
      }
      const res = await updateAvatar(address, json.uri, getProvider());
      if (!res.ok) {
        onToast(res.error || "Claim your .teiza handle first", "danger");
        return;
      }
      onToast(`PFP pinned to IPFS (${shortCid(res.ipfsCid)})`, "success");
    } finally {
      setUploadingPfp(false);
      if (pfpRef.current) pfpRef.current.value = "";
    }
  }

  async function handleSaveProfile() {
    if (!address) return;
    setSaving(true);
    try {
      const parsedRate = hourlyRate.trim() ? Number(hourlyRate) : undefined;
      const res = await registerOrUpdateProfile({
        address,
        handle,
        displayName,
        category,
        bio,
        location,
        country,
        skills: skillsText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        github,
        xHandle,
        website,
        hourlyRateUsd:
          parsedRate !== undefined && Number.isFinite(parsedRate) && parsedRate > 0
            ? parsedRate
            : undefined,
        voucherCode: voucherCode.trim() || undefined,
        provider: getProvider(),
      });
      if (!res.ok) {
        onToast(res.error || "Could not save profile", "danger");
        return;
      }
      setVoucherCode("");
      onToast(
        res.voucherApplied
          ? `Claimed ${res.profile?.handle}.teiza via voucher ${res.voucherApplied} (0 MYRC) · IPFS ${shortCid(res.ipfsCid)}`
          : res.paidMyrc && res.paidMyrc > 0
            ? `Claimed ${res.profile?.handle}.teiza (${res.paidMyrc} MYRC / yr) · IPFS ${shortCid(res.ipfsCid)}`
            : `Saved ${res.profile?.handle}.teiza · IPFS ${shortCid(res.ipfsCid)}`,
        "success"
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleRenew() {
    if (!address) return;
    setRenewing(true);
    try {
      const res = await renewHandle(address, getProvider());
      if (!res.ok) {
        onToast(res.error || "Could not renew handle", "danger");
        return;
      }
      onToast(
        `Renewed for +1 yr (${res.priceMyrc} MYRC) · Valid until ${
          res.newExpiry ? new Date(res.newExpiry).toLocaleDateString() : "next year"
        }`,
        "success"
      );
    } finally {
      setRenewing(false);
    }
  }

  function handleRequestTier(tier: ComplianceTier, issuer: string) {
    if (!address) return;
    const res = submitTierVerificationClaim({
      address,
      requestedTier: tier,
      issuerLabel: issuer,
      proofUrl: tierProofUrl || undefined,
    });
    if (!res.ok) {
      onToast(res.error || "Could not submit verification request", "danger");
      return;
    }
    setTierProofUrl("");
    onToast(`Tier ${tier} request submitted for admin approval (0 bytes PII on-chain)`, "success");
  }

  function exportVerifiablePresentation() {
    if (!profile) return;
    const vp = {
      "@context": ["https://www.w3.org/2018/credentials/v1"],
      type: ["VerifiablePresentation", "SphereXSovereignPassport"],
      holder: profile.did,
      wallet: profile.address,
      network: {
        name: TEIZA_DEVNET.name,
        chainId: TEIZA_DEVNET.chainId,
        rpcUrl: TEIZA_DEVNET.rpcUrl,
      },
      complianceTier: TIER_META[profile.tier].label,
      ssdidCommitment: profile.credentialCommitment ?? null,
      issuer: profile.issuerLabel ?? null,
      proofOfWorkCredentials: profile.credentials,
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(vp, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${profile.handle}-teiza-passport.json`;
    a.click();
    URL.revokeObjectURL(url);
    onToast("Exported W3C Verifiable Presentation JSON", "success");
  }

  function copyShareLink() {
    if (!profile) return;
    const url = `${window.location.origin}/u/${profile.handle}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
    onToast("Copied shareable portfolio URL", "info");
  }

  async function handleSaveTvet() {
    if (!address) return;
    setSavingTvet(true);
    try {
      const res = await attachTvetCredential({
        address,
        level: tvetLevel,
        nossCode: tvetNoss,
        field: tvetField,
        institution: tvetInstitution,
        authority: tvetAuthority,
        serialNumber: tvetSerial,
        proofUrl: tvetProofUrl || undefined,
        provider: getProvider(),
      });
      if (!res.ok) {
        onToast(res.error || "Could not submit TVET credential", "danger");
        return;
      }
      onToast(
        `TVET ${tvetLevel} submitted for admin verification · 0 bytes PII on-chain`,
        "success"
      );
      setShowTvetForm(false);
      setTvetSerial("");
      setTvetProofUrl("");
    } finally {
      setSavingTvet(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Identity Overview Header */}
      <div className="flex flex-col justify-between gap-5 rounded-3xl bg-surface p-6 sm:flex-row sm:items-center sm:p-8">
        <div className="flex items-center gap-4 min-w-0">
          <div className="relative shrink-0">
            <BuilderAvatar
              seed={profile?.handle || address}
              avatarUri={profile?.avatarUri}
              size="xl"
              tier={profile?.tier}
            />
            {profile && (
              <>
                <input
                  ref={pfpRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={handlePfpUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploadingPfp}
                  onClick={() => pfpRef.current?.click()}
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
              <span className="rounded-full bg-inset px-2.5 py-0.5 font-mono text-[10px] font-medium text-fgSecondary">
                {profile ? profile.did : "did:teiza:unregistered"}
              </span>
              {profile && (
                <span
                  className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase ${
                    profile.tier > 0 ? "text-success" : "bg-inset text-fgMuted"
                  }`}
                  style={profile.tier > 0 ? { backgroundColor: "var(--success-bg)" } : undefined}
                >
                  {TIER_META[profile.tier].short}
                </span>
              )}
            </div>
            <h1 className="mt-2.5 flex flex-wrap items-center gap-2 text-2xl font-semibold tracking-tight text-fg sm:text-3xl">
              <span className="truncate">{profile ? `${profile.handle}.teiza` : t("passport.claimHandleTitle")}</span>
              {profile && (
                <VerifiedBadge tier={profile.tier} issuerLabel={profile.issuerLabel} size="md" />
              )}
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs text-fgMuted">
              <span>{shortAddr(address)}</span>
              {email && <span>{email}</span>}
              {profile?.ipfsCid && (
                <span className="inline-flex items-center gap-1 text-success">
                  <Database className="h-3 w-3" />
                  ipfs://{shortCid(profile.ipfsCid)}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {profile && (
            <>
              <button
                type="button"
                onClick={copyShareLink}
                className="inline-flex items-center gap-1.5 rounded-xl bg-inset px-3.5 py-2.5 text-xs font-medium text-fg hover:bg-elevated"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? t("common.copied") : t("passport.copyLink")}
              </button>
              <button
                type="button"
                onClick={exportVerifiablePresentation}
                className="inline-flex items-center gap-1.5 rounded-xl bg-inset px-3.5 py-2.5 text-xs font-medium text-fg hover:bg-elevated"
              >
                <Download className="h-3.5 w-3.5" />
                {t("passport.exportW3c")}
              </button>
              <Link
                href={`/u/${profile.handle}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-cta px-4 py-2.5 text-xs font-medium text-ctaFg hover:bg-ctaHover"
              >
                {t("passport.publicResume")}
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </>
          )}
          <button
            type="button"
            onClick={openModal}
            aria-label="Wallet and account settings"
            title="Wallet & Account Settings"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-inset text-fgSecondary transition hover:bg-elevated hover:text-fg"
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Handle & Profile Editor */}
        <div className="space-y-6 lg:col-span-7">
          <div className="rounded-3xl bg-surface p-6">
            <h2 className="text-base font-semibold text-fg">
              {profile ? t("passport.profileMetadata") : t("passport.registerHandle")}
            </h2>
            <p className="mt-1 text-xs text-fgMuted">
              Bound on-chain via SphereXIdentity.sol on TEIZA Devnet (36854461).
            </p>

            <div className="mt-5 grid gap-3.5 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-fgSecondary">
                  {t("passport.handleLabel")}
                </label>
                <div className="flex items-center rounded-xl bg-inset px-3">
                  <input
                    type="text"
                    placeholder="yourname"
                    value={handle}
                    onChange={(e) => setHandle(e.target.value)}
                    className="w-full bg-transparent py-2.5 text-xs text-fg outline-none placeholder:text-fgMuted"
                  />
                  <span className="font-mono text-[11px] text-fgMuted">.teiza</span>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-fgSecondary">
                  {t("passport.displayNameLabel")}
                </label>
                <input
                  type="text"
                  placeholder="Your Name"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full rounded-xl bg-inset px-3.5 py-2.5 text-xs text-fg outline-none placeholder:text-fgMuted"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-fgSecondary">
                  {t("passport.locationLabel")}
                </label>
                <input
                  type="text"
                  placeholder="Kuala Lumpur, MY"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full rounded-xl bg-inset px-3.5 py-2.5 text-xs text-fg outline-none placeholder:text-fgMuted"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-fgSecondary">
                  Country / Region
                </label>
                <select
                  aria-label="Country or region"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-full rounded-xl bg-inset px-3.5 py-2.5 text-xs text-fg outline-none"
                >
                  {SUPPORTED_COUNTRIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.name} ({c.code})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-fgSecondary">
                  {t("passport.githubLabel")}
                </label>
                <input
                  type="text"
                  placeholder="octocat"
                  value={github}
                  onChange={(e) => setGithub(e.target.value)}
                  className="w-full rounded-xl bg-inset px-3.5 py-2.5 text-xs text-fg outline-none placeholder:text-fgMuted"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-fgSecondary">
                  {t("passport.xLabel")}
                </label>
                <div className="flex items-center rounded-xl bg-inset px-3">
                  <span className="font-mono text-[11px] text-fgMuted">@</span>
                  <input
                    type="text"
                    placeholder="yourhandle"
                    value={xHandle}
                    onChange={(e) => setXHandle(e.target.value)}
                    className="w-full bg-transparent py-2.5 pl-1 text-xs text-fg outline-none placeholder:text-fgMuted"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-fgSecondary">
                  {t("passport.websiteLabel")}
                </label>
                <input
                  type="url"
                  placeholder="https://yoursite.xyz"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  className="w-full rounded-xl bg-inset px-3.5 py-2.5 text-xs text-fg outline-none placeholder:text-fgMuted"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-fgSecondary">
                  {t("passport.hourlyRateLabel")}
                </label>
                <input
                  type="number"
                  min={0}
                  step={5}
                  placeholder="e.g. 90"
                  value={hourlyRate}
                  onChange={(e) => setHourlyRate(e.target.value)}
                  className="w-full rounded-xl bg-inset px-3.5 py-2.5 text-xs text-fg outline-none placeholder:text-fgMuted"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-fgSecondary">
                  {t("passport.categoryLabel")}
                </label>
                <select
                  aria-label="Builder category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as BuilderCategory)}
                  className="w-full rounded-xl bg-inset px-3.5 py-2.5 text-xs text-fg outline-none"
                >
                  {BUILDER_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-[11px] font-medium text-fgSecondary">
                  {t("passport.skillsLabel")}
                </label>
                <input
                  type="text"
                  value={skillsText}
                  onChange={(e) => setSkillsText(e.target.value)}
                  className="w-full rounded-xl bg-inset px-3.5 py-2.5 text-xs text-fg outline-none placeholder:text-fgMuted"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-[11px] font-medium text-fgSecondary">{t("passport.bioLabel")}</label>
                <textarea
                  rows={3}
                  placeholder="What are you building on TEIZA?"
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full rounded-xl bg-inset px-3.5 py-2.5 text-xs text-fg outline-none placeholder:text-fgMuted"
                />
              </div>
            </div>

            {(() => {
              const quote = getHandleQuote(handle);
              const isChangingHandle =
                !profile || profile.handle.toLowerCase() !== quote.normalized;
              const trimmedVoucher = voucherCode.trim().toUpperCase();
              const matchedVoucher = trimmedVoucher
                ? handleVouchers.find(
                    (v) => v.code.toUpperCase() === trimmedVoucher && v.remainingUses > 0
                  )
                : undefined;
              const voucherActive = Boolean(
                isChangingHandle && quote.eligibleForVoucher && matchedVoucher
              );
              const displayFee = voucherActive ? 0 : quote.priceMyrc;
              const currentQuote = profile ? getHandleQuote(profile.handle) : null;

              return (
                <div className="mt-5 space-y-3">
                  <div className="rounded-2xl bg-inset p-4 text-xs">
                    {isChangingHandle ? (
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <div className="font-mono text-[10px] uppercase tracking-wider text-fgMuted">
                              {t("passport.handleFeeLabel", { tier: quote.tierLabel })}
                            </div>
                            <div className="mt-1 font-medium text-fg">
                              {quote.reserved ? (
                                <span className="text-danger">{quote.reason}</span>
                              ) : voucherActive ? (
                                <span className="text-success">
                                  {t("passport.voucherApplied", { code: matchedVoucher?.code ?? "" })}
                                </span>
                              ) : (
                                <span>
                                  {displayFee} MYRC / year{" "}
                                  <span className="font-normal text-fgMuted">
                                    (5+ chars: 10 · 4 chars: 100 · 3 chars: 500)
                                  </span>
                                </span>
                              )}
                            </div>
                          </div>
                          {!quote.reserved && (
                            <span
                              className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-medium ${
                                voucherActive ? "text-success" : "bg-surface text-fg"
                              }`}
                              style={
                                voucherActive
                                  ? { backgroundColor: "var(--success-bg)" }
                                  : undefined
                              }
                            >
                              {displayFee} MYRC
                            </span>
                          )}
                        </div>

                        {quote.eligibleForVoucher && !quote.reserved && (
                          <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center">
                            <input
                              type="text"
                              placeholder={t("passport.voucherPlaceholder")}
                              value={voucherCode}
                              onChange={(e) => setVoucherCode(e.target.value)}
                              className="min-w-0 flex-1 rounded-xl bg-surface px-3 py-2 font-mono text-[11px] uppercase text-fg outline-none placeholder:normal-case placeholder:text-fgMuted"
                            />
                            {trimmedVoucher && !matchedVoucher && (
                              <span className="text-[11px] text-danger">
                                Invalid or exhausted code
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="font-mono text-[10px] uppercase tracking-wider text-fgMuted">
                            Active .teiza Registration
                          </div>
                          <div className="mt-1 text-fg">
                            <span className="font-medium text-success">0 MYRC</span> ·{" "}
                            {t("passport.freeMetadataUpdate")}
                            {profile?.handleExpiresAt && (
                              <span className="text-fgMuted">
                                {" "}
                                · Valid until{" "}
                                {new Date(profile.handleExpiresAt).toLocaleDateString()}
                              </span>
                            )}
                          </div>
                        </div>
                        {profile && currentQuote && (
                          <button
                            type="button"
                            disabled={renewing}
                            onClick={handleRenew}
                            className="rounded-xl bg-surface px-3.5 py-2 text-[11px] font-medium text-fg transition hover:bg-elevated disabled:opacity-50"
                          >
                            {renewing
                              ? t("common.loading")
                              : t("passport.renewOneYear", { price: currentQuote.priceMyrc })}
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={saving || quote.reserved}
                    onClick={handleSaveProfile}
                    className="inline-flex items-center gap-2 rounded-xl bg-cta px-5 py-2.5 text-xs font-medium text-ctaFg transition hover:bg-ctaHover disabled:opacity-50"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    {saving
                      ? t("common.loading")
                      : isChangingHandle
                        ? voucherActive
                          ? t("passport.redeemVoucherClaim")
                          : t("passport.payAndClaim", { price: displayFee })
                        : t("passport.saveFree")}
                  </button>
                </div>
              );
            })()}
          </div>

          {/* Soulbound Credentials Gallery */}
          <div className="rounded-3xl bg-surface p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-fg">
                  {t("passport.soulboundGallery")}
                </h2>
                <p className="mt-0.5 text-xs text-fgMuted">
                  Non-transferable Proof-of-Work badges minted atomically on payout or attestation.
                </p>
              </div>
              <span className="rounded-full bg-inset px-2.5 py-1 font-mono text-[11px] text-fgSecondary">
                {profile?.credentials.length ?? 0} Locked
              </span>
            </div>

            {!profile || profile.credentials.length === 0 ? (
              <div className="mt-4 rounded-2xl bg-inset p-8 text-center text-xs text-fgMuted">
                No Soulbound badges yet. Win a bounty or complete SSDID verification to mint your first.
              </div>
            ) : (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {profile.credentials.map((c) => (
                  <div key={c.id} className="rounded-2xl bg-inset p-4">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1 rounded-full bg-surface px-2 py-0.5 font-mono text-[9px] uppercase text-fgSecondary">
                        <Lock className="h-2.5 w-2.5" />
                        #{c.tokenId} · {c.kind}
                      </span>
                      <Award className="h-4 w-4 text-fgSecondary" />
                    </div>
                    <h3 className="mt-3 text-xs font-semibold leading-snug text-fg">{c.title}</h3>
                    <div className="mt-1 text-[11px] text-fgMuted">{c.issuer}</div>
                    <div className="mt-3 flex items-center justify-between font-mono text-[10px] text-fgSecondary">
                      <span>
                        {c.awardAmount > 0 ? `${fmtNumber(c.awardAmount)} ${c.assetSymbol}` : "Attestation"}
                      </span>
                      <span className="text-fgMuted">{shortAddr(c.proofHash)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: SSDID Tier Attestation + Live Devnet Activity */}
        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-3xl bg-surface p-6">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-success" />
              <h2 className="text-base font-semibold text-fg">{t("passport.ssdidTitle")}</h2>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-fgSecondary">
              {t("passport.ssdidSubtitle")}
            </p>

            {profile?.credentialCommitment && (
              <div className="mt-4 rounded-xl bg-inset p-3.5">
                <div className="text-[10px] uppercase tracking-wider text-fgMuted">
                  Active Commitment ({profile.issuerLabel})
                </div>
                <div className="mt-1 break-all font-mono text-[10px] text-success">
                  {profile.credentialCommitment}
                </div>
              </div>
            )}

            <div className="mt-4 space-y-2">
              <input
                type="url"
                placeholder="Optional evidence URL (GitHub, Org link, attestation ref)"
                value={tierProofUrl}
                onChange={(e) => setTierProofUrl(e.target.value)}
                className="w-full rounded-xl bg-inset px-3.5 py-2.5 text-xs text-fg outline-none placeholder:text-fgMuted"
              />
              {ISSUER_OPTIONS.map((opt) => {
                const achieved = Boolean(profile && profile.tier >= opt.tier);
                const pendingReq = verificationClaims.find(
                  (c) =>
                    c.status === "pending" &&
                    c.kind === "ssdid_tier" &&
                    c.builderAddress.toLowerCase() === address.toLowerCase() &&
                    c.tierPayload?.requestedTier === opt.tier
                );
                return (
                  <button
                    key={opt.issuer}
                    type="button"
                    disabled={!profile || achieved || Boolean(pendingReq)}
                    onClick={() => handleRequestTier(opt.tier, opt.issuer)}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl px-4 py-3 text-left text-xs font-medium transition ${
                      achieved
                        ? "bg-inset text-success"
                        : !profile || pendingReq
                          ? "cursor-not-allowed bg-inset text-fgMuted opacity-75"
                          : "bg-inset text-fg hover:bg-elevated"
                    }`}
                  >
                    <span>{opt.label}</span>
                    {achieved ? (
                      <Check className="h-4 w-4 shrink-0 text-success" />
                    ) : pendingReq ? (
                      <span className="shrink-0 rounded-md bg-surface px-2 py-0.5 font-mono text-[9px] text-fgSecondary">
                        Pending
                      </span>
                    ) : (
                      <span className="shrink-0 rounded-md bg-surface px-2 py-0.5 font-mono text-[9px] text-fgSecondary">
                        {t("passport.requestTier")}
                      </span>
                    )}
                  </button>
                );
              })}
              <p className="px-1 text-[10px] text-fgMuted">
                All tier upgrades are reviewed by an authorized issuer in the{" "}
                <Link href="/app?tab=sponsor" className="text-fg underline">
                  Admin Verification Queue
                </Link>
                .
              </p>
            </div>
          </div>

          {/* TVET Malaysia Credential Card — Malaysia (MY) residents only */}
          {(profile ? isMalaysianProfile(profile) : country === "MY") && (
          <div className="rounded-3xl bg-surface p-6">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <GraduationCap className="h-4 w-4 text-fg" />
                <h2 className="text-base font-semibold text-fg">{t("passport.tvetTitle")}</h2>
              </div>
              {profile?.tvet && (
                <button
                  type="button"
                  onClick={() => setShowTvetForm((prev) => !prev)}
                  className="text-[11px] font-medium text-fgSecondary hover:text-fg"
                >
                  {showTvetForm ? t("common.cancel") : "Update"}
                </button>
              )}
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-fgSecondary">
              {t("passport.tvetSubtitle")}
            </p>

            {profile?.tvet && !showTvetForm ? (
              <div className="mt-4 space-y-2 rounded-2xl bg-inset p-4 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-fg">
                    {profile.tvet.level} · {profile.tvet.field}
                  </span>
                  <span className={`font-mono text-[10px] ${profile.tvet.verified ? "text-success" : "text-fgMuted"}`}>
                    {profile.tvet.verified ? "Verified" : "Pending"}
                  </span>
                </div>
                <div className="text-[11px] text-fgMuted">
                  {profile.tvet.institution} · {profile.tvet.authority} · NOSS {profile.tvet.nossCode}
                </div>
                {profile.tvet.certCode && (
                  <Link
                    href={`/verify/${profile.tvet.certCode}`}
                    className="inline-flex items-center gap-1 pt-1 font-mono text-[10px] text-fg underline"
                  >
                    Verify {profile.tvet.certCode}
                    <ExternalLink className="h-3 w-3" />
                  </Link>
                )}
              </div>
            ) : (
              <div className="mt-4 space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <select
                    aria-label="TVET level"
                    value={tvetLevel}
                    onChange={(e) => setTvetLevel(e.target.value as TvetLevel)}
                    className="rounded-xl bg-inset px-3 py-2.5 text-xs text-fg outline-none"
                  >
                    {TVET_LEVELS.map((lvl) => (
                      <option key={lvl} value={lvl}>
                        {lvl}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="TVET authority"
                    value={tvetAuthority}
                    onChange={(e) => setTvetAuthority(e.target.value as TvetAuthority)}
                    className="rounded-xl bg-inset px-3 py-2.5 text-xs text-fg outline-none"
                  >
                    <option value="JPK">JPK (KESUMA)</option>
                    <option value="MQA">MQA (MOHE)</option>
                    <option value="MTUN">MTUN / UniKL</option>
                  </select>
                </div>
                <input
                  type="text"
                  placeholder="NOSS Code (e.g. IT-058-4:2014)"
                  value={tvetNoss}
                  onChange={(e) => setTvetNoss(e.target.value)}
                  className="w-full rounded-xl bg-inset px-3.5 py-2.5 font-mono text-xs text-fg outline-none placeholder:text-fgMuted"
                />
                <input
                  type="text"
                  placeholder="Skill Field (e.g. Computer Systems / UI Design)"
                  value={tvetField}
                  onChange={(e) => setTvetField(e.target.value)}
                  className="w-full rounded-xl bg-inset px-3.5 py-2.5 text-xs text-fg outline-none placeholder:text-fgMuted"
                />
                <input
                  type="text"
                  placeholder="Institution (e.g. Politeknik / ILP / UniKL)"
                  value={tvetInstitution}
                  onChange={(e) => setTvetInstitution(e.target.value)}
                  className="w-full rounded-xl bg-inset px-3.5 py-2.5 text-xs text-fg outline-none placeholder:text-fgMuted"
                />
                <input
                  type="text"
                  placeholder="Cert Serial (optional, hashed locally — never stored)"
                  value={tvetSerial}
                  onChange={(e) => setTvetSerial(e.target.value)}
                  className="w-full rounded-xl bg-inset px-3.5 py-2.5 font-mono text-xs text-fg outline-none placeholder:text-fgMuted"
                />
                <input
                  type="url"
                  placeholder="Verification / MySPIKE reference URL (optional)"
                  value={tvetProofUrl}
                  onChange={(e) => setTvetProofUrl(e.target.value)}
                  className="w-full rounded-xl bg-inset px-3.5 py-2.5 text-xs text-fg outline-none placeholder:text-fgMuted"
                />
                <p className="px-1 text-[10px] leading-relaxed text-fgMuted">
                  Self-claims start as <span className="text-fg">Pending Admin Verification</span>.
                  Once approved by a JPK / MyDAC / SphereX reviewer, your badge, certificate, and
                  Reputation Score bonus unlock automatically.
                </p>
                <button
                  type="button"
                  disabled={!profile || savingTvet}
                  onClick={handleSaveTvet}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-cta py-2.5 text-xs font-medium text-ctaFg transition hover:bg-ctaHover disabled:opacity-50"
                >
                  <GraduationCap className="h-3.5 w-3.5" />
                  {savingTvet
                    ? t("common.loading")
                    : profile
                      ? t("passport.submitTvet")
                      : t("passport.claimHandleTitle")}
                </button>
              </div>
            )}
          </div>
          )}

          {(() => {
            const myClaims = verificationClaims.filter(
              (c) => c.builderAddress.toLowerCase() === address.toLowerCase()
            );
            if (myClaims.length === 0) return null;
            return (
              <div className="rounded-3xl bg-surface p-6">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-semibold text-fg">{t("passport.myRequests")}</h2>
                  <Link
                    href="/app?tab=sponsor"
                    className="font-mono text-[10px] text-fgMuted underline hover:text-fg"
                  >
                    Admin Queue →
                  </Link>
                </div>
                <div className="mt-3.5 space-y-2">
                  {myClaims.map((c) => (
                    <div key={c.id} className="rounded-2xl bg-inset p-3.5 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-medium text-fg">{c.title}</span>
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-[9px] font-medium uppercase ${
                            c.status === "approved"
                              ? "text-success"
                              : c.status === "rejected"
                                ? "text-danger"
                                : "bg-surface text-fgSecondary"
                          }`}
                          style={
                            c.status === "approved"
                              ? { backgroundColor: "var(--success-bg)" }
                              : c.status === "rejected"
                                ? { backgroundColor: "var(--danger-bg)" }
                                : undefined
                          }
                        >
                          {c.status}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-fgMuted">
                        Submitted {new Date(c.submittedAt).toLocaleDateString()}
                        {c.reviewedBy ? ` · Reviewed by ${c.reviewedBy}` : ""}
                      </p>
                      {c.reviewNote && (
                        <p className="mt-1.5 rounded-lg bg-surface px-2.5 py-1.5 text-[11px] text-fgSecondary">
                          Note: {c.reviewNote}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}

          <div className="rounded-3xl bg-surface p-6">
            <h2 className="text-base font-semibold text-fg">{t("passport.proofOfShip")}</h2>
            <p className="mt-1 text-xs text-fgMuted">
              Live TEIZA Devnet telemetry for {shortAddr(address)}.
            </p>

            <div className="mt-4 grid grid-cols-2 gap-2.5 font-mono text-xs tabular-nums">
              <div className="rounded-xl bg-inset p-3.5">
                <div className="font-sans text-[10px] text-fgMuted">Verified Earnings</div>
                <div className="mt-1 text-base font-semibold text-success">
                  {fmtUsd(profile?.totalEarnedUsd ?? 0)}
                </div>
              </div>
              <div className="rounded-xl bg-inset p-3.5">
                <div className="font-sans text-[10px] text-fgMuted">Completed Work</div>
                <div className="mt-1 text-base font-semibold text-fg">
                  {profile?.completedCount ?? 0}
                </div>
              </div>
              <div className="rounded-xl bg-inset p-3.5">
                <div className="font-sans text-[10px] text-fgMuted">Devnet Balance</div>
                <div className="mt-1 text-sm font-medium text-fg">
                  {account ? `${account.balanceFormatted} TTT` : "—"}
                </div>
              </div>
              <div className="rounded-xl bg-inset p-3.5">
                <div className="font-sans text-[10px] text-fgMuted">Devnet Txs</div>
                <div className="mt-1 text-sm font-medium text-fg">
                  {account ? account.recentTxCount : "—"}
                </div>
              </div>
            </div>

            {profile && profile.contractsDeployed.length > 0 && (
              <div className="mt-4 space-y-2">
                <div className="text-[10px] font-medium uppercase tracking-wider text-fgMuted">
                  Indexed TEIZA Contracts
                </div>
                {profile.contractsDeployed.map((c) => (
                  <a
                    key={c.address}
                    href={`${TEIZA_DEVNET.explorerUrl}/address/${c.address}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between rounded-xl bg-inset px-3.5 py-2.5 text-xs transition hover:bg-elevated"
                  >
                    <div>
                      <div className="font-medium text-fg">{c.label}</div>
                      <div className="font-mono text-[10px] text-fgMuted">{shortAddr(c.address)}</div>
                    </div>
                    <ExternalLink className="h-3.5 w-3.5 text-fgMuted" />
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
