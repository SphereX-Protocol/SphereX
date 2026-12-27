"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Award,
  Check,
  Clock,
  Copy,
  ExternalLink,
  Globe,
  Lock,
  MessageSquare,
  Moon,
  Send,
  ShieldCheck,
  Sun,
  Trophy,
  Users,
  Wallet,
} from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useSphereStore } from "@/lib/sphereStore";
import { TEIZA_DEVNET, type TeizaNetworkStatus } from "@/lib/teiza";
import {
  TIER_META,
  fmtNumber,
  fmtUsd,
  shortAddr,
  shortCid,
} from "@/lib/types";
import { BuilderAvatar } from "./BuilderAvatar";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { SphereXLogo } from "./SphereXLogo";
import { ToastStack, type ToastItem } from "./ToastBanner";
import { useTheme } from "./useTheme";
import { useWallet } from "./WalletContext";

type DetailTab = "details" | "submissions" | "comments";

function useCountdown(deadlineIso?: string) {
  const [now, setNow] = useState<number>(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);

  if (!deadlineIso) return { days: 0, hours: 0, mins: 0, expired: true };
  const diff = Math.max(0, new Date(deadlineIso).getTime() - now);
  const days = Math.floor(diff / 86_400_000);
  const hours = Math.floor((diff % 86_400_000) / 3_600_000);
  const mins = Math.floor((diff % 3_600_000) / 60_000);
  return { days, hours, mins, expired: diff === 0 };
}

