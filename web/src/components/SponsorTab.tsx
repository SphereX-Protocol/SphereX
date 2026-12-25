"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Award,
  Check,
  Clock,
  Download,
  ExternalLink,
  FileCheck2,
  Lock,
  Plus,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { BADGE_CATALOG, BADGE_TIER_LABEL, getBadgeById } from "@/lib/badges";
import { useSphereStore } from "@/lib/sphereStore";
import {
  OPPORTUNITY_CATEGORIES,
  fmtNumber,
  shortAddr,
  type AssetSymbol,
  type CertificateCategory,
  type ComplianceTier,
  type OpportunityCategory,
  type OpportunityKind,
  type VerificationClaim,
  type VerificationClaimStatus,
} from "@/lib/types";
import { BadgeArtwork } from "./BadgeArtwork";
import { BuilderAvatar } from "./BuilderAvatar";
import { useWallet } from "./WalletContext";

interface SponsorTabProps {
  onToast: (msg: string, tone?: "success" | "info" | "danger") => void;
}

type AdminSection = "queue" | "badges" | "escrow";

export function SponsorTab({ onToast }: SponsorTabProps) {
  const {
    builders,
    opportunities,
    receipts,
    verificationClaims,
    handleVouchers,
    createOpportunity,
    awardWinners,
    issueCertificate,
    reviewVerificationClaim,
    assignBadgeManually,
    revokeAssignedBadge,
    createHandleVoucher,
  } = useSphereStore();
  const { address, getProvider } = useWallet();

  const pendingCount = useMemo(
    () => verificationClaims.filter((c) => c.status === "pending").length,
    [verificationClaims]
  );

  const [section, setSection] = useState<AdminSection>("queue");
  const [claimFilter, setClaimFilter] = useState<"all" | VerificationClaimStatus>("pending");
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
  const [reviewerName, setReviewerName] = useState("TEIZA Foundation Admin");
  const [reviewingId, setReviewingId] = useState<string | null>(null);

  // Manual Badge Assign state
  const [assignRecipient, setAssignRecipient] = useState(builders[0]?.handle || "amira");
  const [assignBadgeId, setAssignBadgeId] = useState("badge-core");
  const [assignIssuer, setAssignIssuer] = useState("TEIZA Foundation");
  const [assignCitation, setAssignCitation] = useState("");
  const [assignProofUrl, setAssignProofUrl] = useState("");
  const [assignBusy, setAssignBusy] = useState(false);

  // Sponsor Handle Voucher state
  const [vCode, setVCode] = useState("");
  const [vLabel, setVLabel] = useState("");
  const [vMaxUses, setVMaxUses] = useState(25);

  // Issue Certificate Form
  const [certRecipient, setCertRecipient] = useState(builders[0]?.handle || "amira");
  const [certTitle, setCertTitle] = useState("");
  const [certCategory, setCertCategory] = useState<CertificateCategory>("Certification");
  const [certIssuer, setCertIssuer] = useState("TEIZA Foundation");
  const [certDesc, setCertDesc] = useState("");
  const [certBusy, setCertBusy] = useState(false);
  const [lastIssuedCode, setLastIssuedCode] = useState<string | null>(null);

  // Launch Opportunity Form
  const [title, setTitle] = useState("");
  const [sponsorName, setSponsorName] = useState("TEIZA Partner Org");
  const [kind, setKind] = useState<OpportunityKind>("bounty");
  const [category, setCategory] = useState<OpportunityCategory>("Dev");
  const [asset, setAsset] = useState<AssetSymbol>("MYRC");
  const [budget, setBudget] = useState(10_000);
  const [minTier, setMinTier] = useState<ComplianceTier>(0);
  const [deadlineDays, setDeadlineDays] = useState(21);
  const [summary, setSummary] = useState("");

  // Award console state
  const openWithSubs = useMemo(
    () => opportunities.filter((o) => o.status === "open" && o.submissions.length > 0),
    [opportunities]
  );
  const [selectedOppId, setSelectedOppId] = useState<string>("");
  const activeOpp =
    openWithSubs.find((o) => o.id === selectedOppId) ?? openWithSubs[0] ?? null;
  const [selectedWinner, setSelectedWinner] = useState<string>("");
  const [awardAmount, setAwardAmount] = useState<number>(5_000);

  const filteredClaims = useMemo(() => {
    if (claimFilter === "all") return verificationClaims;
    return verificationClaims.filter((c) => c.status === claimFilter);
  }, [verificationClaims, claimFilter]);

  const selectedBadgeDef = useMemo(() => getBadgeById(assignBadgeId) ?? BADGE_CATALOG[0], [assignBadgeId]);
  const selectedBuilderObj = useMemo(
    () => builders.find((b) => b.handle === assignRecipient) ?? builders[0],
    [builders, assignRecipient]
  );

  async function handleReview(claim: VerificationClaim, decision: "approved" | "rejected") {
    setReviewingId(claim.id);
    try {
      const res = await reviewVerificationClaim({
        claimId: claim.id,
        decision,
        reviewerName,
        reviewNote: reviewNotes[claim.id],
        provider: getProvider(),
      });
      if (!res.ok) {
        onToast(res.error || "Could not process claim", "danger");
        return;
      }
      onToast(
        decision === "approved"
          ? `Approved & minted credential for ${claim.builderHandle}.teiza`
          : `Rejected claim from ${claim.builderHandle}.teiza`,
        decision === "approved" ? "success" : "info"
      );
    } finally {
      setReviewingId(null);
    }
  }

  async function handleManualAssign() {
    setAssignBusy(true);
    try {
      const res = await assignBadgeManually({
        recipientHandle: assignRecipient,
        badgeId: assignBadgeId,
        assignedBy: assignIssuer,
        citation: assignCitation,
        proofUrl: assignProofUrl,
        provider: getProvider(),
      });
      if (!res.ok || !res.badge) {
        onToast(res.error || "Failed to assign badge", "danger");
        return;
      }
      setAssignCitation("");
      setAssignProofUrl("");
      onToast(`Assigned ${res.badge.title} to ${assignRecipient}.teiza & pinned to IPFS`, "success");
    } finally {
      setAssignBusy(false);
    }
  }

  function handleRevokeBadge(handle: string, badgeId: string, titleLabel: string) {
    const res = revokeAssignedBadge(handle, badgeId);
    if (!res.ok) {
      onToast(res.error || "Could not revoke badge", "danger");
      return;
    }
    onToast(`Revoked ${titleLabel} from ${handle}.teiza`, "info");
  }

  async function handleCreate() {
    const res = await createOpportunity({
      kind,
      category,
      title,
      sponsorName,
      sponsorAddress: address || "0x5000000000000000000000000000000000000001",
      assetSymbol: asset,
      totalBudget: Number(budget),
      minTier,
      deadlineDays: Number(deadlineDays),
      summary: summary || "Zero-yield Ju'alah opportunity on TEIZA Devnet (36854461).",
      provider: getProvider(),
      requirements: [
        "Submit working link and verification hash.",
        `Paid in ${asset} via zero-yield SphereXBountyEscrow.`,
      ],
      prizeTiers: [
        { rank: "1st Place", amount: Math.round(Number(budget) * 0.6) },
        { rank: "2nd Place", amount: Math.round(Number(budget) * 0.4) },
      ],
    });
    if (!res.ok) {
      onToast(res.error || "Could not create opportunity", "danger");
      return;
    }
    onToast(`Escrowed ${fmtNumber(Number(budget))} ${asset} & pinned brief to IPFS`, "success");
    setTitle("");
    setSummary("");
  }

  function handleAward() {
    if (!activeOpp) return;
    const winnerAddr = selectedWinner || activeOpp.submissions[0]?.builderAddress;
    if (!winnerAddr) return;

    const amt = Math.min(Number(awardAmount) || 0, activeOpp.remainingBudget);
    const res = awardWinners(
      activeOpp.id,
      address || activeOpp.sponsorAddress,
      [
        {
          builderAddress: winnerAddr,
          amount: amt,
          rank: "1st Place",
          badgeTitle: `Winner · ${activeOpp.title}`,
        },
      ],
      amt >= activeOpp.remainingBudget,
      getProvider()
    );
    if (!res.ok) {
      onToast(res.error || "Payout failed", "danger");
      return;
    }
    onToast(
      `Paid ${fmtNumber(amt)} ${activeOpp.assetSymbol} & minted Soulbound badge #${res.receipts?.[0]?.credentialTokenId}`,
      "success"
    );
  }

  function exportCsv() {
    const header = "id,oppTitle,sponsorName,winnerHandle,winnerAddress,asset,amount,credentialTokenId,proofHash,txHash,timestamp";
    const rows = receipts.map((r) =>
      [
        r.id,
        `"${r.oppTitle.replace(/"/g, '""')}"`,
        `"${r.sponsorName.replace(/"/g, '""')}"`,
        r.winnerHandle,
        r.winnerAddress,
        r.assetSymbol,
        r.amount,
        r.credentialTokenId,
        r.proofHash,
        r.txHash,
        r.timestamp,
      ].join(",")
    );
    const blob = new Blob([[header, ...rows].join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "spherex-audit-receipts.csv";
    a.click();
    URL.revokeObjectURL(url);
    onToast("Exported AuditReceipt CSV ledger", "success");
  }

  async function handleIssueCertificate() {
    setCertBusy(true);
    try {
      const res = await issueCertificate({
        recipientHandle: certRecipient,
        title: certTitle,
        category: certCategory,
        issuerName: certIssuer,
        description: certDesc,
        sponsorAddress: address || undefined,
        provider: getProvider(),
      });
      if (!res.ok || !res.certificate) {
        onToast(res.error || "Could not issue certificate", "danger");
        return;
      }
      setLastIssuedCode(res.certificate.certCode);
      setCertTitle("");
      setCertDesc("");
      onToast(`Issued ${res.certificate.certCode} & pinned to IPFS`, "success");
    } finally {
      setCertBusy(false);
    }
  }

  function exportJson() {
    const blob = new Blob([JSON.stringify(receipts, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "spherex-audit-receipts.json";
    a.click();
    URL.revokeObjectURL(url);
    onToast("Exported AuditReceipt JSON ledger", "success");
  }

  function claimBadgePreview(claim: VerificationClaim) {
    if (claim.kind === "tvet") {
      const lvl = claim.tvetPayload?.level;
      return {
        code: "TVET",
        tier: (lvl === "DKM (L4)" || lvl === "DLKM (L5)" ? "gold" : "silver") as "gold" | "silver",
        label: "TVET Credential",
      };
    }
    if (claim.kind === "ssdid_tier") {
      return {
        code: "SOVRA",
        tier: (claim.tierPayload?.requestedTier === 2 ? "sovereign" : "silver") as
          | "sovereign"
          | "silver",
        label: "SSDID Tier",
      };
    }
    const def = claim.badgePayload ? getBadgeById(claim.badgePayload.badgeId) : undefined;
    return {
      code: claim.badgePayload?.badgeCode || def?.code || "CORE",
      tier: def?.tier || "silver",
      label: "Badge Claim",
    };
  }

  return (
    <div className="space-y-6">
      {/* Header + 3-Tab Switcher */}
      <div className="rounded-3xl bg-surface p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            <span className="rounded-full bg-inset px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-wider text-fgSecondary">
              Institutional Launchpad &amp; Issuer Admin
            </span>
            <h1 className="mt-3 text-2xl font-semibold tracking-tight text-fg sm:text-3xl">
              Sponsor &amp; Verification Admin Console
            </h1>
            <p className="mt-1.5 max-w-2xl text-xs text-fgSecondary sm:text-sm">
              Review and approve self-claimed TVET, SSDID tier, and badge submissions, manually
              assign ecosystem badges, or manage zero-yield Ju&apos;alah escrows and certificates.
            </p>
          </div>
          <div className="inline-flex flex-wrap gap-1.5 rounded-2xl bg-inset p-1.5">
            {(
              [
                { id: "queue", label: "Verification Queue", count: pendingCount },
                { id: "badges", label: "Manual Badge Assign" },
                { id: "escrow", label: "Escrow & Certificates" },
              ] as Array<{ id: AdminSection; label: string; count?: number }>
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSection(t.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium transition ${
                  section === t.id
                    ? "bg-cta text-ctaFg"
                    : "text-fgSecondary hover:bg-elevated hover:text-fg"
                }`}
              >
                <span>{t.label}</span>
                {t.count !== undefined && t.count > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] leading-none ${
                      section === t.id ? "bg-ctaFg/20 text-ctaFg" : "bg-surface text-fg"
                    }`}
                  >
                    {t.count}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* SECTION 1 — VERIFICATION APPROVAL QUEUE */}
      {section === "queue" && (
        <div className="space-y-4">
          <div className="flex flex-col justify-between gap-3 rounded-2xl bg-surface p-4 sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-1.5">
              {(["pending", "approved", "rejected", "all"] as const).map((f) => {
                const count =
                  f === "all"
                    ? verificationClaims.length
                    : verificationClaims.filter((c) => c.status === f).length;
                return (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setClaimFilter(f)}
                    className={`rounded-full px-3 py-1.5 text-xs font-medium capitalize transition ${
                      claimFilter === f
                        ? "bg-cta text-ctaFg"
                        : "bg-inset text-fgSecondary hover:text-fg"
                    }`}
                  >
                    {f} ({count})
                  </button>
                );
              })}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-fgMuted">Reviewer:</span>
              <input
                type="text"
                value={reviewerName}
                onChange={(e) => setReviewerName(e.target.value)}
                className="w-48 rounded-xl bg-inset px-3 py-1.5 text-xs text-fg outline-none"
              />
            </div>
          </div>

          {filteredClaims.length === 0 ? (
            <div className="rounded-3xl bg-surface p-12 text-center text-xs text-fgMuted">
              No {claimFilter === "all" ? "" : claimFilter} verification claims in the queue.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredClaims.map((claim) => {
                const preview = claimBadgePreview(claim);
                const busy = reviewingId === claim.id;
                return (
                  <div key={claim.id} className="rounded-3xl bg-surface p-5 sm:p-6">
                    <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-start">
                      <div className="flex min-w-0 flex-1 items-start gap-4">
                        <BadgeArtwork
                          code={preview.code}
                          tier={preview.tier}
                          unlocked={claim.status === "approved"}
                          pending={claim.status === "pending"}
                          size="lg"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-full bg-inset px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase text-fgSecondary">
                              {preview.label}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase ${
                                claim.status === "approved"
                                  ? "text-success"
                                  : claim.status === "rejected"
                                    ? "text-danger"
                                    : "bg-inset text-fg"
                              }`}
                              style={
                                claim.status === "approved"
                                  ? { backgroundColor: "var(--success-bg)" }
                                  : claim.status === "rejected"
                                    ? { backgroundColor: "var(--danger-bg)" }
                                    : undefined
                              }
                            >
                              {claim.status === "pending" && <Clock className="h-3 w-3" />}
                              {claim.status === "approved" && <Check className="h-3 w-3" />}
                              {claim.status === "rejected" && <X className="h-3 w-3" />}
                              {claim.status}
                            </span>
                            <span className="font-mono text-[10px] text-fgMuted">
                              {new Date(claim.submittedAt).toLocaleDateString()}
                            </span>
                          </div>

                          <h3 className="mt-2 text-base font-semibold text-fg">{claim.title}</h3>
                          <div className="mt-1 flex items-center gap-2 text-xs text-fgSecondary">
                            <BuilderAvatar seed={claim.builderHandle} size="sm" />
                            <Link
                              href={`/u/${claim.builderHandle}`}
                              className="font-medium text-fg hover:underline"
                            >
                              {claim.builderHandle}.teiza
                            </Link>
                            <span className="text-fgMuted">({claim.builderName})</span>
                          </div>
                          <p className="mt-2 text-xs leading-relaxed text-fgSecondary">
                            {claim.summary}
                          </p>

                          <div className="mt-3 flex flex-wrap items-center gap-2 font-mono text-[10px] text-fgMuted">
                            {claim.tvetPayload && (
                              <span className="rounded-lg bg-inset px-2.5 py-1 text-fgSecondary">
                                {claim.tvetPayload.authority} · NOSS {claim.tvetPayload.nossCode} ·{" "}
                                {claim.tvetPayload.institution}
                              </span>
                            )}
                            {claim.commitmentHash && (
                              <span className="rounded-lg bg-inset px-2.5 py-1">
                                Hash: {shortAddr(claim.commitmentHash)}
                              </span>
                            )}
                            {claim.proofUrl && (
                              <a
                                href={claim.proofUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 rounded-lg bg-inset px-2.5 py-1 text-fg hover:bg-elevated"
                              >
                                Inspect Proof
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            )}
                          </div>

                          {claim.reviewedBy && (
                            <p className="mt-2.5 text-[11px] text-fgMuted">
                              Reviewed by <span className="text-fg">{claim.reviewedBy}</span>
                              {claim.reviewNote ? ` — "${claim.reviewNote}"` : ""}
                            </p>
                          )}
                        </div>
                      </div>

                      {claim.status === "pending" && (
                        <div className="flex w-full shrink-0 flex-col gap-2 lg:w-64">
                          <input
                            type="text"
                            placeholder="Optional reviewer note / reason..."
                            value={reviewNotes[claim.id] ?? ""}
                            onChange={(e) =>
                              setReviewNotes((prev) => ({ ...prev, [claim.id]: e.target.value }))
                            }
                            className="w-full rounded-xl bg-inset px-3 py-2 text-xs text-fg outline-none placeholder:text-fgMuted"
                          />
                          <div className="flex gap-2">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleReview(claim, "approved")}
                              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-cta py-2.5 text-xs font-medium text-ctaFg transition hover:bg-ctaHover disabled:opacity-50"
                            >
                              <Check className="h-3.5 w-3.5" />
                              {busy ? "Minting…" : "Approve & Mint"}
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleReview(claim, "rejected")}
                              className="inline-flex items-center justify-center gap-1 rounded-xl bg-inset px-3.5 py-2.5 text-xs font-medium text-fgSecondary transition hover:bg-elevated hover:text-danger disabled:opacity-50"
                            >
                              <X className="h-3.5 w-3.5" />
                              Reject
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SECTION 2 — MANUAL ADMIN BADGE ASSIGN */}
      {section === "badges" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="rounded-3xl bg-surface p-6 lg:col-span-7">
            <h2 className="text-base font-semibold text-fg">Manually Assign Badge / Achievement</h2>
            <p className="mt-1 text-xs text-fgMuted">
              Grant any milestone or special ecosystem badge directly to a builder. Pins a W3C
              attestation to IPFS and locks an ERC-5192 credential on their profile.
            </p>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] text-fgSecondary">Recipient (.teiza)</label>
                <select
                  value={assignRecipient}
                  onChange={(e) => setAssignRecipient(e.target.value)}
                  className="w-full rounded-xl bg-inset px-3.5 py-2.5 text-xs text-fg outline-none"
                >
                  {builders.map((b) => (
                    <option key={b.handle} value={b.handle}>
                      {b.handle}.teiza ({b.displayName})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-fgSecondary">Badge / Achievement</label>
                <select
                  value={assignBadgeId}
                  onChange={(e) => setAssignBadgeId(e.target.value)}
                  className="w-full rounded-xl bg-inset px-3.5 py-2.5 text-xs text-fg outline-none"
                >
                  <optgroup label="Special Ecosystem Badges">
                    {BADGE_CATALOG.filter((b) => b.category === "special").map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.title} ({BADGE_TIER_LABEL[b.tier]})
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Milestone Achievements">
                    {BADGE_CATALOG.filter((b) => b.category === "milestone").map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.title} ({BADGE_TIER_LABEL[b.tier]})
                      </option>
                    ))}
                  </optgroup>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-fgSecondary">Issuer / Admin Name</label>
                <input
                  type="text"
                  value={assignIssuer}
                  onChange={(e) => setAssignIssuer(e.target.value)}
                  className="w-full rounded-xl bg-inset px-3.5 py-2.5 text-xs text-fg outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-fgSecondary">
                  Proof URL (optional)
                </label>
                <input
                  type="url"
                  placeholder="https://github.com/..."
                  value={assignProofUrl}
                  onChange={(e) => setAssignProofUrl(e.target.value)}
                  className="w-full rounded-xl bg-inset px-3.5 py-2.5 text-xs text-fg outline-none placeholder:text-fgMuted"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-[11px] text-fgSecondary">
                  Citation / Assignment Reason
                </label>
                <textarea
                  rows={2}
                  value={assignCitation}
                  onChange={(e) => setAssignCitation(e.target.value)}
                  placeholder="Why is this builder receiving this badge?"
                  className="w-full rounded-xl bg-inset px-3.5 py-2.5 text-xs text-fg outline-none placeholder:text-fgMuted"
                />
              </div>
            </div>

            <button
              type="button"
              disabled={assignBusy}
              onClick={handleManualAssign}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-cta px-5 py-2.5 text-xs font-medium text-ctaFg transition hover:bg-ctaHover disabled:opacity-50"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              {assignBusy ? "Pinning & Assigning…" : "Assign Badge & Mint ERC-5192"}
            </button>
          </div>

          {/* Live Badge Preview + Assigned List */}
          <div className="space-y-6 lg:col-span-5">
            <div className="rounded-3xl bg-surface p-6">
              <div className="text-[10px] font-medium uppercase tracking-wider text-fgMuted">
                Badge Preview
              </div>
              <div className="mt-4 flex items-center gap-4">
                <BadgeArtwork
                  code={selectedBadgeDef.code}
                  tier={selectedBadgeDef.tier}
                  unlocked
                  size="lg"
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-md bg-inset px-2 py-0.5 font-mono text-[9px] uppercase text-fgSecondary">
                      {BADGE_TIER_LABEL[selectedBadgeDef.tier]}
                    </span>
                    <span className="rounded-md bg-inset px-2 py-0.5 font-mono text-[9px] uppercase text-fgMuted">
                      {selectedBadgeDef.code}
                    </span>
                  </div>
                  <h3 className="mt-1.5 text-sm font-semibold text-fg">
                    {selectedBadgeDef.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-fgSecondary">
                    {selectedBadgeDef.description}
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-3xl bg-surface p-6">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-fg">
                  Assigned Badges on {selectedBuilderObj?.handle}.teiza
                </h3>
                <span className="font-mono text-[10px] text-fgMuted">
                  {selectedBuilderObj?.assignedBadges?.length ?? 0}
                </span>
              </div>

              {!selectedBuilderObj?.assignedBadges?.length ? (
                <div className="mt-3 rounded-2xl bg-inset p-6 text-center text-xs text-fgMuted">
                  No manually assigned badges yet.
                </div>
              ) : (
                <div className="mt-3 space-y-2.5">
                  {selectedBuilderObj.assignedBadges.map((ab) => (
                    <div
                      key={ab.id}
                      className="flex items-center justify-between gap-3 rounded-2xl bg-inset p-3"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <BadgeArtwork code={ab.code} tier={ab.tier} unlocked size="sm" />
                        <div className="min-w-0">
                          <div className="truncate text-xs font-semibold text-fg">{ab.title}</div>
                          <div className="truncate font-mono text-[10px] text-fgMuted">
                            by {ab.assignedBy} · {new Date(ab.assignedAt).toLocaleDateString()}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          handleRevokeBadge(selectedBuilderObj.handle, ab.badgeId, ab.title)
                        }
                        aria-label={`Revoke ${ab.title}`}
                        title="Revoke badge"
                        className="rounded-lg bg-surface p-2 text-fgMuted transition hover:text-danger"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SECTION 3 — ESCROW & CERTIFICATES (existing sponsor tools) */}
      {section === "escrow" && (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Create Opportunity */}
            <div className="rounded-3xl bg-surface p-6 lg:col-span-7">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-fg">Create Zero-Yield Opportunity</h2>
                <span
                  className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[10px] text-success"
                  style={{ backgroundColor: "var(--success-bg)" }}
                >
                  <Lock className="h-3 w-3" />
                  0% Yield
                </span>
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-[11px] text-fgSecondary">Title</label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Build MYRC Wholesale Invoice Settlement Demo"
                    className="w-full rounded-xl bg-inset px-3.5 py-2.5 text-xs text-fg outline-none placeholder:text-fgMuted"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-fgSecondary">Sponsor Name</label>
                  <input
                    type="text"
                    value={sponsorName}
                    onChange={(e) => setSponsorName(e.target.value)}
                    className="w-full rounded-xl bg-inset px-3.5 py-2.5 text-xs text-fg outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-fgSecondary">Track Type</label>
                  <select
                    value={kind}
                    onChange={(e) => setKind(e.target.value as OpportunityKind)}
                    className="w-full rounded-xl bg-inset px-3.5 py-2.5 text-xs text-fg outline-none"
                  >
                    <option value="bounty">Bounty</option>
                    <option value="hackathon">Hackathon</option>
                    <option value="grant">Milestone Grant</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-fgSecondary">Asset</label>
                  <select
                    value={asset}
                    onChange={(e) => setAsset(e.target.value as AssetSymbol)}
                    className="w-full rounded-xl bg-inset px-3.5 py-2.5 text-xs text-fg outline-none"
                  >
                    <option value="MYRC">MYRC (Shariah Ringgit)</option>
                    <option value="TEIZA">TEIZA</option>
                    <option value="USDC">USDC</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-fgSecondary">Budget ({asset})</label>
                  <input
                    type="number"
                    min={100}
                    value={budget}
                    onChange={(e) => setBudget(Number(e.target.value))}
                    className="w-full rounded-xl bg-inset px-3.5 py-2.5 font-mono text-xs text-fg outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-fgSecondary">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as OpportunityCategory)}
                    className="w-full rounded-xl bg-inset px-3.5 py-2.5 text-xs text-fg outline-none"
                  >
                    {OPPORTUNITY_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-fgSecondary">Min Identity Tier</label>
                  <select
                    value={minTier}
                    onChange={(e) => setMinTier(Number(e.target.value) as ComplianceTier)}
                    className="w-full rounded-xl bg-inset px-3.5 py-2.5 text-xs text-fg outline-none"
                  >
                    <option value={0}>Tier 0 · Open Builder</option>
                    <option value={1}>Tier 1 · SSDID Verified</option>
                    <option value={2}>Tier 2 · SOVRA Ready</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-fgSecondary">Deadline (Days)</label>
                  <input
                    type="number"
                    min={1}
                    max={180}
                    value={deadlineDays}
                    onChange={(e) => setDeadlineDays(Number(e.target.value))}
                    className="w-full rounded-xl bg-inset px-3.5 py-2.5 font-mono text-xs text-fg outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-[11px] text-fgSecondary">Brief</label>
                  <textarea
                    rows={3}
                    value={summary}
                    onChange={(e) => setSummary(e.target.value)}
                    placeholder="Describe scope, judging rubric, and TEIZA Devnet requirements..."
                    className="w-full rounded-xl bg-inset px-3.5 py-2.5 text-xs text-fg outline-none placeholder:text-fgMuted"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={handleCreate}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-cta px-5 py-2.5 text-xs font-medium text-ctaFg transition hover:bg-ctaHover"
              >
                <Plus className="h-3.5 w-3.5" />
                Lock Funds &amp; Publish Listing
              </button>
            </div>

            {/* Atomic Payout & Badge Mint */}
            <div className="rounded-3xl bg-surface p-6 lg:col-span-5">
              <div className="flex items-center gap-2">
                <Award className="h-4 w-4 text-success" />
                <h2 className="text-base font-semibold text-fg">Atomic Payout &amp; Badge Mint</h2>
              </div>
              <p className="mt-1 text-xs text-fgMuted">
                Select a submission, distribute escrowed funds, mint an ERC-5192 badge, and emit an
                AuditReceipt in one atomic step.
              </p>

              {!activeOpp ? (
                <div className="mt-5 rounded-2xl bg-inset p-6 text-center text-xs text-fgMuted">
                  No open opportunities with submissions yet.
                </div>
              ) : (
                <div className="mt-5 space-y-3.5">
                  <div>
                    <label className="mb-1 block text-[11px] text-fgSecondary">Opportunity</label>
                    <select
                      value={activeOpp.id}
                      onChange={(e) => {
                        setSelectedOppId(e.target.value);
                        setSelectedWinner("");
                      }}
                      className="w-full rounded-xl bg-inset px-3.5 py-2.5 text-xs text-fg outline-none"
                    >
                      {openWithSubs.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.title} ({fmtNumber(o.remainingBudget)} {o.assetSymbol})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] text-fgSecondary">Winner Submission</label>
                    <select
                      value={selectedWinner || activeOpp.submissions[0]?.builderAddress || ""}
                      onChange={(e) => setSelectedWinner(e.target.value)}
                      className="w-full rounded-xl bg-inset px-3.5 py-2.5 text-xs text-fg outline-none"
                    >
                      {activeOpp.submissions.map((s) => (
                        <option key={s.id} value={s.builderAddress}>
                          {s.builderHandle}.teiza — {s.summary.slice(0, 42)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] text-fgSecondary">
                      Payout Amount ({activeOpp.assetSymbol} · max {fmtNumber(activeOpp.remainingBudget)})
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={activeOpp.remainingBudget}
                      value={awardAmount}
                      onChange={(e) => setAwardAmount(Number(e.target.value))}
                      className="w-full rounded-xl bg-inset px-3.5 py-2.5 font-mono text-xs text-fg outline-none"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={handleAward}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-cta py-3 text-xs font-medium text-ctaFg transition hover:bg-ctaHover"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Pay Winner &amp; Mint Soulbound Badge
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Issue Verifiable Certificate Card */}
          <div className="rounded-3xl bg-surface p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-success" />
                <div>
                  <h2 className="text-base font-semibold text-fg">Issue Verifiable Certificate</h2>
                  <p className="text-xs text-fgMuted">
                    Mint a printable, QR-verifiable ERC-5192 certificate pinned to IPFS CIDv1.
                  </p>
                </div>
              </div>
              {lastIssuedCode && (
                <Link
                  href={`/verify/${lastIssuedCode}`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-inset px-3 py-1.5 font-mono text-[11px] font-medium text-success hover:bg-elevated"
                >
                  Verify {lastIssuedCode}
                  <ExternalLink className="h-3 w-3" />
                </Link>
              )}
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1 block text-[11px] text-fgSecondary">Recipient (.teiza)</label>
                <select
                  value={certRecipient}
                  onChange={(e) => setCertRecipient(e.target.value)}
                  className="w-full rounded-xl bg-inset px-3.5 py-2.5 text-xs text-fg outline-none"
                >
                  {builders.map((b) => (
                    <option key={b.handle} value={b.handle}>
                      {b.handle}.teiza ({b.displayName})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-fgSecondary">Category</label>
                <select
                  value={certCategory}
                  onChange={(e) => setCertCategory(e.target.value as CertificateCategory)}
                  className="w-full rounded-xl bg-inset px-3.5 py-2.5 text-xs text-fg outline-none"
                >
                  <option value="Certification">Certification</option>
                  <option value="Hackathon">Hackathon</option>
                  <option value="Bootcamp">Bootcamp</option>
                  <option value="Security Audit">Security Audit</option>
                  <option value="e-Residency">e-Residency</option>
                  <option value="TVET">TVET (SKM / DKM / DLKM)</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-fgSecondary">Issuing Organization</label>
                <input
                  type="text"
                  value={certIssuer}
                  onChange={(e) => setCertIssuer(e.target.value)}
                  className="w-full rounded-xl bg-inset px-3.5 py-2.5 text-xs text-fg outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-fgSecondary">Certificate Title</label>
                <input
                  type="text"
                  value={certTitle}
                  onChange={(e) => setCertTitle(e.target.value)}
                  placeholder="e.g. TEIZA Solidity Cohort II"
                  className="w-full rounded-xl bg-inset px-3.5 py-2.5 text-xs text-fg outline-none placeholder:text-fgMuted"
                />
              </div>
              <div className="sm:col-span-2 lg:col-span-3">
                <input
                  type="text"
                  value={certDesc}
                  onChange={(e) => setCertDesc(e.target.value)}
                  placeholder="Citation / description printed on the verifiable certificate..."
                  className="w-full rounded-xl bg-inset px-3.5 py-2.5 text-xs text-fg outline-none placeholder:text-fgMuted"
                />
              </div>
              <button
                type="button"
                disabled={certBusy}
                onClick={handleIssueCertificate}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-cta px-4 py-2.5 text-xs font-medium text-ctaFg hover:bg-ctaHover disabled:opacity-50"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                {certBusy ? "Issuing…" : "Issue Certificate"}
              </button>
            </div>
          </div>

          {/* AuditReceipt Ledger */}
          <div className="rounded-3xl bg-surface p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <FileCheck2 className="h-4 w-4 text-fg" />
                <div>
                  <h2 className="text-base font-semibold text-fg">
                    AuditReceipt Ledger ({receipts.length})
                  </h2>
                  <p className="text-xs text-fgMuted">
                    Read-only payout trail ready for Shariah boards, auditors, and treasury reporting.
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={exportCsv}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-inset px-3.5 py-2 text-xs font-medium text-fg hover:bg-elevated"
                >
                  <Download className="h-3.5 w-3.5" />
                  CSV
                </button>
                <button
                  type="button"
                  onClick={exportJson}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-inset px-3.5 py-2 text-xs font-medium text-fg hover:bg-elevated"
                >
                  <Download className="h-3.5 w-3.5" />
                  JSON
                </button>
              </div>
            </div>

            <div className="mt-4 space-y-2.5 sm:hidden">
              {receipts.map((r) => (
                <div key={r.id} className="rounded-2xl bg-inset p-4 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-medium text-fg">{r.oppTitle}</div>
                      <div className="mt-0.5 text-[10px] text-fgMuted">{r.sponsorName}</div>
                    </div>
                    <span className="shrink-0 font-mono font-semibold text-success tabular-nums">
                      {fmtNumber(r.amount)} {r.assetSymbol}
                    </span>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-fgMuted">
                    <span className="font-sans font-medium text-fg">{r.winnerHandle}.teiza</span>
                    <span>Badge #{r.credentialTokenId}</span>
                    <span>{shortAddr(r.proofHash)}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 hidden overflow-x-auto sm:block">
              <table className="w-full min-w-[640px] text-left text-xs">
                <thead className="text-[10px] uppercase tracking-wider text-fgMuted">
                  <tr>
                    <th className="pb-2.5 pr-4 font-medium">Opportunity</th>
                    <th className="pb-2.5 pr-4 font-medium">Winner</th>
                    <th className="pb-2.5 pr-4 font-medium">Payout</th>
                    <th className="pb-2.5 pr-4 font-medium">Badge</th>
                    <th className="pb-2.5 font-medium">Proof Hash</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-inset/60">
                  {receipts.map((r) => (
                    <tr key={r.id}>
                      <td className="py-3 pr-4">
                        <div className="font-medium text-fg">{r.oppTitle}</div>
                        <div className="text-[10px] text-fgMuted">{r.sponsorName}</div>
                      </td>
                      <td className="py-3 pr-4 font-medium text-fg">{r.winnerHandle}.teiza</td>
                      <td className="py-3 pr-4 font-mono font-semibold text-success tabular-nums">
                        {fmtNumber(r.amount)} {r.assetSymbol}
                      </td>
                      <td className="py-3 pr-4 font-mono text-fgSecondary">#{r.credentialTokenId}</td>
                      <td className="py-3 font-mono text-fgMuted">{shortAddr(r.proofHash)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Sponsor Handle Vouchers (.teiza Coupons) */}
          <div className="rounded-3xl bg-surface p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-fg">
                  Sponsor Handle Vouchers (.teiza Coupons)
                </h2>
                <p className="mt-0.5 text-xs text-fgMuted">
                  Waive the 10 MYRC anti-Sybil registration fee for 5+ character handles at
                  hackathons, TVET cohorts, and partner workshops.
                </p>
              </div>
              <span className="rounded-full bg-inset px-2.5 py-1 font-mono text-[10px] text-fgSecondary">
                {handleVouchers.length} Active
              </span>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-12">
              <input
                type="text"
                placeholder="Code (e.g. KL-BUILD-2026)"
                value={vCode}
                onChange={(e) => setVCode(e.target.value)}
                className="rounded-xl bg-inset px-3.5 py-2.5 font-mono text-xs uppercase text-fg outline-none placeholder:normal-case placeholder:text-fgMuted sm:col-span-3"
              />
              <input
                type="text"
                placeholder="Campaign / Event label"
                value={vLabel}
                onChange={(e) => setVLabel(e.target.value)}
                className="rounded-xl bg-inset px-3.5 py-2.5 text-xs text-fg outline-none placeholder:text-fgMuted sm:col-span-5"
              />
              <input
                type="number"
                min={1}
                value={vMaxUses}
                onChange={(e) => setVMaxUses(Number(e.target.value))}
                className="rounded-xl bg-inset px-3.5 py-2.5 font-mono text-xs text-fg outline-none sm:col-span-2"
              />
              <button
                type="button"
                onClick={() => {
                  const res = createHandleVoucher({
                    code: vCode,
                    label: vLabel,
                    maxUses: Number(vMaxUses),
                    createdBy: reviewerName || "TEIZA Foundation",
                  });
                  if (!res.ok) {
                    onToast(res.error || "Could not create voucher", "danger");
                    return;
                  }
                  setVCode("");
                  setVLabel("");
                  onToast(`Created voucher ${res.voucher?.code}`, "success");
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-cta px-4 py-2.5 text-xs font-medium text-ctaFg transition hover:bg-ctaHover sm:col-span-2"
              >
                <Plus className="h-3.5 w-3.5" />
                Create
              </button>
            </div>

            <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
              {handleVouchers.map((v) => (
                <div
                  key={v.code}
                  className="flex items-center justify-between gap-3 rounded-2xl bg-inset px-4 py-3 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-mono font-semibold text-fg">{v.code}</div>
                    <div className="truncate text-[11px] text-fgMuted">{v.label}</div>
                  </div>
                  <span className="shrink-0 rounded-full bg-surface px-2.5 py-1 font-mono text-[10px] text-fgSecondary">
                    {v.remainingUses} / {v.maxUses} left
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
