"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { keccak256, toHex } from "viem";
import {
  writeAddProject,
  writeAttestTier,
  writeAwardAndDistribute,
  writeCancelAndRefund,
  writeCreateOpportunity,
  writeIssueCertificate,
  writeRegisterOrUpdateProfile,
  writeRenewHandle,
  writeSetAvatar,
  writeSubmitWork,
} from "./onchainWrite";
import { getBadgeById } from "./badges";
import { HANDLE_PRICING, getHandleQuote } from "./handlePricing";
import {
  SEED_BUILDERS,
  SEED_OPPORTUNITIES,
  SEED_RECEIPTS,
  SEED_VERIFICATION_CLAIMS,
} from "./seedData";
import {
  ASSET_USD_RATE,
  inferCountryFromLocation,
  isMalaysianProfile,
  type AssetSymbol,
  type AssignedBadge,
  type AuditReceipt,
  type AvailabilityStatus,
  type BuilderCategory,
  type BuilderProfile,
  type Certificate,
  type CertificateCategory,
  type ComplianceTier,
  type Endorsement,
  type ExperienceItem,
  type HandleVoucher,
  type HireRequest,
  type JudgingCriterion,
  type LearnTrackProgress,
  type ListingComment,
  type ListingResource,
  type Opportunity,
  type OpportunityCategory,
  type OpportunityKind,
  type PortfolioProject,
  type PrizeTier,
  type SoulboundCredential,
  type TvetAuthority,
  type TvetCredential,
  type TvetLevel,
  type VerificationClaim,
} from "./types";

interface PersistedState {
  builders: BuilderProfile[];
  opportunities: Opportunity[];
  receipts: AuditReceipt[];
  hireRequests: HireRequest[];
  verificationClaims: VerificationClaim[];
  handleVouchers: HandleVoucher[];
  learnProgress: Record<string, LearnTrackProgress>;
  nextTokenId: number;
  nextOppId: number;
  nextCertSeq: number;
}

interface RegisterProfileInput {
  address: string;
  handle: string;
  displayName: string;
  category?: BuilderCategory;
  bio: string;
  location: string;
  country?: string;
  skills: string[];
  github?: string;
  xHandle?: string;
  website?: string;
  hourlyRateUsd?: number;
  avatarUri?: string;
  voucherCode?: string;
  provider?: unknown | null;
}

interface AddProjectInput {
  title: string;
  tagline: string;
  role: string;
  summary: string;
  tags: string[];
  repoUrl?: string;
  liveUrl?: string;
  deployedContract?: string;
  coverUri?: string;
  provider?: unknown | null;
}

interface IssueCertificateInput {
  recipientHandle: string;
  title: string;
  category: CertificateCategory;
  issuerName: string;
  description: string;
  sponsorAddress?: string;
  learnTrackSlug?: string;
  provider?: unknown | null;
}

interface AttachTvetInput {
  address: string;
  level: TvetLevel;
  nossCode: string;
  field: string;
  institution: string;
  authority: TvetAuthority;
  serialNumber?: string;
  proofUrl?: string;
  verifiedByIssuer?: boolean;
  provider?: unknown | null;
}

interface SubmitTierClaimInput {
  address: string;
  requestedTier: ComplianceTier;
  issuerLabel: string;
  proofUrl?: string;
  note?: string;
}

interface SubmitBadgeClaimInput {
  address: string;
  badgeId: string;
  proofUrl?: string;
  note?: string;
}

interface ReviewClaimInput {
  claimId: string;
  decision: "approved" | "rejected";
  reviewerName?: string;
  reviewNote?: string;
  provider?: unknown | null;
}

interface ManualBadgeAssignInput {
  recipientHandle: string;
  badgeId: string;
  assignedBy: string;
  citation?: string;
  proofUrl?: string;
  provider?: unknown | null;
}

interface AddEndorsementInput {
  fromAddress: string;
  skill: string;
  message: string;
}

interface HireRequestInput {
  toHandle: string;
  fromName: string;
  fromAddress: string;
  title: string;
  budget: number;
  assetSymbol: AssetSymbol;
  summary: string;
}

interface CreateOpportunityInput {
  kind: OpportunityKind;
  category: OpportunityCategory;
  title: string;
  sponsorName: string;
  sponsorAddress: string;
  assetSymbol: AssetSymbol;
  totalBudget: number;
  minTier: ComplianceTier;
  deadlineDays: number;
  summary: string;
  requirements: string[];
  skills?: string[];
  judgingCriteria?: JudgingCriterion[];
  resources?: ListingResource[];
  contactUrl?: string;
  sealedSubmissions?: boolean;
  shariahCompliant?: boolean;
  prizeTiers: PrizeTier[];
  tracks?: string[];
  provider?: unknown | null;
}

interface SubmitWorkInput {
  oppId: string;
  builderAddress: string;
  projectTitle?: string;
  track?: string;
  demoUrl?: string;
  teammates?: string[];
  summary: string;
  submissionUri: string;
  provider?: unknown | null;
}

interface AddCommentInput {
  authorAddress?: string | null;
  authorName?: string;
  message: string;
}

interface AwardWinnerInput {
  builderAddress: string;
  amount: number;
  rank: string;
  badgeTitle: string;
}

interface SphereStoreContextValue {
  builders: BuilderProfile[];
  opportunities: Opportunity[];
  receipts: AuditReceipt[];
  hireRequests: HireRequest[];
  verificationClaims: VerificationClaim[];
  handleVouchers: HandleVoucher[];
  learnProgress: Record<string, LearnTrackProgress>;
  hydrated: boolean;
  markLessonComplete: (trackSlug: string, lessonId: string) => void;
  recordQuizResult: (
    trackSlug: string,
    scorePct: number,
    passed: boolean,
    proofNote?: string
  ) => void;
  getProfileByAddress: (addr?: string | null) => BuilderProfile | undefined;
  getProfileByHandle: (handle: string) => BuilderProfile | undefined;
  getCertificateById: (certId: string) => Certificate | undefined;
  getOpportunityById: (id: string) => Opportunity | undefined;
  registerOrUpdateProfile: (
    input: RegisterProfileInput
  ) => Promise<{
    ok: boolean;
    error?: string;
    profile?: BuilderProfile;
    ipfsCid?: string;
    txHash?: string;
    paidMyrc?: number;
    voucherApplied?: string;
  }>;
  renewHandle: (
    address: string,
    provider?: unknown | null
  ) => Promise<{ ok: boolean; error?: string; priceMyrc?: number; newExpiry?: string; txHash?: string }>;
  createHandleVoucher: (input: {
    code: string;
    label: string;
    maxUses: number;
    createdBy?: string;
  }) => { ok: boolean; error?: string; voucher?: HandleVoucher };
  updateAvatar: (
    address: string,
    avatarUri: string,
    provider?: unknown | null
  ) => Promise<{ ok: boolean; error?: string; ipfsCid?: string; txHash?: string }>;
  updateAvailability: (
    address: string,
    availability: AvailabilityStatus,
    hourlyRateUsd?: number
  ) => { ok: boolean; error?: string };
  addPortfolioProject: (
    address: string,
    input: AddProjectInput
  ) => Promise<{ ok: boolean; error?: string; project?: PortfolioProject; ipfsCid?: string; txHash?: string }>;
  addExperience: (
    address: string,
    item: Omit<ExperienceItem, "id">
  ) => { ok: boolean; error?: string };
  addEndorsement: (
    toHandle: string,
    input: AddEndorsementInput
  ) => Promise<{ ok: boolean; error?: string; endorsement?: Endorsement }>;
  issueCertificate: (
    input: IssueCertificateInput
  ) => Promise<{ ok: boolean; error?: string; certificate?: Certificate; ipfsCid?: string; txHash?: string }>;
  attachTvetCredential: (
    input: AttachTvetInput
  ) => Promise<{ ok: boolean; error?: string; tvet?: TvetCredential; claim?: VerificationClaim; certCode?: string }>;
  submitTierVerificationClaim: (
    input: SubmitTierClaimInput
  ) => { ok: boolean; error?: string; claim?: VerificationClaim };
  submitBadgeClaim: (
    input: SubmitBadgeClaimInput
  ) => { ok: boolean; error?: string; claim?: VerificationClaim };
  reviewVerificationClaim: (
    input: ReviewClaimInput
  ) => Promise<{ ok: boolean; error?: string; claim?: VerificationClaim }>;
  assignBadgeManually: (
    input: ManualBadgeAssignInput
  ) => Promise<{ ok: boolean; error?: string; badge?: AssignedBadge; ipfsCid?: string }>;
  revokeAssignedBadge: (
    recipientHandle: string,
    badgeId: string
  ) => { ok: boolean; error?: string };
  submitHireRequest: (
    input: HireRequestInput
  ) => Promise<{ ok: boolean; error?: string; request?: HireRequest }>;
  attestBuilderTier: (
    address: string,
    tier: ComplianceTier,
    issuerLabel: string,
    salt?: string,
    provider?: unknown | null
  ) => { ok: boolean; commitment?: string; error?: string };
  createOpportunity: (
    input: CreateOpportunityInput
  ) => Promise<{ ok: boolean; opportunity?: Opportunity; ipfsCid?: string; error?: string }>;
  cancelOpportunity: (
    oppId: string,
    sponsorAddress: string,
    provider?: unknown | null
  ) => { ok: boolean; refundedAmount?: number; error?: string };
  submitWork: (
    input: SubmitWorkInput
  ) => Promise<{ ok: boolean; proofHash?: string; ipfsCid?: string; txHash?: string; error?: string }>;
  updateSubmission: (
    input: SubmitWorkInput
  ) => Promise<{ ok: boolean; proofHash?: string; ipfsCid?: string; error?: string }>;
  addOpportunityComment: (
    oppId: string,
    input: AddCommentInput
  ) => { ok: boolean; comment?: ListingComment; error?: string };
  awardWinners: (
    oppId: string,
    sponsorAddress: string,
    winners: AwardWinnerInput[],
    markComplete: boolean,
    provider?: unknown | null
  ) => { ok: boolean; receipts?: AuditReceipt[]; error?: string };
  resetDemoState: () => void;
}