export function OpportunityDetailPage({
  id,
  initialNetwork,
}: {
  id: string;
  initialNetwork: TeizaNetworkStatus | null;
}) {
  const { theme, toggleTheme } = useTheme();
  const { t } = useI18n();
  const { address, openModal, getProvider } = useWallet();
  const { getOpportunityById, getProfileByAddress, submitWork, updateSubmission, addOpportunityComment } =
    useSphereStore();

  const opp = getOpportunityById(id);
  const profile = getProfileByAddress(address);
  const countdown = useCountdown(opp?.deadline);

  const [tab, setTab] = useState<DetailTab>("details");
  const [copied, setCopied] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const submitFormRef = useRef<HTMLDivElement>(null);

  // Submit deliverable state
  const [projectTitle, setProjectTitle] = useState("");
  const [track, setTrack] = useState("");
  const [subUri, setSubUri] = useState("");
  const [demoUrl, setDemoUrl] = useState("");
  const [teammatesText, setTeammatesText] = useState("");
  const [subSummary, setSubSummary] = useState("");
  const [editingSub, setEditingSub] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const existingSub = useMemo(() => {
    if (!opp || !address) return undefined;
    return opp.submissions.find(
      (s) => s.builderAddress.toLowerCase() === address.toLowerCase()
    );
  }, [opp, address]);

  const isSponsorViewer = Boolean(
    opp && address && address.toLowerCase() === opp.sponsorAddress.toLowerCase()
  );

  // Comment state
  const [commentText, setCommentText] = useState("");

  useEffect(() => {
    if (opp?.tracks?.[0] && !track) {
      setTrack(opp.tracks[0]);
    }
  }, [opp?.tracks, track]);

  function pushToast(message: string, tone: ToastItem["tone"] = "info") {
    const tid = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id: tid, message, tone }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== tid)), 3500);
  }

  const eligible = useMemo(() => {
    if (!opp) return false;
    if (opp.minTier === 0) return true;
    return Boolean(profile && profile.tier >= opp.minTier);
  }, [opp, profile]);

  const defaultSkills = useMemo(() => {
    if (opp?.skills && opp.skills.length > 0) return opp.skills;
    if (opp?.category === "Marketing & KOL") return ["Marketing & KOL", "Campaigns", "Video", "X Threads"];
    if (opp?.category === "Design") return ["Design", "Figma", "Design Systems", "UX"];
    if (opp?.category === "Security") return ["Security", "Solidity", "Foundry", "Auditing"];
    if (opp?.category === "Research") return ["Research", "Writing", "TEIZA", "Architecture"];
    return ["Solidity", "TypeScript", "TEIZA Devnet"];
  }, [opp]);

  const defaultResources = useMemo(() => {
    if (opp?.resources && opp.resources.length > 0) return opp.resources;
    return [
      { label: "TEIZA Official GitBook", url: TEIZA_DEVNET.docsUrl },
      { label: "TEIZA Devnet Explorer", url: TEIZA_DEVNET.explorerUrl },
      { label: "SphereX Architecture Specs", url: "/docs" },
    ];
  }, [opp]);

  const defaultTimeline = useMemo(() => {
    if (opp?.timeline && opp.timeline.length > 0) return opp.timeline;
    return [
      { label: "Listing Published & Escrow Locked", date: "Open", done: true },
      { label: "Submission Window Closes", date: `${countdown.days}d remaining`, done: countdown.expired },
      { label: "Sponsor Judging & Review", date: "+5 days post-close", done: false },
      { label: "Atomic Payout & ERC-5192 Badges", date: "+7 days post-close", done: false },
    ];
  }, [opp, countdown]);

  function copyLink() {
    navigator.clipboard?.writeText(window.location.href).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
    pushToast("Copied listing link", "info");
  }

  function jumpToSubmit() {
    setTab("submissions");
    setTimeout(() => submitFormRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }), 60);
  }

  function startEditSubmission() {
    if (!existingSub) return;
    setProjectTitle(existingSub.projectTitle ?? "");
    setTrack(existingSub.track ?? opp?.tracks?.[0] ?? "");
    setSubUri(existingSub.submissionUri);
    setDemoUrl(existingSub.demoUrl ?? "");
    setTeammatesText((existingSub.teammates ?? []).join(", "));
    setSubSummary(existingSub.summary);
    setEditingSub(true);
  }

  async function handleSubmit() {
    if (!opp) return;
    if (!address) {
      openModal();
      return;
    }
    const teammates = teammatesText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    setSubmitting(true);
    try {
      const payload = {
        oppId: opp.id,
        builderAddress: address,
        projectTitle,
        track: opp.tracks?.length ? track : undefined,
        demoUrl,
        teammates,
        summary: subSummary,
        submissionUri: subUri,
        provider: getProvider(),
      };
      const res = editingSub
        ? await updateSubmission(payload)
        : await submitWork(payload);
      if (!res.ok) {
        pushToast(res.error || "Submission failed", "danger");
        return;
      }
      pushToast(
        editingSub
          ? `Updated submission & re-pinned to IPFS · Proof ${res.proofHash?.slice(0, 10)}…`
          : `Submitted & pinned to IPFS · Proof ${res.proofHash?.slice(0, 10)}…`,
        "success"
      );
      setProjectTitle("");
      setSubUri("");
      setDemoUrl("");
      setTeammatesText("");
      setSubSummary("");
      setEditingSub(false);
    } finally {
      setSubmitting(false);
    }
  }

  function handlePostComment() {
    if (!opp) return;
    const res = addOpportunityComment(opp.id, {
      authorAddress: address,
      authorName: profile?.displayName ?? "Builder",
      message: commentText,
    });
    if (!res.ok) {
      pushToast(res.error || "Could not post comment", "danger");
      return;
    }
    setCommentText("");
    pushToast("Comment posted", "success");
  }

  return (
    <div className="min-h-screen bg-canvas text-fg">
      {/* Full-Width Sticky Top Navbar */}
      <header className="sticky top-0 z-30 w-full bg-canvas/90 backdrop-blur-md">
        <div className="flex h-16 w-full items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex shrink-0 items-center gap-1.5">
              <SphereXLogo className="h-6 w-6 text-fg" />
              <span className="text-[15px] font-semibold tracking-tight text-fg">SphereX</span>
            </Link>
            <Link
              href="/app"
              className="hidden items-center gap-1.5 rounded-lg bg-surface px-3 py-1.5 text-xs font-medium text-fgSecondary transition hover:bg-elevated hover:text-fg sm:inline-flex"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {t("nav.allListings")}
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <button
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-surface text-fgSecondary transition hover:bg-elevated hover:text-fg"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {address ? (
              <Link
                href="/app?tab=portfolio"
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-surface pl-1.5 pr-3 text-xs font-medium text-fg transition hover:bg-elevated"
              >
                <BuilderAvatar
                  seed={profile?.handle || address}
                  avatarUri={profile?.avatarUri}
                  size="sm"
                />
                <span className="hidden sm:inline">
                  {profile ? `${profile.handle}.teiza` : shortAddr(address)}
                </span>
              </Link>
            ) : (
              <Link
                href={`/signin?next=${encodeURIComponent(`/earn/${id}`)}`}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-cta px-4 text-xs font-medium text-ctaFg transition hover:bg-ctaHover"
              >
                <Wallet className="h-3.5 w-3.5" />
                {t("nav.signIn")}
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1280px] px-4 pb-20 pt-6 sm:px-6">
        {!opp ? (
          <div className="rounded-3xl bg-surface p-16 text-center">
            <h1 className="text-xl font-semibold text-fg">Listing Not Found</h1>
            <p className="mt-2 text-xs text-fgSecondary">
              This bounty, hackathon, or grant may have been removed or the URL is incorrect.
            </p>
            <Link
              href="/app"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-cta px-5 py-2.5 text-xs font-medium text-ctaFg hover:bg-ctaHover"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Earn
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Back link (mobile) */}
            <Link
              href="/app"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-fgSecondary hover:text-fg sm:hidden"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Earn
            </Link>

            {/* Hero Listing Banner */}
            <section className="rounded-3xl bg-surface p-5 sm:p-8">
              <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-start">
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-inset text-fg sm:h-14 sm:w-14">
                    {opp.kind === "hackathon" ? (
                      <Trophy className="h-6 w-6" />
                    ) : opp.kind === "grant" ? (
                      <ShieldCheck className="h-6 w-6" />
                    ) : (
                      <Award className="h-6 w-6" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-inset px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase text-fgSecondary">
                        {opp.kind} · {opp.category}
                      </span>
                      <span
                        className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase text-success"
                        style={{ backgroundColor: "var(--success-bg)" }}
                      >
                        <Check className="h-3 w-3" />
                        {opp.status}
                      </span>
                      <span className="rounded-full bg-inset px-2.5 py-0.5 font-mono text-[10px] text-fgSecondary">
                        {opp.shariahCompliant ? "Shariah · Ju'alah · 0% Yield" : "Zero-Yield Escrow"}
                      </span>
                      {opp.minTier > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-elevated px-2.5 py-0.5 font-mono text-[10px] text-fg">
                          <Lock className="h-3 w-3" />
                          {TIER_META[opp.minTier].short}
                        </span>
                      )}
                    </div>

                    <h1 className="mt-3 text-2xl font-semibold leading-tight tracking-tight text-fg sm:text-4xl">
                      {opp.title}
                    </h1>
                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-fgMuted">
                      <span className="inline-flex items-center gap-1 font-medium text-fgSecondary">
                        by {opp.sponsorName}
                        {opp.sponsorVerified && <Check className="h-3.5 w-3.5 text-success" />}
                      </span>
                      <span>· Escrow #{opp.onChainId}</span>
                      {initialNetwork?.ok && (
                        <span className="font-mono text-[11px]">
                          · Block #{initialNetwork.blockNumber.toLocaleString()}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={copyLink}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-inset px-3.5 py-2.5 text-xs font-medium text-fg hover:bg-elevated"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? t("common.copied") : t("common.share")}
                  </button>
                  {opp.status === "open" && (
                    <button
                      type="button"
                      onClick={jumpToSubmit}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-cta px-5 py-2.5 text-xs font-medium text-ctaFg hover:bg-ctaHover"
                    >
                      Submit Now
                    </button>
                  )}
                </div>
              </div>
            </section>

            {/* Superteam-Earn 2-Column Layout: Sticky Left Sidebar + Tabbed Main Details */}
            <div className="grid gap-6 lg:grid-cols-12">
              {/* LEFT SIDEBAR */}
              <aside className="space-y-4 self-start lg:sticky lg:top-20 lg:col-span-4">
                {/* 1. Prizes Breakdown Card */}
                <div className="rounded-3xl bg-surface p-5 sm:p-6">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium uppercase tracking-wider text-fgMuted">
                      Total Prizes
                    </span>
                    <span className="rounded-md bg-inset px-2 py-0.5 font-mono text-[10px] text-fgSecondary">
                      {opp.assetSymbol}
                    </span>
                  </div>
                  <div className="mt-2 font-mono text-3xl font-semibold text-success tabular-nums">
                    {fmtNumber(opp.totalBudget)}{" "}
                    <span className="text-base font-medium">{opp.assetSymbol}</span>
                  </div>
                  <div className="mt-0.5 text-xs text-fgMuted">
                    ≈ {fmtUsd(opp.usdEquivalent)} USD · {fmtNumber(opp.remainingBudget)} remaining in escrow
                  </div>

                  <div className="mt-5 space-y-2">
                    {opp.prizeTiers.map((p, i) => (
                      <div
                        key={p.rank}
                        className="flex items-center justify-between rounded-xl bg-inset px-3.5 py-2.5 text-xs"
                      >
                        <span className="flex items-center gap-2 text-fgSecondary">
                          <span className="font-mono text-[10px] text-fgMuted">
                            {String(i + 1).padStart(2, "0")}
                          </span>
                          <span className="font-medium text-fg">{p.rank}</span>
                        </span>
                        <span className="font-mono font-semibold text-fg tabular-nums">
                          {fmtNumber(p.amount)} {opp.assetSymbol}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 2. Countdown & Action Card */}
                <div className="rounded-3xl bg-surface p-5 sm:p-6">
                  <div className="grid grid-cols-2 gap-3 text-center">
                    <div className="rounded-2xl bg-inset p-3.5">
                      <div className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wider text-fgMuted">
                        <Users className="h-3 w-3" />
                        Submissions
                      </div>
                      <div className="mt-1 font-mono text-xl font-semibold text-fg tabular-nums">
                        {opp.submissions.length}
                      </div>
                    </div>
                    <div className="rounded-2xl bg-inset p-3.5">
                      <div className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wider text-fgMuted">
                        <Clock className="h-3 w-3" />
                        Remaining
                      </div>
                      <div className="mt-1 font-mono text-sm font-semibold text-fg tabular-nums">
                        {countdown.expired
                          ? "Ended"
                          : `${countdown.days}d : ${countdown.hours}h : ${countdown.mins}m`}
                      </div>
                    </div>
                  </div>

                  {opp.status === "open" && (
                    <div className="mt-4 space-y-2.5">
                      <button
                        type="button"
                        onClick={jumpToSubmit}
                        className="w-full rounded-xl bg-cta py-3 text-xs font-medium text-ctaFg transition hover:bg-ctaHover"
                      >
                        {!address
                          ? "Connect & Submit"
                          : !profile
                            ? "Claim .teiza to Submit"
                            : !eligible
                              ? `Requires ${TIER_META[opp.minTier].short}`
                              : "Submit Deliverable"}
                      </button>
                      <div className="text-center text-[11px] text-fgMuted">
                        {address && profile ? (
                          eligible ? (
                            <span className="text-success">
                              Eligible as {profile.handle}.teiza ({TIER_META[profile.tier].short})
                            </span>
                          ) : (
                            <span>
                              Upgrade attestation in{" "}
                              <Link href="/app?tab=passport" className="text-fg underline">
                                Passport
                              </Link>
                            </span>
                          )
                        ) : (
                          <span>Zero-gas IPFS proof pinning + optional on-chain anchor</span>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* 3. Skills Needed Card */}
                <div className="rounded-3xl bg-surface p-5 sm:p-6">
                  <h2 className="text-[11px] font-medium uppercase tracking-wider text-fgMuted">
                    {t("opp.skillsNeeded")}
                  </h2>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {defaultSkills.map((sk) => (
                      <span
                        key={sk}
                        className="rounded-lg bg-inset px-2.5 py-1 text-xs font-medium text-fgSecondary"
                      >
                        {sk}
                      </span>
                    ))}
                  </div>
                </div>

                {/* 4. Escrow & Compliance Details */}
                <div className="space-y-2.5 rounded-3xl bg-surface p-5 text-xs sm:p-6">
                  <h2 className="text-[11px] font-medium uppercase tracking-wider text-fgMuted">
                    {t("opp.escrowVerification")}
                  </h2>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-fgMuted">Network</span>
                    <span className="font-mono text-fg">TEIZA Devnet ({TEIZA_DEVNET.chainId})</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-fgMuted">Escrow Type</span>
                    <span className="text-success">
                      {opp.shariahCompliant ? "Shariah · Ju'alah (0% Yield)" : "Zero-Yield Escrow"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-fgMuted">Min Tier</span>
                    <span className="text-fg">{TIER_META[opp.minTier].short}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-fgMuted">Winner Proof</span>
                    <span className="text-fg">ERC-5192 Badge + Receipt</span>
                  </div>
                  {opp.ipfsCid && (
                    <div className="flex items-center justify-between">
                      <span className="text-fgMuted">Brief CID</span>
                      <span className="font-mono text-[11px] text-fgSecondary">
                        {shortCid(opp.ipfsCid)}
                      </span>
                    </div>
                  )}
                  <a
                    href={`${TEIZA_DEVNET.explorerUrl}/address/${opp.sponsorAddress}`}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-inset py-2 text-[11px] font-medium text-fgSecondary hover:bg-elevated hover:text-fg"
                  >
                    Inspect Sponsor on Explorer
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>

                {/* 5. Key Dates / Timeline */}
                <div className="rounded-3xl bg-surface p-5 sm:p-6">
                  <h2 className="text-[11px] font-medium uppercase tracking-wider text-fgMuted">
                    {t("opp.timeline")}
                  </h2>
                  <ol className="mt-3.5 space-y-3">
                    {defaultTimeline.map((step, i) => (
                      <li key={i} className="flex items-start gap-3 text-xs">
                        <span
                          className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${
                            step.done ? "bg-success" : "bg-elevated"
                          }`}
                        />
                        <div>
                          <div className="font-medium text-fg">{step.label}</div>
                          <div className="font-mono text-[10px] text-fgMuted">{step.date}</div>
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>
              </aside>

              {/* RIGHT MAIN COLUMN */}
              <div className="space-y-5 lg:col-span-8">
                {/* Tabs */}
                <div className="flex flex-nowrap gap-1.5 overflow-x-auto no-scrollbar rounded-2xl bg-surface p-1.5 sm:flex-wrap sm:overflow-visible">
                  <button
                    type="button"
                    onClick={() => setTab("details")}
                    className={`inline-flex flex-1 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2.5 text-xs font-medium transition sm:flex-none sm:px-4 ${
                      tab === "details"
                        ? "bg-cta text-ctaFg"
                        : "text-fgSecondary hover:bg-inset hover:text-fg"
                    }`}
                  >
                    {t("opp.details")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab("submissions")}
                    className={`inline-flex flex-1 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2.5 text-xs font-medium transition sm:flex-none sm:px-4 ${
                      tab === "submissions"
                        ? "bg-cta text-ctaFg"
                        : "text-fgSecondary hover:bg-inset hover:text-fg"
                    }`}
                  >
                    {t("opp.submissions")}
                    <span className="rounded-full bg-canvas/20 px-1.5 py-0.5 font-mono text-[10px]">
                      {opp.submissions.length}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab("comments")}
                    className={`inline-flex flex-1 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2.5 text-xs font-medium transition sm:flex-none sm:px-4 ${
                      tab === "comments"
                        ? "bg-cta text-ctaFg"
                        : "text-fgSecondary hover:bg-inset hover:text-fg"
                    }`}
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    {t("opp.comments")}
                    <span className="rounded-full bg-canvas/20 px-1.5 py-0.5 font-mono text-[10px]">
                      {opp.comments?.length ?? 0}
                    </span>
                  </button>
                </div>

                {/* DETAILS TAB */}
                {tab === "details" && (
                  <div className="space-y-5">
                    <section className="rounded-3xl bg-surface p-6 sm:p-7">
                      <h2 className="text-base font-semibold text-fg">{t("opp.overviewBrief")}</h2>
                      <p className="mt-3 text-sm leading-relaxed text-fgSecondary">
                        {opp.summary}
                      </p>
                    </section>

                    {opp.tracks && opp.tracks.length > 0 && (
                      <section className="rounded-3xl bg-surface p-6 sm:p-7">
                        <h2 className="text-base font-semibold text-fg">{t("opp.hackathonTracks")}</h2>
                        <div className="mt-4 grid gap-3 sm:grid-cols-2">
                          {opp.tracks.map((tr, i) => (
                            <div key={tr} className="rounded-2xl bg-inset p-4">
                              <span className="font-mono text-[10px] text-fgMuted">
                                Track {String(i + 1).padStart(2, "0")}
                              </span>
                              <div className="mt-1 text-sm font-semibold text-fg">{tr}</div>
                            </div>
                          ))}
                        </div>
                      </section>
                    )}

                    <section className="rounded-3xl bg-surface p-6 sm:p-7">
                      <h2 className="text-base font-semibold text-fg">{t("opp.scopeRequirements")}</h2>
                      <ul className="mt-4 space-y-2.5 text-sm text-fgSecondary">
                        {opp.requirements.map((r) => (
                          <li key={r} className="flex items-start gap-2.5">
                            <span
                              className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-success"
                              style={{ backgroundColor: "var(--success-bg)" }}
                            >
                              <Check className="h-3 w-3" />
                            </span>
                            <span>{r}</span>
                          </li>
                        ))}
                      </ul>
                    </section>

                    {opp.judgingCriteria && opp.judgingCriteria.length > 0 && (
                      <section className="rounded-3xl bg-surface p-6 sm:p-7">
                        <h2 className="text-base font-semibold text-fg">{t("opp.judgingCriteria")}</h2>
                        <div className="mt-4 space-y-4">
                          {opp.judgingCriteria.map((jc) => (
                            <div key={jc.name}>
                              <div className="flex items-baseline justify-between gap-2 text-xs">
                                <span className="font-semibold text-fg">{jc.name}</span>
                                <span className="font-mono font-semibold text-success tabular-nums">
                                  {jc.weightPct}%
                                </span>
                              </div>
                              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-inset">
                                <div
                                  className="h-full rounded-full"
                                  style={{
                                    width: `${jc.weightPct}%`,
                                    backgroundColor: "var(--success)",
                                  }}
                                />
                              </div>
                              <p className="mt-1.5 text-xs text-fgMuted">{jc.desc}</p>
                            </div>
                          ))}
                        </div>
                      </section>
                    )}

                    <section className="rounded-3xl bg-surface p-6 sm:p-7">
                      <h2 className="text-base font-semibold text-fg">{t("opp.resources")}</h2>
                      <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                        {defaultResources.map((res) => (
                          <a
                            key={res.label}
                            href={res.url}
                            target={res.url.startsWith("http") ? "_blank" : undefined}
                            rel={res.url.startsWith("http") ? "noreferrer" : undefined}
                            className="flex items-center justify-between rounded-xl bg-inset px-4 py-3 text-xs font-medium text-fg transition hover:bg-elevated"
                          >
                            <span>{res.label}</span>
                            <ExternalLink className="h-3.5 w-3.5 text-fgMuted" />
                          </a>
                        ))}
                      </div>
                    </section>

                    <section className="rounded-3xl bg-surface p-6 sm:p-7">
                      <div className="flex items-center gap-2">
                        <h2 className="text-base font-semibold text-fg">About {opp.sponsorName}</h2>
                        {opp.sponsorVerified && (
                          <span
                            className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[9px] font-medium uppercase text-success"
                            style={{ backgroundColor: "var(--success-bg)" }}
                          >
                            Verified Sponsor
                          </span>
                        )}
                      </div>
                      <p className="mt-2.5 text-xs leading-relaxed text-fgSecondary sm:text-sm">
                        {opp.sponsorBio ||
                          `${opp.sponsorName} funds zero-yield bounties, hackathons, and grants on TEIZA via SphereXBountyEscrow.sol.`}
                      </p>
                    </section>
                  </div>
                )}

                {/* SUBMISSIONS TAB */}
                {tab === "submissions" && (
                  <div className="space-y-5">
                    {opp.status === "open" && (
                      <section ref={submitFormRef} className="rounded-3xl bg-surface p-6 sm:p-7">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h2 className="text-base font-semibold text-fg">{t("opp.submitDeliverable")}</h2>
                          {profile && (
                            <span className="font-mono text-[11px] text-fgMuted">
                              as {profile.handle}.teiza ({TIER_META[profile.tier].short})
                            </span>
                          )}
                        </div>

                        {countdown.expired ? (
                          <div className="mt-4 rounded-2xl bg-inset p-4 text-xs text-fgMuted">
                            {t("opp.submissionsClosed")}
                          </div>
                        ) : !address ? (
                          <Link
                            href={`/signin?next=${encodeURIComponent(`/earn/${id}`)}`}
                            className="mt-4 flex w-full items-center justify-center rounded-xl bg-cta py-3 text-xs font-medium text-ctaFg hover:bg-ctaHover"
                          >
                            {t("opp.signInToSubmit")}
                          </Link>
                        ) : !profile ? (
                          <Link
                            href="/app?tab=passport"
                            className="mt-4 flex w-full items-center justify-center rounded-xl bg-cta py-3 text-xs font-medium text-ctaFg hover:bg-ctaHover"
                          >
                            {t("opp.claimHandleFirst")}
                          </Link>
                        ) : !eligible ? (
                          <div className="mt-4 space-y-3">
                            <p className="text-xs text-fgSecondary">
                              This track requires{" "}
                              <span className="font-medium text-fg">
                                {TIER_META[opp.minTier].label}
                              </span>
                              . Complete attestation in Passport before submitting.
                            </p>
                            <Link
                              href="/app?tab=passport"
                              className="flex w-full items-center justify-center rounded-xl bg-cta py-3 text-xs font-medium text-ctaFg hover:bg-ctaHover"
                            >
                              Go to SSDID Verification →
                            </Link>
                          </div>
                        ) : existingSub && !editingSub ? (
                          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-inset p-4 text-xs">
                            <div>
                              <div className="font-semibold text-success">
                                {t("opp.submissionReceived")}
                                {existingSub.updatedAt ? " (Updated)" : ""}
                              </div>
                              <div className="mt-0.5 text-[11px] text-fgMuted">
                                Proof {shortAddr(existingSub.proofHash)}
                                {existingSub.teammates?.length
                                  ? ` · Team: ${existingSub.teammates.map((t) => `${t}.teiza`).join(", ")}`
                                  : ""}
                              </div>
                            </div>
                            {!existingSub.awardedAmount && (
                              <button
                                type="button"
                                onClick={startEditSubmission}
                                className="rounded-xl bg-surface px-4 py-2 text-xs font-medium text-fg transition hover:bg-elevated"
                              >
                                {t("opp.editSubmission")}
                              </button>
                            )}
                          </div>
                        ) : (
                          <div className="mt-4 space-y-3">
                            <div className="grid gap-3 sm:grid-cols-2">
                              <input
                                type="text"
                                placeholder="Project / Submission Title"
                                value={projectTitle}
                                onChange={(e) => setProjectTitle(e.target.value)}
                                className="w-full rounded-xl bg-inset px-3.5 py-2.5 text-xs text-fg outline-none placeholder:text-fgMuted"
                              />
                              {opp.tracks && opp.tracks.length > 0 ? (
                                <select
                                  value={track}
                                  onChange={(e) => setTrack(e.target.value)}
                                  className="w-full rounded-xl bg-inset px-3.5 py-2.5 text-xs text-fg outline-none"
                                >
                                  {opp.tracks.map((tr) => (
                                    <option key={tr} value={tr}>
                                      {tr}
                                    </option>
                                  ))}
                                </select>
                              ) : (
                                <input
                                  type="url"
                                  placeholder="Live Demo / Video URL (optional)"
                                  value={demoUrl}
                                  onChange={(e) => setDemoUrl(e.target.value)}
                                  className="w-full rounded-xl bg-inset px-3.5 py-2.5 text-xs text-fg outline-none placeholder:text-fgMuted"
                                />
                              )}
                            </div>
                            <input
                              type="url"
                              placeholder="https://github.com/you/teiza-project (required)"
                              value={subUri}
                              onChange={(e) => setSubUri(e.target.value)}
                              className="w-full rounded-xl bg-inset px-3.5 py-2.5 text-xs text-fg outline-none placeholder:text-fgMuted"
                            />
                            {opp.tracks && opp.tracks.length > 0 && (
                              <input
                                type="url"
                                placeholder="Live Demo / Video URL (optional)"
                                value={demoUrl}
                                onChange={(e) => setDemoUrl(e.target.value)}
                                className="w-full rounded-xl bg-inset px-3.5 py-2.5 text-xs text-fg outline-none placeholder:text-fgMuted"
                              />
                            )}
                            <input
                              type="text"
                              placeholder="Teammate .teiza handles (optional, comma-separated, e.g. nurul, hakim)"
                              value={teammatesText}
                              onChange={(e) => setTeammatesText(e.target.value)}
                              className="w-full rounded-xl bg-inset px-3.5 py-2.5 text-xs text-fg outline-none placeholder:text-fgMuted"
                            />
                            <textarea
                              rows={3}
                              placeholder="Describe what you built, deployed TEIZA Devnet contract addresses, and team roles..."
                              value={subSummary}
                              onChange={(e) => setSubSummary(e.target.value)}
                              className="w-full rounded-xl bg-inset px-3.5 py-2.5 text-xs text-fg outline-none placeholder:text-fgMuted"
                            />
                            <div className="flex gap-2">
                              <button
                                type="button"
                                disabled={submitting}
                                onClick={handleSubmit}
                                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-cta py-3 text-xs font-medium text-ctaFg transition hover:bg-ctaHover disabled:opacity-50"
                              >
                                <Send className="h-3.5 w-3.5" />
                                {submitting
                                  ? t("common.loading")
                                  : editingSub
                                    ? t("opp.saveUpdatedSubmission")
                                    : t("opp.submitAnchorProof")}
                              </button>
                              {editingSub && (
                                <button
                                  type="button"
                                  onClick={() => setEditingSub(false)}
                                  className="rounded-xl bg-inset px-4 py-3 text-xs font-medium text-fgSecondary hover:text-fg"
                                >
                                  {t("common.cancel")}
                                </button>
                              )}
                            </div>
                          </div>
                        )}
                      </section>
                    )}

                    <section className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="text-base font-semibold text-fg">
                          Submitted Work ({opp.submissions.length})
                        </h2>
                        {opp.sealedSubmissions && opp.status === "open" && !countdown.expired && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-surface px-2.5 py-1 font-mono text-[10px] text-fgSecondary">
                            <Lock className="h-3 w-3" />
                            {t("opp.sealedBadge")}
                          </span>
                        )}
                      </div>
                      {opp.submissions.length === 0 ? (
                        <div className="rounded-3xl bg-surface p-12 text-center text-xs text-fgMuted">
                          {t("opp.noSubmissions")}
                        </div>
                      ) : (
                        opp.submissions.map((s) => {
                          const isAuthor = Boolean(
                            address && address.toLowerCase() === s.builderAddress.toLowerCase()
                          );
                          const isSealed = Boolean(
                            opp.sealedSubmissions &&
                              opp.status === "open" &&
                              !countdown.expired &&
                              !isAuthor &&
                              !isSponsorViewer
                          );
                          return (
                            <div key={s.id} className="rounded-2xl bg-surface p-5">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <Link
                                  href={`/u/${s.builderHandle}`}
                                  className="inline-flex items-center gap-2.5 hover:underline"
                                >
                                  <BuilderAvatar seed={s.builderHandle} size="md" tier={s.builderTier} />
                                  <div>
                                    <div className="text-sm font-semibold text-fg">
                                      {s.projectTitle || `${s.builderHandle}.teiza`}
                                    </div>
                                    <div className="text-[11px] text-fgMuted">
                                      by {s.builderHandle}.teiza · {TIER_META[s.builderTier].short}
                                      {s.updatedAt ? " · Edited" : ""}
                                    </div>
                                  </div>
                                </Link>
                                <div className="flex flex-wrap items-center gap-2">
                                  {s.track && (
                                    <span className="rounded-full bg-inset px-2.5 py-0.5 text-[10px] text-fgSecondary">
                                      {s.track}
                                    </span>
                                  )}
                                  {s.awardedRank && (
                                    <span
                                      className="rounded-full px-2.5 py-0.5 font-mono text-[10px] font-medium text-success"
                                      style={{ backgroundColor: "var(--success-bg)" }}
                                    >
                                      {s.awardedRank} · {fmtNumber(s.awardedAmount ?? 0)} {opp.assetSymbol}
                                    </span>
                                  )}
                                </div>
                              </div>
                              {s.teammates && s.teammates.length > 0 && (
                                <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[10px]">
                                  <span className="text-fgMuted">Team:</span>
                                  {s.teammates.map((tm) => (
                                    <Link
                                      key={tm}
                                      href={`/u/${tm}`}
                                      className="rounded-full bg-inset px-2 py-0.5 font-mono text-fgSecondary hover:text-fg"
                                    >
                                      @{tm}.teiza
                                    </Link>
                                  ))}
                                </div>
                              )}
                              <p className="mt-3 text-xs leading-relaxed text-fgSecondary">{s.summary}</p>
                              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                                {isSealed ? (
                                  <span className="inline-flex items-center gap-1.5 font-mono text-[10px] text-fgMuted">
                                    <Lock className="h-3 w-3" />
                                    {t("opp.sealedNotice")}
                                  </span>
                                ) : (
                                  <div className="flex flex-wrap items-center gap-4">
                                    <a
                                      href={s.submissionUri}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="inline-flex items-center gap-1 font-medium text-fg hover:underline"
                                    >
                                      Deliverable
                                      <ExternalLink className="h-3 w-3" />
                                    </a>
                                    {s.demoUrl && (
                                      <a
                                        href={s.demoUrl}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex items-center gap-1 font-medium text-fgSecondary hover:text-fg"
                                      >
                                        <Globe className="h-3 w-3" />
                                        Live Demo
                                      </a>
                                    )}
                                  </div>
                                )}
                                <span className="font-mono text-[10px] text-fgMuted">
                                  Proof {shortAddr(s.proofHash)}
                                </span>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </section>
                  </div>
                )}

                {/* COMMENTS TAB */}
                {tab === "comments" && (
                  <div className="space-y-5">
                    <section className="rounded-3xl bg-surface p-6">
                      <h2 className="text-base font-semibold text-fg">Ask a Question or Post an Update</h2>
                      <div className="mt-3 flex flex-col gap-2.5 sm:flex-row">
                        <input
                          type="text"
                          value={commentText}
                          onChange={(e) => setCommentText(e.target.value)}
                          placeholder="Ask about eligibility, TEIZA Devnet RPC, team rules, or tracks..."
                          className="min-w-0 flex-1 rounded-xl bg-inset px-3.5 py-2.5 text-xs text-fg outline-none placeholder:text-fgMuted"
                        />
                        <button
                          type="button"
                          onClick={handlePostComment}
                          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-cta px-5 py-2.5 text-xs font-medium text-ctaFg hover:bg-ctaHover"
                        >
                          <Send className="h-3.5 w-3.5" />
                          {t("opp.postComment")}
                        </button>
                      </div>
                    </section>

                    <section className="space-y-3">
                      {!opp.comments || opp.comments.length === 0 ? (
                        <div className="rounded-3xl bg-surface p-10 text-center text-xs text-fgMuted">
                          {t("opp.noComments")}
                        </div>
                      ) : (
                        opp.comments.map((c) => (
                          <div key={c.id} className="rounded-2xl bg-surface p-5">
                            <div className="flex items-center justify-between gap-2">
                              <Link
                                href={`/u/${c.authorHandle}`}
                                className="inline-flex items-center gap-2.5 hover:underline"
                              >
                                <BuilderAvatar seed={c.authorHandle} size="sm" />
                                <span className="text-xs font-semibold text-fg">{c.authorName}</span>
                                <span className="font-mono text-[10px] text-fgMuted">
                                  {c.authorHandle}.teiza
                                </span>
                                {c.isSponsor && (
                                  <span
                                    className="rounded-full px-2 py-0.5 font-mono text-[9px] font-medium uppercase text-success"
                                    style={{ backgroundColor: "var(--success-bg)" }}
                                  >
                                    Sponsor
                                  </span>
                                )}
                              </Link>
                              <span className="font-mono text-[10px] text-fgMuted">
                                {new Date(c.createdAt).toLocaleDateString("en-US", {
                                  month: "short",
                                  day: "numeric",
                                })}
                              </span>
                            </div>
                            <p className="mt-2.5 text-xs leading-relaxed text-fgSecondary">
                              {c.message}
                            </p>
                          </div>
                        ))
                      )}
                    </section>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      <ToastStack
        toasts={toasts}
        onDismiss={(tid) => setToasts((prev) => prev.filter((t) => t.id !== tid))}
      />
    </div>
  );
}
