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
  writeCreateOpportunity,
  writeIssueCertificate,
  writeRegisterOrUpdateProfile,
  writeSetAvatar,
  writeSubmitWork,
} from "./onchainWrite";
import { SEED_BUILDERS, SEED_OPPORTUNITIES, SEED_RECEIPTS } from "./seedData";
import {
  ASSET_USD_RATE,
  type AssetSymbol,
  type AuditReceipt,
  type AvailabilityStatus,
  type BuilderCategory,
  type BuilderProfile,
  type Certificate,
  type CertificateCategory,
  type ComplianceTier,
  type Endorsement,
  type ExperienceItem,
  type HireRequest,
  type LearnTrackProgress,
  type ListingComment,
  type Opportunity,
  type OpportunityCategory,
  type OpportunityKind,
  type PortfolioProject,
  type PrizeTier,
  type SoulboundCredential,
  type TvetAuthority,
  type TvetCredential,
  type TvetLevel,
} from "./types";

interface PersistedState {
  builders: BuilderProfile[];
  opportunities: Opportunity[];
  receipts: AuditReceipt[];
  hireRequests: HireRequest[];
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
  skills: string[];
  github?: string;
  xHandle?: string;
  website?: string;
  avatarUri?: string;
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
  verifiedByIssuer?: boolean;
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
  ) => Promise<{ ok: boolean; error?: string; profile?: BuilderProfile; ipfsCid?: string; txHash?: string }>;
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
  ) => Promise<{ ok: boolean; error?: string; tvet?: TvetCredential; certificate?: Certificate; certCode?: string }>;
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
  submitWork: (
    input: SubmitWorkInput
  ) => Promise<{ ok: boolean; proofHash?: string; ipfsCid?: string; txHash?: string; error?: string }>;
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

const STORAGE_KEY = "spherex-state-v5";
const HANDLE_RE = /^[a-z0-9](?:[a-z0-9-]{1,30}[a-z0-9])$/;