const SEED_HANDLE_VOUCHERS: HandleVoucher[] = [
  {
    code: "TEIZA-HACK-2026",
    label: "ASEAN Sovereign Finance Hackathon 2026",
    remainingUses: 50,
    maxUses: 50,
    createdBy: "TEIZA Foundation",
    createdAt: new Date().toISOString(),
  },
  {
    code: "TVET-MY-2026",
    label: "Malaysia TVET / MyDAC Builder Cohort",
    remainingUses: 25,
    maxUses: 25,
    createdBy: "MyDAC / JPK Pilot",
    createdAt: new Date().toISOString(),
  },
];

const STORAGE_KEY = "spherex-state-v12";
const HANDLE_RE = /^[a-z0-9](?:[a-z0-9-]{1,30}[a-z0-9])$/;

const INITIAL_STATE: PersistedState = {
  builders: SEED_BUILDERS,
  opportunities: SEED_OPPORTUNITIES,
  receipts: SEED_RECEIPTS,
  hireRequests: [],
  verificationClaims: SEED_VERIFICATION_CLAIMS,
  handleVouchers: SEED_HANDLE_VOUCHERS,
  learnProgress: {},
  nextTokenId: 210,
  nextOppId: 9,
  nextCertSeq: 10,
};

const SphereStoreContext = createContext<SphereStoreContextValue | null>(null);

function normalizeHandle(raw: string): string {
  return raw.trim().toLowerCase().replace(/\.teiza$/i, "");
}

async function pinJson(payload: unknown, name: string): Promise<{ cid?: string; uri?: string }> {
  try {
    const res = await fetch("/api/ipfs/pin", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ payload, name }),
    });
    if (!res.ok) return {};
    const data = (await res.json()) as { ok?: boolean; cid?: string; uri?: string };
    return data.ok ? { cid: data.cid, uri: data.uri } : {};
  } catch {
    return {};
  }
}