const INITIAL_STATE: PersistedState = {
  builders: SEED_BUILDERS,
  opportunities: SEED_OPPORTUNITIES,
  receipts: SEED_RECEIPTS,
  hireRequests: [],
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
              category: b.category ?? "Engineer",
              availability: b.availability ?? "available",
              projects: Array.isArray(b.projects) ? b.projects : [],
              certificates: Array.isArray(b.certificates) ? b.certificates : [],
              experience: Array.isArray(b.experience) ? b.experience : [],
              endorsements: Array.isArray(b.endorsements) ? b.endorsements : [],
              activityWeeks: Array.isArray(b.activityWeeks) ? b.activityWeeks : new Array(112).fill(0),
              earningsHistory: Array.isArray(b.earningsHistory) ? b.earningsHistory : [],
            })),
            opportunities: parsed.opportunities,
            receipts: parsed.receipts,
            hireRequests: Array.isArray(parsed.hireRequests) ? parsed.hireRequests : [],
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
              category: b.category ?? "Engineer",
              availability: b.availability ?? "available",
              projects: Array.isArray(b.projects) ? b.projects : [],
              certificates: Array.isArray(b.certificates) ? b.certificates : [],
              experience: Array.isArray(b.experience) ? b.experience : [],
              endorsements: Array.isArray(b.endorsements) ? b.endorsements : [],
              activityWeeks: Array.isArray(b.activityWeeks) ? b.activityWeeks : new Array(112).fill(0),
              earningsHistory: Array.isArray(b.earningsHistory) ? b.earningsHistory : [],
            })),
            opportunities: parsed.opportunities,
            receipts: parsed.receipts,
            hireRequests: Array.isArray(parsed.hireRequests) ? parsed.hireRequests : [],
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
          error: "Handle must be 3–32 chars, lowercase letters, digits, or inner hyphens.",
        };
      }

      const addrLower = input.address.toLowerCase();
      const taken = state.builders.find(
        (b) => b.handle.toLowerCase() === handle && b.address.toLowerCase() !== addrLower
      );
      if (taken) {
        return { ok: false, error: `${handle}.teiza is already registered.` };
      }

      const existing = state.builders.find((b) => b.address.toLowerCase() === addrLower);
      const now = new Date().toISOString();
      const baseProfile: BuilderProfile = existing
        ? {
            ...existing,
            handle,
            did: `did:teiza:${handle}`,
            displayName: input.displayName.trim() || existing.displayName,
            category: input.category ?? existing.category ?? "Engineer",
            avatarUri: input.avatarUri ?? existing.avatarUri,
            bio: input.bio.trim(),
            location: input.location.trim(),
            skills: input.skills.filter(Boolean),
            github: input.github?.trim() || undefined,
            xHandle: input.xHandle?.trim().replace(/^@/, "") || undefined,
            website: input.website?.trim() || undefined,
            updatedAt: now,
          }
        : {
            handle,
            displayName: input.displayName.trim() || `${handle}.teiza`,
            category: input.category ?? "Engineer",
            address: input.address,
            did: `did:teiza:${handle}`,
            avatarUri: input.avatarUri,
            bio: input.bio.trim() || "Building sovereign apps and credentials on TEIZA.",
            location: input.location.trim() || "Global",
            availability: "available",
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
          availability: baseProfile.availability,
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
            isNew: !existing,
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

      persist({ ...state, builders });
      return { ok: true, profile: updatedProfile, ipfsCid: updatedProfile.ipfsCid, txHash };
    },
    [state, persist]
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
      if (!input.skill.trim() || !input.message.trim()) {
        return { ok: false, error: "Select a skill and write a short endorsement." };
      }

      const fromProfile = state.builders.find(
        (b) => b.address.toLowerCase() === input.fromAddress.toLowerCase()
      );
      const fromHandle = fromProfile?.handle ?? input.fromAddress.slice(0, 8);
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
      if (!input.nossCode.trim() || !input.field.trim() || !input.institution.trim()) {
        return { ok: false, error: "Enter NOSS code, skill field, and training institution." };
      }

      const now = new Date().toISOString();
      const seq = String(state.nextCertSeq).padStart(3, "0");
      const certCode = `SX-CERT-2026-${seq}`;
      const tokenId = state.nextTokenId;
      const serialSalt = input.serialNumber?.trim() || Date.now().toString(36);
      const commitmentHash = keccak256(
        toHex(
          `${recipient.did}|TVET|${input.level}|${input.nossCode.trim()}|${input.authority}|${serialSalt}`
        )
      );

      const title = `TVET ${input.level} · ${input.field.trim()}`;
      const issuerName = `${input.authority} · ${input.institution.trim()}`;
      const description = `${input.level} credential in ${input.field.trim()} under NOSS ${input.nossCode.trim()} issued by ${input.institution.trim()} (${input.authority}). Raw serial hashed locally — 0 bytes PII on-chain.`;

      const pinned = await pinJson(
        {
          "@context": ["https://www.w3.org/2018/credentials/v1"],
          type: ["VerifiableCredential", "MalaysiaTVETCredential"],
          certCode,
          tokenId,
          title,
          level: input.level,
          nossCode: input.nossCode.trim(),
          field: input.field.trim(),
          institution: input.institution.trim(),
          authority: input.authority,
          verified: Boolean(input.verifiedByIssuer),
          commitmentHash,
          credentialSubject: {
            id: recipient.did,
            handle: `${recipient.handle}.teiza`,
          },
          issuanceDate: now,
        },
        `${certCode}-tvet.json`
      );

      let txHash: string | undefined;
      if (pinned.uri && input.provider && input.verifiedByIssuer) {
        try {
          const res = await writeIssueCertificate({
            provider: input.provider,
            account: input.address,
            recipient: recipient.address,
            title,
            issuerOrg: issuerName,
            metadataUri: pinned.uri,
            proofHash: commitmentHash,
          });
          txHash = res.txHash;
        } catch {
          // keep IPFS pin even if wallet cancels tx
        }
      }

      const tvet: TvetCredential = {
        level: input.level,
        nossCode: input.nossCode.trim().toUpperCase(),
        field: input.field.trim(),
        institution: input.institution.trim(),
        authority: input.authority,
        commitmentHash,
        verified: Boolean(input.verifiedByIssuer),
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
        issuerVerified: Boolean(input.verifiedByIssuer),
        description,
        ipfsCid: pinned.cid || "bafkreitvetpending",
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
                tvet,
                tier: input.verifiedByIssuer && b.tier < 1 ? 1 : b.tier,
                credentialCommitment:
                  input.verifiedByIssuer && !b.credentialCommitment
                    ? commitmentHash
                    : b.credentialCommitment,
                issuerLabel:
                  input.verifiedByIssuer && !b.issuerLabel ? issuerName : b.issuerLabel,
                certificates: [certificate, ...b.certificates],
                credentials: [cred, ...b.credentials],
                updatedAt: now,
              }
            : b
        ),
        nextTokenId: tokenId + 1,
        nextCertSeq: prev.nextCertSeq + 1,
      }));

      return { ok: true, tvet, certificate, certCode };
    },
    [state.builders, state.nextCertSeq, state.nextTokenId, updateState]
  );

  const submitHireRequest = useCallback(
    async (input: HireRequestInput) => {
      const target = state.builders.find(
        (b) => b.handle.toLowerCase() === normalizeHandle(input.toHandle)
      );
      if (!target) return { ok: false, error: "Builder not found." };
      if (!input.title.trim() || !input.budget || input.budget <= 0) {
        return { ok: false, error: "Provide a brief title and valid Ju'alah budget." };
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
          summary: input.summary.trim(),
          requirements: input.requirements,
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
        prizeTiers: input.prizeTiers.length
          ? input.prizeTiers
          : [{ rank: "1st Place", amount: input.totalBudget }],
        tracks: input.tracks?.filter(Boolean),
        submissions: [],
        ipfsCid: pinned.cid,
        txHash,
        isZeroYield: true,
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

  const submitWork = useCallback(
    async (input: SubmitWorkInput) => {
      const opp = state.opportunities.find((o) => o.id === input.oppId);
      if (!opp) return { ok: false, error: "Opportunity not found." };
      if (opp.status !== "open") return { ok: false, error: "This opportunity is closed." };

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
        return { ok: false, error: "You have already submitted to this opportunity." };
      }
      if (!input.submissionUri.trim()) {
        return { ok: false, error: "Provide a GitHub, demo, or deliverable link." };
      }

      const proofHash = keccak256(
        toHex(`${opp.id}|${builder.address}|${input.submissionUri.trim()}|${Date.now()}`)
      );

      const pinned = await pinJson(
        {
          type: "SphereXSubmission",
          oppId: opp.id,
          builderDid: builder.did,
          submissionUri: input.submissionUri.trim(),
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
      learnProgress: state.learnProgress,
      hydrated,
      markLessonComplete,
      recordQuizResult,
      getProfileByAddress,
      getProfileByHandle,
      getCertificateById,
      getOpportunityById,
      registerOrUpdateProfile,
      updateAvatar,
      updateAvailability,
      addPortfolioProject,
      addExperience,
      addEndorsement,
      issueCertificate,
      attachTvetCredential,
      submitHireRequest,
      attestBuilderTier,
      createOpportunity,
      submitWork,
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
      updateAvatar,
      updateAvailability,
      addPortfolioProject,
      addExperience,
      addEndorsement,
      issueCertificate,
      attachTvetCredential,
      submitHireRequest,
      attestBuilderTier,
      createOpportunity,
      submitWork,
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