export function SphereStoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PersistedState>(INITIAL_STATE);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedState>;
        if (
          Array.isArray(parsed.builders) &&
          Array.isArray(parsed.opportunities) &&
          Array.isArray(parsed.receipts)
        ) {
          setState({
            builders: parsed.builders.map((b) => ({
              ...b,
              category:
                (b.category as string) === "KOL"
                  ? "Marketing & KOL"
                  : (b.category ?? "Engineer"),
              availability: b.availability ?? "available",
              projects: Array.isArray(b.projects) ? b.projects : [],
              certificates: Array.isArray(b.certificates) ? b.certificates : [],
              assignedBadges: Array.isArray(b.assignedBadges) ? b.assignedBadges : [],
              experience: Array.isArray(b.experience) ? b.experience : [],
              endorsements: Array.isArray(b.endorsements) ? b.endorsements : [],
              activityWeeks: Array.isArray(b.activityWeeks) ? b.activityWeeks : new Array(112).fill(0),
              earningsHistory: Array.isArray(b.earningsHistory) ? b.earningsHistory : [],
            })),
            opportunities: parsed.opportunities.map((o) => ({
              ...o,
              category:
                (o.category as string) === "KOL" ? "Marketing & KOL" : o.category,
            })),
            receipts: parsed.receipts,
            hireRequests: Array.isArray(parsed.hireRequests) ? parsed.hireRequests : [],
            verificationClaims: Array.isArray(parsed.verificationClaims)
              ? parsed.verificationClaims
              : SEED_VERIFICATION_CLAIMS,
            handleVouchers: Array.isArray(parsed.handleVouchers)
              ? parsed.handleVouchers
              : SEED_HANDLE_VOUCHERS,
            learnProgress:
              parsed.learnProgress && typeof parsed.learnProgress === "object"
                ? parsed.learnProgress
                : {},
            nextTokenId: typeof parsed.nextTokenId === "number" ? parsed.nextTokenId : 210,
            nextOppId: typeof parsed.nextOppId === "number" ? parsed.nextOppId : 9,
            nextCertSeq: typeof parsed.nextCertSeq === "number" ? parsed.nextCertSeq : 10,
          });
        }
      }
    } catch {
      // ignore corrupted storage
    } finally {
      setHydrated(true);
    }

    // Background sync from Cloudflare D1 / shared state endpoint when available
    let cancelled = false;
    fetch("/api/state", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json: { ok?: boolean; source?: string; state?: Partial<PersistedState> } | null) => {
        if (cancelled || !json?.ok || json.source !== "d1" || !json.state) return;
        const parsed = json.state;
        if (
          Array.isArray(parsed.builders) &&
          Array.isArray(parsed.opportunities) &&
          Array.isArray(parsed.receipts)
        ) {
          setState({
            builders: parsed.builders.map((b) => ({
              ...b,
              category:
                (b.category as string) === "KOL"
                  ? "Marketing & KOL"
                  : (b.category ?? "Engineer"),
              availability: b.availability ?? "available",
              projects: Array.isArray(b.projects) ? b.projects : [],
              certificates: Array.isArray(b.certificates) ? b.certificates : [],
              assignedBadges: Array.isArray(b.assignedBadges) ? b.assignedBadges : [],
              experience: Array.isArray(b.experience) ? b.experience : [],
              endorsements: Array.isArray(b.endorsements) ? b.endorsements : [],
              activityWeeks: Array.isArray(b.activityWeeks) ? b.activityWeeks : new Array(112).fill(0),
              earningsHistory: Array.isArray(b.earningsHistory) ? b.earningsHistory : [],
            })),
            opportunities: parsed.opportunities.map((o) => ({
              ...o,
              category:
                (o.category as string) === "KOL" ? "Marketing & KOL" : o.category,
            })),
            receipts: parsed.receipts,
            hireRequests: Array.isArray(parsed.hireRequests) ? parsed.hireRequests : [],
            verificationClaims: Array.isArray(parsed.verificationClaims)
              ? parsed.verificationClaims
              : SEED_VERIFICATION_CLAIMS,
            handleVouchers: Array.isArray(parsed.handleVouchers)
              ? parsed.handleVouchers
              : SEED_HANDLE_VOUCHERS,
            learnProgress:
              parsed.learnProgress && typeof parsed.learnProgress === "object"
                ? parsed.learnProgress
                : {},
            nextTokenId: typeof parsed.nextTokenId === "number" ? parsed.nextTokenId : 210,
            nextOppId: typeof parsed.nextOppId === "number" ? parsed.nextOppId : 9,
            nextCertSeq: typeof parsed.nextCertSeq === "number" ? parsed.nextCertSeq : 10,
          });
        }
      })
      .catch(() => {
        // stay on localStorage seamlessly
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const syncSharedState = useCallback((next: PersistedState) => {
    try {
      fetch("/api/state", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(next),
      }).catch(() => {});
    } catch {
      // ignore offline errors
    }
  }, []);

  const persist = useCallback(
    (next: PersistedState) => {
      setState(next);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore quota errors
      }
      syncSharedState(next);
    },
    [syncSharedState]
  );

  const updateState = useCallback(
    (updater: (prev: PersistedState) => PersistedState) => {
      setState((prev) => {
        const next = updater(prev);
        if (next === prev) return prev;
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore quota errors
        }
        syncSharedState(next);
        return next;
      });
    },
    [syncSharedState]
  );

  const markLessonComplete = useCallback(
    (trackSlug: string, lessonId: string) => {
      updateState((prev) => {
        const existing = prev.learnProgress[trackSlug] ?? {
          trackSlug,
          completedLessonIds: [],
          quizBestScore: 0,
          quizPassed: false,
        };
        if (existing.completedLessonIds.includes(lessonId)) return prev;
        return {
          ...prev,
          learnProgress: {
            ...prev.learnProgress,
            [trackSlug]: {
              ...existing,
              completedLessonIds: [...existing.completedLessonIds, lessonId],
            },
          },
        };
      });
    },
    [updateState]
  );

  const recordQuizResult = useCallback(
    (trackSlug: string, scorePct: number, passed: boolean, proofNote?: string) => {
      updateState((prev) => {
        const existing = prev.learnProgress[trackSlug] ?? {
          trackSlug,
          completedLessonIds: [],
          quizBestScore: 0,
          quizPassed: false,
        };
        return {
          ...prev,
          learnProgress: {
            ...prev.learnProgress,
            [trackSlug]: {
              ...existing,
              quizBestScore: Math.max(existing.quizBestScore, scorePct),
              quizPassed: existing.quizPassed || passed,
              proofNote: proofNote !== undefined ? proofNote : existing.proofNote,
            },
          },
        };
      });
    },
    [updateState]
  );

  const getProfileByAddress = useCallback(
    (addr?: string | null) => {
      if (!addr) return undefined;
      const lower = addr.toLowerCase();
      return state.builders.find((b) => b.address.toLowerCase() === lower);
    },
    [state.builders]
  );

  const getProfileByHandle = useCallback(
    (handle: string) => {
      const norm = normalizeHandle(handle);
      return state.builders.find((b) => b.handle.toLowerCase() === norm);
    },
    [state.builders]
  );

  const getCertificateById = useCallback(
    (certId: string) => {
      const q = certId.trim().toLowerCase();
      for (const b of state.builders) {
        for (const c of b.certificates ?? []) {
          if (c.id.toLowerCase() === q || c.certCode.toLowerCase() === q) {
            return c;
          }
        }
      }
      return undefined;
    },
    [state.builders]
  );

  const getOpportunityById = useCallback(
    (id: string) => state.opportunities.find((o) => o.id === id),
    [state.opportunities]
  );

  const registerOrUpdateProfile = useCallback(
    async (input: RegisterProfileInput) => {
      const handle = normalizeHandle(input.handle);
      if (!HANDLE_RE.test(handle)) {
        return {
          ok: false,
          error: "Handle must be 3 to 32 chars, lowercase letters, digits, or inner hyphens.",
        };
      }

      const addrLower = input.address.toLowerCase();
      const taken = state.builders.find(
        (b) => b.handle.toLowerCase() === handle && b.address.toLowerCase() !== addrLower
      );
      if (taken) {
        return { ok: false, error: `${handle}.teiza is already registered.` };
      }

      const quote = getHandleQuote(handle);
      if (quote.reserved) {
        return {
          ok: false,
          error: `${handle}.teiza is reserved for institutional governance.`,
        };
      }

      const existing = state.builders.find((b) => b.address.toLowerCase() === addrLower);
      const isHandleChange = !existing || existing.handle.toLowerCase() !== handle;
      let paidMyrc = 0;
      let voucherApplied: string | undefined;
      let nextVouchers = state.handleVouchers;

      if (isHandleChange) {
        const rawVoucher = input.voucherCode?.trim().toUpperCase();
        if (rawVoucher) {
          if (!quote.eligibleForVoucher) {
            return {
              ok: false,
              error: "Voucher codes are only valid for 5+ character handles.",
            };
          }
          const foundVoucher = state.handleVouchers.find(
            (v) => v.code.toUpperCase() === rawVoucher && v.remainingUses > 0
          );
          if (!foundVoucher) {
            return { ok: false, error: "Invalid or exhausted voucher code." };
          }
          voucherApplied = foundVoucher.code;
          paidMyrc = 0;
          nextVouchers = state.handleVouchers.map((v) =>
            v.code.toUpperCase() === rawVoucher
              ? { ...v, remainingUses: v.remainingUses - 1 }
              : v
          );
        } else {
          paidMyrc = quote.priceMyrc;
        }
      }

      const now = new Date().toISOString();
      const resolvedCountry = (
        input.country?.trim().toUpperCase() ||
        existing?.country ||
        inferCountryFromLocation(input.location)
      ).toUpperCase();
      const expiryIso = isHandleChange
        ? new Date(Date.now() + HANDLE_PRICING.periodDays * 86_400_000).toISOString()
        : existing?.handleExpiresAt ||
          new Date(Date.now() + HANDLE_PRICING.periodDays * 86_400_000).toISOString();

      const baseProfile: BuilderProfile = existing
        ? {
            ...existing,
            handle,
            did: `did:teiza:${handle}`,
            handleExpiresAt: expiryIso,
            handlePaidMyrc: isHandleChange ? paidMyrc : existing.handlePaidMyrc,
            displayName: input.displayName.trim() || existing.displayName,
            category: input.category ?? existing.category ?? "Engineer",
            avatarUri: input.avatarUri ?? existing.avatarUri,
            bio: input.bio.trim(),
            location: input.location.trim(),
            country: resolvedCountry,
            skills: input.skills.filter(Boolean),
            github: input.github?.trim() || undefined,
            xHandle: input.xHandle?.trim().replace(/^@/, "") || undefined,
            website: input.website?.trim() || undefined,
            hourlyRateUsd:
              input.hourlyRateUsd && input.hourlyRateUsd > 0
                ? Math.round(input.hourlyRateUsd)
                : undefined,
            updatedAt: now,
          }
        : {
            handle,
            displayName: input.displayName.trim() || `${handle}.teiza`,
            category: input.category ?? "Engineer",
            address: input.address,
            did: `did:teiza:${handle}`,
            handleExpiresAt: expiryIso,
            handlePaidMyrc: paidMyrc,
            avatarUri: input.avatarUri,
            bio: input.bio.trim() || "Building sovereign apps and credentials on TEIZA.",
            location: input.location.trim() || "Global",
            country: resolvedCountry,
            availability: "available",
            hourlyRateUsd:
              input.hourlyRateUsd && input.hourlyRateUsd > 0
                ? Math.round(input.hourlyRateUsd)
                : undefined,
            skills: input.skills.filter(Boolean).length
              ? input.skills.filter(Boolean)
              : ["Solidity", "TypeScript"],
            github: input.github?.trim() || undefined,
            xHandle: input.xHandle?.trim().replace(/^@/, "") || undefined,
            website: input.website?.trim() || undefined,
            tier: 0,
            totalEarnedUsd: 0,
            earningsByAsset: {},
            completedCount: 0,
            contractsDeployed: [],
            credentials: [],
            certificates: [],
            assignedBadges: [],
            experience: [],
            endorsements: [],
            activityWeeks: new Array(112).fill(0).map((_, i) => (i > 106 ? 2 : 0)),
            projects: [],
            earningsHistory: [{ timestamp: Date.now(), value: 0 }],
            updatedAt: now,
          };

      const pinned = await pinJson(
        {
          "@context": ["https://www.w3.org/2018/credentials/v1"],
          type: "SphereXBuilderProfile",
          handle: baseProfile.handle,
          did: baseProfile.did,
          address: baseProfile.address,
          displayName: baseProfile.displayName,
          category: baseProfile.category,
          avatarUri: baseProfile.avatarUri ?? null,
          bio: baseProfile.bio,
          location: baseProfile.location,
          country: baseProfile.country ?? "OTHER",
          availability: baseProfile.availability,
          hourlyRateUsd: baseProfile.hourlyRateUsd ?? null,
          xHandle: baseProfile.xHandle ?? null,
          website: baseProfile.website ?? null,
          handleExpiresAt: baseProfile.handleExpiresAt ?? null,
          handlePaidMyrc: baseProfile.handlePaidMyrc ?? null,
          voucherApplied: voucherApplied ?? null,
          skills: baseProfile.skills,
          certificatesCount: baseProfile.certificates.length,
          projectsCount: baseProfile.projects.length,
          updatedAt: now,
        },
        `${handle}-teiza-profile.json`
      );

      let txHash: string | undefined;
      if (pinned.uri && input.provider) {
        try {
          const chain = await writeRegisterOrUpdateProfile({
            provider: input.provider,
            account: input.address,
            handle,
            metadataUri: pinned.uri,
            isNew: isHandleChange,
            voucherCode: voucherApplied,
            priceMyrc: paidMyrc,
          });
          txHash = chain.txHash;
        } catch {
          // keep IPFS pin cleanly
        }
      }

      const updatedProfile: BuilderProfile = {
        ...baseProfile,
        ipfsCid: pinned.cid ?? baseProfile.ipfsCid,
        lastTxHash: txHash ?? baseProfile.lastTxHash,
      };

      const builders = existing
        ? state.builders.map((b) => (b.address.toLowerCase() === addrLower ? updatedProfile : b))
        : [updatedProfile, ...state.builders];

      persist({ ...state, builders, handleVouchers: nextVouchers });
      return {
        ok: true,
        profile: updatedProfile,
        ipfsCid: updatedProfile.ipfsCid,
        txHash,
        paidMyrc,
        voucherApplied,
      };
    },
    [state, persist]
  );

  const renewHandle = useCallback(
    async (address: string, provider?: unknown | null) => {
      const addrLower = address.toLowerCase();
      const existing = state.builders.find((b) => b.address.toLowerCase() === addrLower);
      if (!existing) {
        return { ok: false, error: "Claim your .teiza handle first." };
      }
      const quote = getHandleQuote(existing.handle);
      const baseMs = existing.handleExpiresAt
        ? Math.max(Date.now(), new Date(existing.handleExpiresAt).getTime())
        : Date.now();
      const newExpiry = new Date(baseMs + HANDLE_PRICING.periodDays * 86_400_000).toISOString();

      let txHash: string | undefined;
      if (provider) {
        try {
          const res = await writeRenewHandle({
            provider,
            account: address,
            handle: existing.handle,
            priceMyrc: quote.priceMyrc,
          });
          txHash = res.txHash;
        } catch {
          // keep local/store renewal cleanly in demo mode
        }
      }

      updateState((prev) => ({
        ...prev,
        builders: prev.builders.map((b) =>
          b.address.toLowerCase() === addrLower
            ? {
                ...b,
                handleExpiresAt: newExpiry,
                lastTxHash: txHash ?? b.lastTxHash,
                updatedAt: new Date().toISOString(),
              }
            : b
        ),
      }));

      return { ok: true, priceMyrc: quote.priceMyrc, newExpiry, txHash };
    },
    [state.builders, updateState]
  );

  const createHandleVoucher = useCallback(
    (input: { code: string; label: string; maxUses: number; createdBy?: string }) => {
      const code = input.code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
      if (code.length < 4) {
        return { ok: false, error: "Voucher code must be at least 4 characters." };
      }
      if (!input.maxUses || input.maxUses < 1) {
        return { ok: false, error: "Max uses must be at least 1." };
      }
      if (state.handleVouchers.some((v) => v.code.toUpperCase() === code)) {
        return { ok: false, error: `Voucher code ${code} already exists.` };
      }
      const voucher: HandleVoucher = {
        code,
        label: input.label.trim() || "Sponsor Event Voucher",
        remainingUses: Math.floor(input.maxUses),
        maxUses: Math.floor(input.maxUses),
        createdBy: input.createdBy?.trim() || "TEIZA Foundation",
        createdAt: new Date().toISOString(),
      };
      updateState((prev) => ({
        ...prev,
        handleVouchers: [voucher, ...prev.handleVouchers],
      }));
      return { ok: true, voucher };
    },
    [state.handleVouchers, updateState]
  );

  const updateAvatar = useCallback(
    async (address: string, avatarUri: string, provider?: unknown | null) => {
      const addrLower = address.toLowerCase();
      const existing = state.builders.find((b) => b.address.toLowerCase() === addrLower);
      if (!existing) {
        return { ok: false, error: "Claim your .teiza handle first before uploading a PFP." };
      }

      const pinned = await pinJson(
        { type: "SphereXAvatarUpdate", did: existing.did, avatarUri, updatedAt: new Date().toISOString() },
        `${existing.handle}-avatar.json`
      );

      let txHash: string | undefined;
      if (provider) {
        try {
          const res = await writeSetAvatar({ provider, account: address, avatarUri });
          txHash = res.txHash;
        } catch {
          // ignore
        }
      }

      const builders = state.builders.map((b) =>
        b.address.toLowerCase() === addrLower
          ? {
              ...b,
              avatarUri,
              ipfsCid: pinned.cid ?? b.ipfsCid,
              lastTxHash: txHash ?? b.lastTxHash,
              updatedAt: new Date().toISOString(),
            }
          : b
      );
      persist({ ...state, builders });
      return { ok: true, ipfsCid: pinned.cid, txHash };
    },
    [state, persist]
  );

  const updateAvailability = useCallback(
    (address: string, availability: AvailabilityStatus, hourlyRateUsd?: number) => {
      const addrLower = address.toLowerCase();
      const existing = state.builders.find((b) => b.address.toLowerCase() === addrLower);
      if (!existing) return { ok: false, error: "Claim your .teiza handle first." };
      const builders = state.builders.map((b) =>
        b.address.toLowerCase() === addrLower
          ? {
              ...b,
              availability,
              hourlyRateUsd: hourlyRateUsd !== undefined ? hourlyRateUsd : b.hourlyRateUsd,
              updatedAt: new Date().toISOString(),
            }
          : b
      );
      persist({ ...state, builders });
      return { ok: true };
    },
    [state, persist]
  );

  const addPortfolioProject = useCallback(
    async (address: string, input: AddProjectInput) => {
      const addrLower = address.toLowerCase();
      const existing = state.builders.find((b) => b.address.toLowerCase() === addrLower);
      if (!existing) {
        return { ok: false, error: "Claim your .teiza handle first to publish portfolio projects." };
      }
      if (!input.title.trim()) {
        return { ok: false, error: "Project title is required." };
      }

      const now = new Date().toISOString();
      const pinned = await pinJson(
        {
          type: "SphereXPortfolioProject",
          ownerDid: existing.did,
          ownerAddress: existing.address,
          title: input.title.trim(),
          tagline: input.tagline.trim(),
          role: input.role.trim() || "Builder",
          summary: input.summary.trim(),
          tags: input.tags,
          repoUrl: input.repoUrl?.trim() || null,
          liveUrl: input.liveUrl?.trim() || null,
          deployedContract: input.deployedContract?.trim() || null,
          coverUri: input.coverUri || null,
          shippedAt: now,
        },
        `${existing.handle}-project.json`
      );

      let txHash: string | undefined;
      if (pinned.uri && input.provider) {
        try {
          const res = await writeAddProject({
            provider: input.provider,
            account: address,
            title: input.title.trim(),
            metadataUri: pinned.uri,
            deployedContract: input.deployedContract?.trim(),
          });
          txHash = res.txHash;
        } catch {
          // ignore
        }
      }

      const project: PortfolioProject = {
        id: `proj-${Date.now().toString(36)}`,
        title: input.title.trim(),
        tagline: input.tagline.trim() || "Built on TEIZA Devnet",
        role: input.role.trim() || "Builder",
        summary: input.summary.trim() || "Shipped project pinned to IPFS.",
        tags: input.tags.filter(Boolean),
        repoUrl: input.repoUrl?.trim() || undefined,
        liveUrl: input.liveUrl?.trim() || undefined,
        deployedContract: input.deployedContract?.trim() || undefined,
        coverUri: input.coverUri || undefined,
        ipfsCid: pinned.cid || "bafkreilocalprojectpending",
        txHash,
        verifiedOnTeiza: Boolean(input.deployedContract?.trim().startsWith("0x")),
        shippedAt: now,
      };

      const builders = state.builders.map((b) =>
        b.address.toLowerCase() === addrLower
          ? {
              ...b,
              projects: [project, ...b.projects],
              lastTxHash: txHash ?? b.lastTxHash,
              updatedAt: now,
            }
          : b
      );
      persist({ ...state, builders });
      return { ok: true, project, ipfsCid: project.ipfsCid, txHash };
    },
    [state, persist]
  );

  const addExperience = useCallback(
    (address: string, item: Omit<ExperienceItem, "id">) => {
      const addrLower = address.toLowerCase();
      const existing = state.builders.find((b) => b.address.toLowerCase() === addrLower);
      if (!existing) return { ok: false, error: "Claim your .teiza handle first." };
      if (!item.role.trim() || !item.org.trim()) {
        return { ok: false, error: "Role and organization are required." };
      }

      const entry: ExperienceItem = {
        ...item,
        id: `exp-${Date.now().toString(36)}`,
      };
      const builders = state.builders.map((b) =>
        b.address.toLowerCase() === addrLower
          ? { ...b, experience: [entry, ...b.experience], updatedAt: new Date().toISOString() }
          : b
      );
      persist({ ...state, builders });
      return { ok: true };
    },
    [state, persist]
  );

  const addEndorsement = useCallback(
    async (toHandle: string, input: AddEndorsementInput) => {
      const target = state.builders.find(
        (b) => b.handle.toLowerCase() === normalizeHandle(toHandle)
      );
      if (!target) return { ok: false, error: "Builder not found." };
      if (input.fromAddress.toLowerCase() === target.address.toLowerCase()) {
        return { ok: false, error: "You cannot endorse your own profile." };
      }
      if (!input.skill.trim() || !input.message.trim()) {
        return { ok: false, error: "Select a skill and write a short endorsement." };
      }

      const fromProfile = state.builders.find(
        (b) => b.address.toLowerCase() === input.fromAddress.toLowerCase()
      );
      const fromHandle = fromProfile?.handle ?? input.fromAddress.slice(0, 8);
      if (
        (target.endorsements ?? []).some(
          (e) => e.fromHandle.toLowerCase() === fromHandle.toLowerCase()
        )
      ) {
        return { ok: false, error: "You have already endorsed this builder." };
      }
      const fromName = fromProfile?.displayName ?? `${input.fromAddress.slice(0, 6)}…${input.fromAddress.slice(-4)}`;
      const now = new Date().toISOString();

      const pinned = await pinJson(
        {
          type: "SphereXEndorsement",
          recipientDid: target.did,
          fromHandle,
          fromAddress: input.fromAddress,
          skill: input.skill.trim(),
          message: input.message.trim(),
          endorsedAt: now,
        },
        `endorse-${target.handle}-${Date.now()}.json`
      );

      const endorsement: Endorsement = {
        id: `end-${Date.now().toString(36)}`,
        fromHandle,
        fromName,
        fromTier: fromProfile?.tier ?? 0,
        fromOrg: fromProfile?.issuerLabel,
        skill: input.skill.trim(),
        message: input.message.trim(),
        ipfsCid: pinned.cid || "bafkreilocalendorsement",
        endorsedAt: now,
      };

      const builders = state.builders.map((b) =>
        b.handle === target.handle
          ? { ...b, endorsements: [endorsement, ...b.endorsements], updatedAt: now }
          : b
      );
      persist({ ...state, builders });
      return { ok: true, endorsement };
    },
    [state, persist]
  );

  const issueCertificate = useCallback(
    async (input: IssueCertificateInput) => {
      const recipient = state.builders.find(
        (b) => b.handle.toLowerCase() === normalizeHandle(input.recipientHandle)
      );
      if (!recipient) return { ok: false, error: "Recipient .teiza builder not found." };
      if (!input.title.trim()) return { ok: false, error: "Certificate title is required." };
      if (input.category === "TVET" && !isMalaysianProfile(recipient)) {
        return {
          ok: false,
          error: "TVET certificates (JPK / MQA / MTUN) can only be issued to Malaysian (MY) profiles.",
        };
      }

      const seq = String(state.nextCertSeq).padStart(3, "0");
      const certCode = `SX-CERT-2026-${seq}`;
      const tokenId = state.nextTokenId;
      const now = new Date().toISOString();
      const proofHash = keccak256(
        toHex(`${certCode}|${recipient.did}|${input.title.trim()}|${input.issuerName}|${now}`)
      );

      const certPayload = {
        "@context": ["https://www.w3.org/2018/credentials/v1"],
        type: ["VerifiableCredential", "SphereXCertificate"],
        certCode,
        tokenId,
        title: input.title.trim(),
        category: input.category,
        issuer: { name: input.issuerName.trim() || "TEIZA Foundation", verified: true },
        credentialSubject: {
          id: recipient.did,
          name: recipient.displayName,
          handle: `${recipient.handle}.teiza`,
          wallet: recipient.address,
        },
        description: input.description.trim(),
        proofHash,
        issuanceDate: now,
      };

      const pinned = await pinJson(certPayload, `${certCode}.json`);
      let txHash: string | undefined;
      if (pinned.uri && input.provider && input.sponsorAddress) {
        try {
          const res = await writeIssueCertificate({
            provider: input.provider,
            account: input.sponsorAddress,
            recipient: recipient.address,
            title: input.title.trim(),
            issuerOrg: input.issuerName.trim() || "TEIZA Foundation",
            metadataUri: pinned.uri,
            proofHash,
          });
          txHash = res.txHash;
        } catch {
          // keep IPFS pin even if wallet cancels tx
        }
      }

      const certificate: Certificate = {
        id: `cert-${tokenId}`,
        certCode,
        tokenId,
        title: input.title.trim(),
        category: input.category,
        recipientHandle: recipient.handle,
        recipientName: recipient.displayName,
        recipientDid: recipient.did,
        recipientAddress: recipient.address,
        issuerName: input.issuerName.trim() || "TEIZA Foundation",
        issuerVerified: true,
        description: input.description.trim() || "Issued via SphereX on TEIZA Devnet (36854461).",
        ipfsCid: pinned.cid || "bafkreicertificatepending",
        proofHash,
        txHash,
        issuedAt: now,
      };

      const cred: SoulboundCredential = {
        id: `cred-${tokenId}`,
        tokenId,
        kind: "certificate",
        title: certificate.title,
        issuer: certificate.issuerName,
        refId: certCode,
        awardAmount: 0,
        assetSymbol: "CERT",
        proofHash,
        issuedAt: now,
        locked: true,
      };

      const learnTrackSlug = input.learnTrackSlug;
      updateState((prev) => {
        const builders = prev.builders.map((b) =>
          b.handle === recipient.handle
            ? {
                ...b,
                tvet:
                  input.category === "TVET" && !b.tvet
                    ? {
                        level: "SKM 3" as TvetLevel,
                        nossCode: "NOSS-VERIFIED",
                        field: input.title.trim(),
                        institution: input.issuerName.trim() || "JPK Accredited Center",
                        authority: "JPK" as TvetAuthority,
                        commitmentHash: proofHash,
                        verified: true,
                        certCode,
                        verifiedAt: now,
                      }
                    : b.tvet,
                certificates: [certificate, ...b.certificates],
                credentials: [cred, ...b.credentials],
                updatedAt: now,
              }
            : b
        );
        const learnProgress = learnTrackSlug
          ? {
              ...prev.learnProgress,
              [learnTrackSlug]: {
                ...(prev.learnProgress[learnTrackSlug] ?? {
                  trackSlug: learnTrackSlug,
                  completedLessonIds: [],
                  quizBestScore: 100,
                  quizPassed: true,
                }),
                certCode,
                completedAt: now,
              },
            }
          : prev.learnProgress;
        return {
          ...prev,
          builders,
          learnProgress,
          nextTokenId: tokenId + 1,
          nextCertSeq: prev.nextCertSeq + 1,
        };
      });

      return { ok: true, certificate, ipfsCid: certificate.ipfsCid, txHash };
    },
    [state.builders, state.nextCertSeq, state.nextTokenId, updateState]
  );

  const attachTvetCredential = useCallback(
    async (input: AttachTvetInput) => {
      const addrLower = input.address.toLowerCase();
      const recipient = state.builders.find((b) => b.address.toLowerCase() === addrLower);
      if (!recipient) {
        return { ok: false, error: "Claim your .teiza handle first before adding a TVET badge." };
      }
      if (!isMalaysianProfile(recipient)) {
        return {
          ok: false,
          error: "Malaysian TVET credentials (SKM / DKM / DLKM) are only available for builders in Malaysia (MY).",
        };
      }
      if (!input.nossCode.trim() || !input.field.trim() || !input.institution.trim()) {
        return { ok: false, error: "Enter NOSS code, skill field, and training institution." };
      }

      const now = new Date().toISOString();
      const serialSalt = input.serialNumber?.trim() || Date.now().toString(36);
      const normalizedNoss = input.nossCode.trim().toUpperCase();
      const commitmentHash = keccak256(
        toHex(
          `${recipient.did}|TVET|${input.level}|${normalizedNoss}|${input.authority}|${serialSalt}`
        )
      );

      // All self-claims start as unverified and enter the Admin Verification Approval Queue
      const tvet: TvetCredential = {
        level: input.level,
        nossCode: normalizedNoss,
        field: input.field.trim(),
        institution: input.institution.trim(),
        authority: input.authority,
        commitmentHash,
        verified: false,
        verifiedAt: now,
      };

      const claim: VerificationClaim = {
        id: `claim-tvet-${Date.now().toString(36)}`,
        kind: "tvet",
        status: "pending",
        builderAddress: recipient.address,
        builderHandle: recipient.handle,
        builderName: recipient.displayName,
        title: `TVET ${input.level} · ${input.field.trim()}`,
        summary: `Self-claimed Malaysian TVET credential under NOSS ${normalizedNoss} via ${input.institution.trim()} (${input.authority}). Raw serial hashed locally, awaiting admin approval.`,
        proofUrl: input.proofUrl?.trim() || undefined,
        commitmentHash,
        tvetPayload: {
          level: input.level,
          nossCode: normalizedNoss,
          field: input.field.trim(),
          institution: input.institution.trim(),
          authority: input.authority,
        },
        submittedAt: now,
      };

      updateState((prev) => ({
        ...prev,
        builders: prev.builders.map((b) =>
          b.address.toLowerCase() === addrLower
            ? {
                ...b,
                tvet,
                updatedAt: now,
              }
            : b
        ),
        verificationClaims: [
          claim,
          ...prev.verificationClaims.filter(
            (c) =>
              !(
                c.status === "pending" &&
                c.kind === "tvet" &&
                c.builderAddress.toLowerCase() === addrLower
              )
          ),
        ],
      }));

      return { ok: true, tvet, claim };
    },
    [state.builders, updateState]
  );

  const submitTierVerificationClaim = useCallback(
    (input: SubmitTierClaimInput) => {
      const addrLower = input.address.toLowerCase();
      const recipient = state.builders.find((b) => b.address.toLowerCase() === addrLower);
      if (!recipient) {
        return { ok: false, error: "Claim your .teiza handle first before requesting tier verification." };
      }
      if (recipient.tier >= input.requestedTier) {
        return { ok: false, error: `Your account is already at Tier ${recipient.tier}.` };
      }
      const duplicate = state.verificationClaims.find(
        (c) =>
          c.status === "pending" &&
          c.kind === "ssdid_tier" &&
          c.builderAddress.toLowerCase() === addrLower &&
          c.tierPayload?.requestedTier === input.requestedTier
      );
      if (duplicate) {
        return { ok: false, error: `Tier ${input.requestedTier} verification is already pending review.` };
      }

      const now = new Date().toISOString();
      const commitmentHash = keccak256(
        toHex(`${recipient.did}|TIER-${input.requestedTier}|${input.issuerLabel}|${now}`)
      );

      const claim: VerificationClaim = {
        id: `claim-tier-${Date.now().toString(36)}`,
        kind: "ssdid_tier",
        status: "pending",
        builderAddress: recipient.address,
        builderHandle: recipient.handle,
        builderName: recipient.displayName,
        title: `SSDID Tier ${input.requestedTier} · ${input.issuerLabel}`,
        summary:
          input.note?.trim() ||
          `Requested selective-disclosure upgrade to Tier ${input.requestedTier} via ${input.issuerLabel}. Zero raw PII stored on-chain.`,
        proofUrl: input.proofUrl?.trim() || undefined,
        commitmentHash,
        tierPayload: {
          requestedTier: input.requestedTier,
          issuerLabel: input.issuerLabel,
        },
        submittedAt: now,
      };

      updateState((prev) => ({
        ...prev,
        verificationClaims: [claim, ...prev.verificationClaims],
      }));

      return { ok: true, claim };
    },
    [state.builders, state.verificationClaims, updateState]
  );

  const submitBadgeClaim = useCallback(
    (input: SubmitBadgeClaimInput) => {
      const addrLower = input.address.toLowerCase();
      const recipient = state.builders.find((b) => b.address.toLowerCase() === addrLower);
      if (!recipient) {
        return { ok: false, error: "Claim your .teiza handle first before claiming a badge." };
      }
      const badge = getBadgeById(input.badgeId);
      if (!badge) {
        return { ok: false, error: "Badge not found in catalog." };
      }
      const alreadyAssigned = (recipient.assignedBadges ?? []).some((b) => b.badgeId === badge.id);
      if (alreadyAssigned) {
        return { ok: false, error: "You already hold this verified badge." };
      }
      const duplicate = state.verificationClaims.find(
        (c) =>
          c.status === "pending" &&
          c.kind === "badge_claim" &&
          c.builderAddress.toLowerCase() === addrLower &&
          c.badgePayload?.badgeId === badge.id
      );
      if (duplicate) {
        return { ok: false, error: "A verification request for this badge is already pending." };
      }

      const now = new Date().toISOString();
      const claim: VerificationClaim = {
        id: `claim-badge-${Date.now().toString(36)}`,
        kind: "badge_claim",
        status: "pending",
        builderAddress: recipient.address,
        builderHandle: recipient.handle,
        builderName: recipient.displayName,
        title: `Claim Badge · ${badge.title}`,
        summary: input.note?.trim() || `Self-claim request for ${badge.title} (${badge.code}).`,
        proofUrl: input.proofUrl?.trim() || undefined,
        badgePayload: {
          badgeId: badge.id,
          badgeCode: badge.code,
          badgeTitle: badge.title,
        },
        submittedAt: now,
      };

      updateState((prev) => ({
        ...prev,
        verificationClaims: [claim, ...prev.verificationClaims],
      }));

      return { ok: true, claim };
    },
    [state.builders, state.verificationClaims, updateState]
  );

  const assignBadgeManually = useCallback(
    async (input: ManualBadgeAssignInput) => {
      const targetHandle = normalizeHandle(input.recipientHandle);
      const recipient = state.builders.find((b) => b.handle.toLowerCase() === targetHandle);
      if (!recipient) {
        return { ok: false, error: "Recipient .teiza profile not found." };
      }
      const badgeDef = getBadgeById(input.badgeId);
      if (!badgeDef) {
        return { ok: false, error: "Select a valid badge from the catalog." };
      }
      if (badgeDef.id === "ach-tvet" && !isMalaysianProfile(recipient)) {
        return {
          ok: false,
          error: "The TVET Malaysia badge can only be assigned to Malaysian (MY) profiles.",
        };
      }
      const assignedBy = input.assignedBy.trim() || "TEIZA Foundation";
      const now = new Date().toISOString();
      const tokenId = state.nextTokenId;
      const proofHash = keccak256(
        toHex(`${recipient.did}|BADGE|${badgeDef.code}|${assignedBy}|${now}`)
      );

      const pinned = await pinJson(
        {
          "@context": ["https://www.w3.org/2018/credentials/v1"],
          type: ["VerifiableCredential", "SphereXBadgeAttestation"],
          badgeId: badgeDef.id,
          code: badgeDef.code,
          title: badgeDef.title,
          tier: badgeDef.tier,
          recipientDid: recipient.did,
          recipientHandle: `${recipient.handle}.teiza`,
          assignedBy,
          citation: input.citation?.trim() || badgeDef.description,
          proofUrl: input.proofUrl?.trim() || null,
          proofHash,
          tokenId,
          assignedAt: now,
        },
        `badge-${recipient.handle}-${badgeDef.code.toLowerCase()}.json`
      );

      const badge: AssignedBadge = {
        id: `ab-${recipient.handle}-${badgeDef.code.toLowerCase()}-${Date.now().toString(36)}`,
        badgeId: badgeDef.id,
        code: badgeDef.code,
        title: badgeDef.title,
        tier: badgeDef.tier,
        assignedBy,
        citation: input.citation?.trim() || undefined,
        proofUrl: input.proofUrl?.trim() || undefined,
        ipfsCid: pinned.cid || "bafkreibadgelocal",
        tokenId,
        assignedAt: now,
      };

      const cred: SoulboundCredential = {
        id: `cred-${tokenId}`,
        tokenId,
        kind: "achievement",
        title: `Badge · ${badgeDef.title}`,
        issuer: assignedBy,
        refId: badgeDef.code,
        awardAmount: 0,
        assetSymbol: "ACHV",
        proofHash,
        issuedAt: now,
        locked: true,
      };

      updateState((prev) => ({
        ...prev,
        builders: prev.builders.map((b) =>
          b.handle.toLowerCase() === targetHandle
            ? {
                ...b,
                assignedBadges: [
                  badge,
                  ...(b.assignedBadges ?? []).filter((ab) => ab.badgeId !== badgeDef.id),
                ],
                credentials: [cred, ...b.credentials],
                updatedAt: now,
              }
            : b
        ),
        nextTokenId: tokenId + 1,
      }));

      return { ok: true, badge, ipfsCid: badge.ipfsCid };
    },
    [state.builders, state.nextTokenId, updateState]
  );

  const revokeAssignedBadge = useCallback(
    (recipientHandle: string, badgeId: string) => {
      const targetHandle = normalizeHandle(recipientHandle);
      const recipient = state.builders.find((b) => b.handle.toLowerCase() === targetHandle);
      if (!recipient) return { ok: false, error: "Builder not found." };

      updateState((prev) => ({
        ...prev,
        builders: prev.builders.map((b) =>
          b.handle.toLowerCase() === targetHandle
            ? {
                ...b,
                assignedBadges: (b.assignedBadges ?? []).filter((ab) => ab.badgeId !== badgeId),
                updatedAt: new Date().toISOString(),
              }
            : b
        ),
      }));
      return { ok: true };
    },
    [state.builders, updateState]
  );

  const reviewVerificationClaim = useCallback(
    async (input: ReviewClaimInput) => {
      const target = state.verificationClaims.find((c) => c.id === input.claimId);
      if (!target) {
        return { ok: false, error: "Verification claim not found." };
      }
      if (target.status !== "pending") {
        return { ok: false, error: "This claim has already been reviewed." };
      }

      const now = new Date().toISOString();
      const reviewedBy = input.reviewerName?.trim() || "TEIZA Admin";
      const updatedClaim: VerificationClaim = {
        ...target,
        status: input.decision,
        reviewedAt: now,
        reviewedBy,
        reviewNote: input.reviewNote?.trim() || undefined,
      };

      if (input.decision === "rejected") {
        updateState((prev) => ({
          ...prev,
          verificationClaims: prev.verificationClaims.map((c) =>
            c.id === target.id ? updatedClaim : c
          ),
        }));
        return { ok: true, claim: updatedClaim };
      }

      // Approved flow by claim kind
      const addrLower = target.builderAddress.toLowerCase();
      const recipient = state.builders.find((b) => b.address.toLowerCase() === addrLower);
      if (!recipient) {
        return { ok: false, error: "Builder profile no longer exists." };
      }

      if (target.kind === "tvet" && target.tvetPayload) {
        if (!isMalaysianProfile(recipient)) {
          return {
            ok: false,
            error: "Cannot approve TVET credential for a non-Malaysian profile.",
          };
        }
        const tp = target.tvetPayload;
        const seq = String(state.nextCertSeq).padStart(3, "0");
        const certCode = `SX-CERT-2026-${seq}`;
        const tokenId = state.nextTokenId;
        const commitmentHash =
          target.commitmentHash ||
          keccak256(toHex(`${recipient.did}|TVET|${tp.level}|${tp.nossCode}|${tp.authority}|${now}`));
        const title = `TVET ${tp.level} · ${tp.field}`;
        const issuerName = `${tp.authority} · ${tp.institution}`;
        const description = `${tp.level} credential in ${tp.field} under NOSS ${tp.nossCode} issued by ${tp.institution} (${tp.authority}). Verified by ${reviewedBy}, with 0 bytes PII on-chain.`;

        const pinned = await pinJson(
          {
            "@context": ["https://www.w3.org/2018/credentials/v1"],
            type: ["VerifiableCredential", "MalaysiaTVETCredential"],
            certCode,
            tokenId,
            title,
            level: tp.level,
            nossCode: tp.nossCode,
            field: tp.field,
            institution: tp.institution,
            authority: tp.authority,
            verified: true,
            verifiedBy: reviewedBy,
            commitmentHash,
            credentialSubject: { id: recipient.did, handle: `${recipient.handle}.teiza` },
            issuanceDate: now,
          },
          `${certCode}-tvet.json`
        );

        let txHash: string | undefined;
        if (pinned.uri && input.provider) {
          try {
            const res = await writeIssueCertificate({
              provider: input.provider,
              account: recipient.address,
              recipient: recipient.address,
              title,
              issuerOrg: issuerName,
              metadataUri: pinned.uri,
              proofHash: commitmentHash as `0x${string}`,
            });
            txHash = res.txHash;
          } catch {
            // keep IPFS pin
          }
        }

        const verifiedTvet: TvetCredential = {
          level: tp.level,
          nossCode: tp.nossCode,
          field: tp.field,
          institution: tp.institution,
          authority: tp.authority,
          commitmentHash,
          verified: true,
          certCode,
          verifiedAt: now,
        };

        const certificate: Certificate = {
          id: `cert-${tokenId}`,
          certCode,
          tokenId,
          title,
          category: "TVET",
          recipientHandle: recipient.handle,
          recipientName: recipient.displayName,
          recipientDid: recipient.did,
          recipientAddress: recipient.address,
          issuerName,
          issuerVerified: true,
          description,
          ipfsCid: pinned.cid || "bafkreitvetverified",
          proofHash: commitmentHash,
          txHash,
          issuedAt: now,
        };

        const cred: SoulboundCredential = {
          id: `cred-${tokenId}`,
          tokenId,
          kind: "certificate",
          title,
          issuer: issuerName,
          refId: certCode,
          awardAmount: 0,
          assetSymbol: "CERT",
          proofHash: commitmentHash,
          issuedAt: now,
          locked: true,
        };

        updateState((prev) => ({
          ...prev,
          builders: prev.builders.map((b) =>
            b.address.toLowerCase() === addrLower
              ? {
                  ...b,
                  tvet: verifiedTvet,
                  tier: b.tier < 1 ? 1 : b.tier,
                  credentialCommitment: b.credentialCommitment || commitmentHash,
                  issuerLabel: b.issuerLabel || issuerName,
                  certificates: [certificate, ...b.certificates],
                  credentials: [cred, ...b.credentials],
                  updatedAt: now,
                }
              : b
          ),
          verificationClaims: prev.verificationClaims.map((c) =>
            c.id === target.id ? updatedClaim : c
          ),
          nextTokenId: tokenId + 1,
          nextCertSeq: prev.nextCertSeq + 1,
        }));
        return { ok: true, claim: updatedClaim };
      }

      if (target.kind === "ssdid_tier" && target.tierPayload) {
        const { requestedTier, issuerLabel } = target.tierPayload;
        const tokenId = state.nextTokenId;
        const commitment =
          target.commitmentHash ||
          keccak256(toHex(`${recipient.did}|TIER-${requestedTier}|${issuerLabel}|${now}`));

        const cred: SoulboundCredential = {
          id: `cred-${tokenId}`,
          tokenId,
          kind: "verification",
          title: `Tier ${requestedTier} · ${issuerLabel}`,
          issuer: issuerLabel,
          refId: `ssdid-v${requestedTier}`,
          awardAmount: 0,
          assetSymbol: "SSDID",
          proofHash: commitment,
          issuedAt: now,
          locked: true,
        };

        updateState((prev) => ({
          ...prev,
          builders: prev.builders.map((b) =>
            b.address.toLowerCase() === addrLower
              ? {
                  ...b,
                  tier: requestedTier > b.tier ? requestedTier : b.tier,
                  credentialCommitment: commitment,
                  issuerLabel,
                  credentials: [cred, ...b.credentials],
                  updatedAt: now,
                }
              : b
          ),
          verificationClaims: prev.verificationClaims.map((c) =>
            c.id === target.id ? updatedClaim : c
          ),
          nextTokenId: tokenId + 1,
        }));
        return { ok: true, claim: updatedClaim };
      }

      if (target.kind === "badge_claim" && target.badgePayload) {
        const assignRes = await assignBadgeManually({
          recipientHandle: recipient.handle,
          badgeId: target.badgePayload.badgeId,
          assignedBy: reviewedBy,
          citation: input.reviewNote?.trim() || target.summary,
          proofUrl: target.proofUrl,
          provider: input.provider,
        });
        if (!assignRes.ok) {
          return { ok: false, error: assignRes.error || "Could not assign badge." };
        }
        updateState((prev) => ({
          ...prev,
          verificationClaims: prev.verificationClaims.map((c) =>
            c.id === target.id ? updatedClaim : c
          ),
        }));
        return { ok: true, claim: updatedClaim };
      }

      return { ok: false, error: "Unsupported claim type." };
    },
    [assignBadgeManually, state.builders, state.nextCertSeq, state.nextTokenId, state.verificationClaims, updateState]
  );

  const submitHireRequest = useCallback(
    async (input: HireRequestInput) => {
      const target = state.builders.find(
        (b) => b.handle.toLowerCase() === normalizeHandle(input.toHandle)
      );
      if (!target) return { ok: false, error: "Builder not found." };
      if (!input.title.trim() || !input.budget || input.budget <= 0) {
        return { ok: false, error: "Provide a brief title and valid escrow budget." };
      }

      const now = new Date().toISOString();
      const pinned = await pinJson(
        {
          type: "SphereXDirectJualahProposal",
          toDid: target.did,
          fromName: input.fromName,
          fromAddress: input.fromAddress,
          title: input.title,
          budget: input.budget,
          assetSymbol: input.assetSymbol,
          isZeroYield: true,
          summary: input.summary,
          createdAt: now,
        },
        `hire-${target.handle}-${Date.now()}.json`
      );

      const request: HireRequest = {
        id: `hire-${Date.now().toString(36)}`,
        toHandle: target.handle,
        toAddress: target.address,
        fromName: input.fromName.trim() || "TEIZA Sponsor",
        fromAddress: input.fromAddress,
        title: input.title.trim(),
        budget: Number(input.budget),
        assetSymbol: input.assetSymbol,
        summary: input.summary.trim(),
        ipfsCid: pinned.cid || "bafkreihirepending",
        createdAt: now,
      };

      persist({ ...state, hireRequests: [request, ...state.hireRequests] });
      return { ok: true, request };
    },
    [state, persist]
  );

  const attestBuilderTier = useCallback(
    (
      address: string,
      tier: ComplianceTier,
      issuerLabel: string,
      salt?: string,
      provider?: unknown | null
    ) => {
      const addrLower = address.toLowerCase();
      const profile = state.builders.find((b) => b.address.toLowerCase() === addrLower);
      if (!profile) {
        return { ok: false, error: "Claim your .teiza handle first before requesting SSDID attestation." };
      }

      const nonce = salt || Date.now().toString(36);
      const commitment = keccak256(
        toHex(`${profile.did}|${issuerLabel}|tier:${tier}|${nonce}`)
      );

      const tokenId = state.nextTokenId;
      const newCred: SoulboundCredential = {
        id: `cred-${tokenId}`,
        tokenId,
        kind: "verification",
        title:
          tier === 2
            ? `Tier 2 · SOVRA Consortium Ready (${issuerLabel})`
            : `Tier 1 · SSDID Verified Talent (${issuerLabel})`,
        issuer: issuerLabel,
        refId: `ssdid-v${tier}`,
        awardAmount: 0,
        assetSymbol: "SSDID",
        proofHash: commitment,
        issuedAt: new Date().toISOString(),
        locked: true,
      };

      const builders = state.builders.map((b) => {
        if (b.address.toLowerCase() !== addrLower) return b;
        return {
          ...b,
          tier: tier > b.tier ? tier : b.tier,
          credentialCommitment: commitment,
          issuerLabel,
          credentials: [newCred, ...b.credentials],
          updatedAt: new Date().toISOString(),
        };
      });

      persist({ ...state, builders, nextTokenId: tokenId + 1 });
      if (provider) {
        writeAttestTier({
          provider,
          account: address,
          builder: address,
          tier,
          commitment,
          issuerLabel,
        }).catch(() => {});
      }
      return { ok: true, commitment };
    },
    [state, persist]
  );

  const createOpportunity = useCallback(
    async (input: CreateOpportunityInput) => {
      if (!input.title.trim()) return { ok: false, error: "Title is required." };
      if (!Number.isFinite(input.totalBudget) || input.totalBudget <= 0) {
        return { ok: false, error: "Budget must be greater than zero." };
      }

      const id = `opp-${Date.now().toString(36)}`;
      const usdEquivalent = Math.round(input.totalBudget * ASSET_USD_RATE[input.assetSymbol]);
      const deadline = new Date(Date.now() + Math.max(1, input.deadlineDays) * 86_400_000).toISOString();

      const pinned = await pinJson(
        {
          type: "SphereXOpportunity",
          title: input.title.trim(),
          sponsorName: input.sponsorName.trim(),
          kind: input.kind,
          assetSymbol: input.assetSymbol,
          totalBudget: input.totalBudget,
          isZeroYield: true,
          shariahCompliant:
            input.shariahCompliant ??
            (input.assetSymbol === "MYRC" || input.category === "Shariah & Legal"),
          summary: input.summary.trim(),
          requirements: input.requirements,
          skills: input.skills ?? [],
          judgingCriteria: input.judgingCriteria ?? [],
          resources: input.resources ?? [],
          tracks: input.tracks ?? [],
          sealedSubmissions: Boolean(input.sealedSubmissions),
          contactUrl: input.contactUrl?.trim() || null,
          deadline,
        },
        `${id}-brief.json`
      );

      let txHash: string | undefined;
      if (input.provider) {
        try {
          const onchain = await writeCreateOpportunity({
            provider: input.provider,
            account: input.sponsorAddress,
            kind: input.kind,
            assetSymbol: input.assetSymbol,
            totalBudget: input.totalBudget,
            minTier: input.minTier,
            deadlineUnix: Math.floor(new Date(deadline).getTime() / 1000),
            title: input.title.trim(),
            metadataUri: pinned.uri || `ipfs://${pinned.cid || ""}`,
          });
          txHash = onchain.txHash;
        } catch {
          // keep IPFS-pinned listing if wallet cancels or contracts not deployed
        }
      }

      const opportunity: Opportunity = {
        id,
        onChainId: state.nextOppId,
        kind: input.kind,
        category: input.category,
        status: "open",
        title: input.title.trim(),
        sponsorName: input.sponsorName.trim() || "TEIZA Sponsor",
        sponsorAddress: input.sponsorAddress,
        sponsorVerified: true,
        assetSymbol: input.assetSymbol,
        totalBudget: input.totalBudget,
        remainingBudget: input.totalBudget,
        usdEquivalent,
        minTier: input.minTier,
        deadline,
        summary: input.summary.trim(),
        requirements: input.requirements.filter(Boolean),
        skills: input.skills?.filter(Boolean),
        judgingCriteria: input.judgingCriteria?.filter((j) => j.name.trim()),
        resources: input.resources?.filter((r) => r.label.trim() && r.url.trim()),
        contactUrl: input.contactUrl?.trim() || undefined,
        sealedSubmissions: Boolean(input.sealedSubmissions),
        prizeTiers: input.prizeTiers.length
          ? input.prizeTiers
          : [{ rank: "1st Place", amount: input.totalBudget }],
        tracks: input.tracks?.filter(Boolean),
        submissions: [],
        ipfsCid: pinned.cid,
        txHash,
        isZeroYield: true,
        shariahCompliant:
          input.shariahCompliant ??
          (input.assetSymbol === "MYRC" || input.category === "Shariah & Legal"),
        createdAt: new Date().toISOString(),
      };

      persist({
        ...state,
        opportunities: [opportunity, ...state.opportunities],
        nextOppId: state.nextOppId + 1,
      });
      return { ok: true, opportunity, ipfsCid: pinned.cid };
    },
    [state, persist]
  );

  const cancelOpportunity = useCallback(
    (oppId: string, sponsorAddress: string, provider?: unknown | null) => {
      const opp = state.opportunities.find((o) => o.id === oppId);
      if (!opp) return { ok: false, error: "Opportunity not found." };
      if (opp.status !== "open") {
        return { ok: false, error: "Only open listings can be cancelled." };
      }
      const refundedAmount = opp.remainingBudget;
      const opportunities = state.opportunities.map((o) =>
        o.id === oppId ? { ...o, status: "cancelled" as const, remainingBudget: 0 } : o
      );
      persist({ ...state, opportunities });
      if (provider && sponsorAddress) {
        writeCancelAndRefund({
          provider,
          account: sponsorAddress,
          onChainId: opp.onChainId,
        }).catch(() => {});
      }
      return { ok: true, refundedAmount };
    },
    [state, persist]
  );

  const submitWork = useCallback(
    async (input: SubmitWorkInput) => {
      const opp = state.opportunities.find((o) => o.id === input.oppId);
      if (!opp) return { ok: false, error: "Opportunity not found." };
      if (opp.status !== "open") return { ok: false, error: "This opportunity is closed." };
      if (Date.now() > new Date(opp.deadline).getTime()) {
        return { ok: false, error: "Submission deadline has passed." };
      }

      const builder = state.builders.find(
        (b) => b.address.toLowerCase() === input.builderAddress.toLowerCase()
      );
      if (!builder) {
        return { ok: false, error: "Claim your .teiza handle in Passport before submitting." };
      }
      if (builder.tier < opp.minTier) {
        return {
          ok: false,
          error: `Requires Tier ${opp.minTier} verification. Complete attestation in Passport first.`,
        };
      }
      const already = opp.submissions.some(
        (s) => s.builderAddress.toLowerCase() === builder.address.toLowerCase()
      );
      if (already) {
        return { ok: false, error: "You have already submitted. Use Edit Submission to update." };
      }
      if (!input.submissionUri.trim()) {
        return { ok: false, error: "Provide a GitHub, demo, or deliverable link." };
      }

      const cleanTeammates = Array.from(
        new Set(
          (input.teammates ?? [])
            .map((h) => normalizeHandle(h.replace(/^@/, "")))
            .filter((h) => h && h !== builder.handle.toLowerCase())
        )
      );

      const proofHash = keccak256(
        toHex(`${opp.id}|${builder.address}|${input.submissionUri.trim()}|${Date.now()}`)
      );

      const pinned = await pinJson(
        {
          type: "SphereXSubmission",
          oppId: opp.id,
          builderDid: builder.did,
          teammates: cleanTeammates,
          submissionUri: input.submissionUri.trim(),
          demoUrl: input.demoUrl?.trim() || null,
          summary: input.summary.trim(),
          proofHash,
          submittedAt: new Date().toISOString(),
        },
        `${opp.id}-${builder.handle}-submission.json`
      );

      let txHash: string | undefined;
      if (input.provider) {
        try {
          const res = await writeSubmitWork({
            provider: input.provider,
            account: builder.address,
            onChainId: opp.onChainId,
            submissionUri: pinned.uri || input.submissionUri.trim(),
            proofHash,
          });
          txHash = res.txHash;
        } catch {
          // ignore
        }
      }

      const newSub = {
        id: `sub-${Date.now().toString(36)}`,
        oppId: opp.id,
        builderHandle: builder.handle,
        builderAddress: builder.address,
        builderTier: builder.tier,
        projectTitle: input.projectTitle?.trim() || undefined,
        track: input.track?.trim() || undefined,
        demoUrl: input.demoUrl?.trim() || undefined,
        teammates: cleanTeammates.length > 0 ? cleanTeammates : undefined,
        summary: input.summary.trim() || "Submitted deliverable on TEIZA Devnet.",
        submissionUri: input.submissionUri.trim(),
        proofHash,
        ipfsCid: pinned.cid,
        txHash,
        submittedAt: new Date().toISOString(),
      };

      const opportunities = state.opportunities.map((o) =>
        o.id === opp.id ? { ...o, submissions: [newSub, ...o.submissions] } : o
      );

      persist({ ...state, opportunities });
      return { ok: true, proofHash, ipfsCid: pinned.cid, txHash };
    },
    [state, persist]
  );

  const updateSubmission = useCallback(
    async (input: SubmitWorkInput) => {
      const opp = state.opportunities.find((o) => o.id === input.oppId);
      if (!opp) return { ok: false, error: "Opportunity not found." };
      if (opp.status !== "open") return { ok: false, error: "This opportunity is closed." };
      if (Date.now() > new Date(opp.deadline).getTime()) {
        return { ok: false, error: "Cannot edit submission after deadline has passed." };
      }

      const existingSub = opp.submissions.find(
        (s) => s.builderAddress.toLowerCase() === input.builderAddress.toLowerCase()
      );
      if (!existingSub) {
        return { ok: false, error: "Submission not found." };
      }
      if (existingSub.awardedAmount) {
        return { ok: false, error: "Awarded submissions can no longer be edited." };
      }
      if (!input.submissionUri.trim()) {
        return { ok: false, error: "Provide a GitHub, demo, or deliverable link." };
      }

      const cleanTeammates = Array.from(
        new Set(
          (input.teammates ?? [])
            .map((h) => normalizeHandle(h.replace(/^@/, "")))
            .filter((h) => h && h !== existingSub.builderHandle.toLowerCase())
        )
      );

      const updatedAt = new Date().toISOString();
      const proofHash = keccak256(
        toHex(`${opp.id}|${existingSub.builderAddress}|${input.submissionUri.trim()}|${updatedAt}`)
      );

      const pinned = await pinJson(
        {
          type: "SphereXSubmissionUpdate",
          oppId: opp.id,
          builderHandle: existingSub.builderHandle,
          teammates: cleanTeammates,
          submissionUri: input.submissionUri.trim(),
          demoUrl: input.demoUrl?.trim() || null,
          summary: input.summary.trim(),
          proofHash,
          updatedAt,
        },
        `${opp.id}-${existingSub.builderHandle}-submission-v2.json`
      );

      const opportunities = state.opportunities.map((o) =>
        o.id === opp.id
          ? {
              ...o,
              submissions: o.submissions.map((s) =>
                s.id === existingSub.id
                  ? {
                      ...s,
                      projectTitle: input.projectTitle?.trim() || undefined,
                      track: input.track?.trim() || undefined,
                      demoUrl: input.demoUrl?.trim() || undefined,
                      teammates: cleanTeammates.length > 0 ? cleanTeammates : undefined,
                      summary: input.summary.trim() || s.summary,
                      submissionUri: input.submissionUri.trim(),
                      proofHash,
                      ipfsCid: pinned.cid ?? s.ipfsCid,
                      updatedAt,
                    }
                  : s
              ),
            }
          : o
      );

      persist({ ...state, opportunities });
      return { ok: true, proofHash, ipfsCid: pinned.cid ?? existingSub.ipfsCid };
    },
    [state, persist]
  );

  const addOpportunityComment = useCallback(
    (oppId: string, input: AddCommentInput) => {
      const opp = state.opportunities.find((o) => o.id === oppId);
      if (!opp) return { ok: false, error: "Opportunity not found." };
      const msg = input.message.trim();
      if (!msg) return { ok: false, error: "Write a message before posting." };

      const profile = input.authorAddress
        ? state.builders.find((b) => b.address.toLowerCase() === input.authorAddress?.toLowerCase())
        : undefined;

      const comment: ListingComment = {
        id: `cmt-${Date.now().toString(36)}`,
        authorHandle: profile?.handle || (input.authorAddress ? input.authorAddress.slice(0, 8) : "guest"),
        authorName: profile?.displayName || input.authorName?.trim() || "Builder",
        isSponsor: Boolean(
          input.authorAddress &&
            input.authorAddress.toLowerCase() === opp.sponsorAddress.toLowerCase()
        ),
        message: msg,
        createdAt: new Date().toISOString(),
      };

      const opportunities = state.opportunities.map((o) =>
        o.id === oppId ? { ...o, comments: [comment, ...(o.comments ?? [])] } : o
      );
      persist({ ...state, opportunities });
      return { ok: true, comment };
    },
    [state, persist]
  );

  const awardWinners = useCallback(
    (
      oppId: string,
      sponsorAddress: string,
      winners: AwardWinnerInput[],
      markComplete: boolean,
      provider?: unknown | null
    ) => {
      const opp = state.opportunities.find((o) => o.id === oppId);
      if (!opp) return { ok: false, error: "Opportunity not found." };
      if (opp.status !== "open") return { ok: false, error: "Opportunity already finalized." };
      if (winners.length === 0) return { ok: false, error: "Select at least one winner." };

      const totalPayout = winners.reduce((acc, w) => acc + Math.max(0, w.amount), 0);
      if (totalPayout > opp.remainingBudget) {
        return { ok: false, error: "Total payout exceeds remaining zero-yield escrow budget." };
      }

      let tokenCursor = state.nextTokenId;
      const now = new Date().toISOString();
      const newReceipts: AuditReceipt[] = [];
      let updatedBuilders = [...state.builders];
      let updatedSubs = [...opp.submissions];

      for (const w of winners) {
        const idx = updatedBuilders.findIndex(
          (b) => b.address.toLowerCase() === w.builderAddress.toLowerCase()
        );
        if (idx === -1) continue;
        const builder = updatedBuilders[idx];
        const sub = updatedSubs.find(
          (s) => s.builderAddress.toLowerCase() === w.builderAddress.toLowerCase()
        );
        const tokenId = tokenCursor++;
        const proofHash =
          sub?.proofHash ||
          keccak256(toHex(`award|${opp.id}|${builder.address}|${w.amount}|${now}`));
        const txHash = keccak256(toHex(`tx|${opp.id}|${tokenId}|${builder.address}|${now}`));

        const cred: SoulboundCredential = {
          id: `cred-${tokenId}`,
          tokenId,
          kind: opp.kind,
          title: w.badgeTitle || `${w.rank} · ${opp.title}`,
          issuer: opp.sponsorName,
          refId: opp.id,
          awardAmount: w.amount,
          assetSymbol: opp.assetSymbol,
          proofHash,
          issuedAt: now,
          locked: true,
        };

        const usdDelta = Math.round(w.amount * ASSET_USD_RATE[opp.assetSymbol]);
        const newTotal = builder.totalEarnedUsd + usdDelta;
        updatedBuilders[idx] = {
          ...builder,
          totalEarnedUsd: newTotal,
          earningsByAsset: {
            ...builder.earningsByAsset,
            [opp.assetSymbol]: (builder.earningsByAsset[opp.assetSymbol] ?? 0) + w.amount,
          },
          earningsHistory: [...builder.earningsHistory, { timestamp: Date.now(), value: newTotal }],
          completedCount: builder.completedCount + 1,
          credentials: [cred, ...builder.credentials],
          updatedAt: now,
        };

        updatedSubs = updatedSubs.map((s) =>
          s.builderAddress.toLowerCase() === w.builderAddress.toLowerCase()
            ? { ...s, awardedAmount: w.amount, awardedRank: w.rank }
            : s
        );

        // Credit any registered co-builder teammates with a Soulbound hackathon/bounty badge
        if (sub?.teammates && sub.teammates.length > 0) {
          for (const tmHandle of sub.teammates) {
            const tmIdx = updatedBuilders.findIndex(
              (b) => b.handle.toLowerCase() === tmHandle.toLowerCase()
            );
            if (tmIdx === -1 || tmIdx === idx) continue;
            const tmTokenId = tokenCursor++;
            const tmCred: SoulboundCredential = {
              id: `cred-${tmTokenId}`,
              tokenId: tmTokenId,
              kind: opp.kind,
              title: `Team · ${w.rank} · ${opp.title}`,
              issuer: opp.sponsorName,
              refId: opp.id,
              awardAmount: 0,
              assetSymbol: opp.assetSymbol,
              proofHash,
              issuedAt: now,
              locked: true,
            };
            updatedBuilders[tmIdx] = {
              ...updatedBuilders[tmIdx],
              completedCount: updatedBuilders[tmIdx].completedCount + 1,
              credentials: [tmCred, ...updatedBuilders[tmIdx].credentials],
              updatedAt: now,
            };
          }
        }

        newReceipts.push({
          id: `rcpt-${tokenId}`,
          oppId: opp.id,
          oppTitle: opp.title,
          sponsorName: opp.sponsorName,
          sponsorAddress: sponsorAddress || opp.sponsorAddress,
          winnerHandle: builder.handle,
          winnerAddress: builder.address,
          assetSymbol: opp.assetSymbol,
          amount: w.amount,
          credentialTokenId: tokenId,
          credentialTitle: cred.title,
          proofHash,
          txHash,
          timestamp: now,
        });
      }

      const updatedOpp: Opportunity = {
        ...opp,
        remainingBudget: markComplete ? 0 : opp.remainingBudget - totalPayout,
        status: markComplete ? "completed" : "open",
        submissions: updatedSubs,
      };

      const opportunities = state.opportunities.map((o) => (o.id === opp.id ? updatedOpp : o));
      persist({
        ...state,
        builders: updatedBuilders,
        opportunities,
        receipts: [...newReceipts, ...state.receipts],
        nextTokenId: tokenCursor,
        nextOppId: state.nextOppId,
      });

      if (provider) {
        writeAwardAndDistribute({
          provider,
          account: sponsorAddress,
          onChainId: opp.onChainId,
          winners: winners.map((w) => w.builderAddress),
          amounts: winners.map((w) => w.amount),
          badgeTitles: winners.map((w) => w.badgeTitle || `${w.rank} · ${opp.title}`),
          markComplete,
        }).catch(() => {});
      }

      return { ok: true, receipts: newReceipts };
    },
    [state, persist]
  );

  const resetDemoState = useCallback(() => {
    persist(INITIAL_STATE);
  }, [persist]);

  const value = useMemo<SphereStoreContextValue>(
    () => ({
      builders: state.builders,
      opportunities: state.opportunities,
      receipts: state.receipts,
      hireRequests: state.hireRequests,
      verificationClaims: state.verificationClaims,
      handleVouchers: state.handleVouchers,
      learnProgress: state.learnProgress,
      hydrated,
      markLessonComplete,
      recordQuizResult,
      getProfileByAddress,
      getProfileByHandle,
      getCertificateById,
      getOpportunityById,
      registerOrUpdateProfile,
      renewHandle,
      createHandleVoucher,
      updateAvatar,
      updateAvailability,
      addPortfolioProject,
      addExperience,
      addEndorsement,
      issueCertificate,
      attachTvetCredential,
      submitTierVerificationClaim,
      submitBadgeClaim,
      reviewVerificationClaim,
      assignBadgeManually,
      revokeAssignedBadge,
      submitHireRequest,
      attestBuilderTier,
      createOpportunity,
      cancelOpportunity,
      submitWork,
      updateSubmission,
      addOpportunityComment,
      awardWinners,
      resetDemoState,
    }),
    [
      state,
      hydrated,
      markLessonComplete,
      recordQuizResult,
      getProfileByAddress,
      getProfileByHandle,
      getCertificateById,
      getOpportunityById,
      registerOrUpdateProfile,
      renewHandle,
      createHandleVoucher,
      updateAvatar,
      updateAvailability,
      addPortfolioProject,
      addExperience,
      addEndorsement,
      issueCertificate,
      attachTvetCredential,
      submitTierVerificationClaim,
      submitBadgeClaim,
      reviewVerificationClaim,
      assignBadgeManually,
      revokeAssignedBadge,
      submitHireRequest,
      attestBuilderTier,
      createOpportunity,
      cancelOpportunity,
      submitWork,
      updateSubmission,
      addOpportunityComment,
      awardWinners,
      resetDemoState,
    ]
  );

  return <SphereStoreContext.Provider value={value}>{children}</SphereStoreContext.Provider>;
}

export function useSphereStore(): SphereStoreContextValue {
  const ctx = useContext(SphereStoreContext);
  if (!ctx) throw new Error("useSphereStore must be used inside SphereStoreProvider");
  return ctx;
}
