export type ComplianceTier = 0 | 1 | 2;
export type OpportunityKind = "bounty" | "hackathon" | "grant";
export type OpportunityStatus = "open" | "completed" | "cancelled";
export type BuilderCategory =
  | "Engineer"
  | "Designer"
  | "Security"
  | "Marketing & KOL"
  | "Content & Research"
  | "Community & Growth"
  | "Shariah & Legal"
  | "BD & Ops";

export const BUILDER_CATEGORIES: BuilderCategory[] = [
  "Engineer",
  "Designer",
  "Security",
  "Marketing & KOL",
  "Content & Research",
  "Community & Growth",
  "Shariah & Legal",
  "BD & Ops",
];

export type OpportunityCategory =
  | "Dev"
  | "Design"
  | "Security"
  | "Marketing & KOL"
  | "Research"
  | "Community"
  | "Growth"
  | "Shariah & Legal";

export const OPPORTUNITY_CATEGORIES: OpportunityCategory[] = [
  "Dev",
  "Design",
  "Security",
  "Marketing & KOL",
  "Research",
  "Community",
  "Growth",
  "Shariah & Legal",
];
export type AssetSymbol = "MYRC" | "TEIZA" | "USDC";
export type CredentialKind =
  | "bounty"
  | "hackathon"
  | "grant"
  | "verification"
  | "certificate"
  | "achievement";
export type AvailabilityStatus = "available" | "sovra-rfp" | "booked";
export type CertificateCategory =
  | "Hackathon"
  | "Bootcamp"
  | "Certification"
  | "Security Audit"
  | "e-Residency"
  | "TVET";

export type TvetLevel = "SKM 1" | "SKM 2" | "SKM 3" | "DKM (L4)" | "DLKM (L5)";
export type TvetAuthority = "JPK" | "MQA" | "MTUN";

export const SUPPORTED_COUNTRIES: ReadonlyArray<{ code: string; name: string }> = [
  { code: "MY", name: "Malaysia" },
  { code: "TJ", name: "Tajikistan" },
  { code: "SG", name: "Singapore" },
  { code: "ID", name: "Indonesia" },
  { code: "AE", name: "United Arab Emirates" },
  { code: "BN", name: "Brunei" },
  { code: "KZ", name: "Kazakhstan" },
  { code: "UZ", name: "Uzbekistan" },
  { code: "QA", name: "Qatar" },
  { code: "SA", name: "Saudi Arabia" },
  { code: "BH", name: "Bahrain" },
  { code: "TR", name: "Turkey" },
  { code: "GB", name: "United Kingdom" },
  { code: "DE", name: "Germany" },
  { code: "JP", name: "Japan" },
  { code: "KR", name: "South Korea" },
  { code: "OTHER", name: "Other / Global" },
];

export function inferCountryFromLocation(location?: string): string {
  if (!location) return "OTHER";
  const raw = location.trim();
  const upper = raw.toUpperCase();
  if (/(,\s*|\b)MY$/.test(upper) || /MALAYSIA|KUALA LUMPUR|PENANG|CYBERJAYA|PUTRAJAYA|SELANGOR|JOHOR|IPOH|MELAKA|SABAH|SARAWAK/.test(upper)) return "MY";
  if (/(,\s*|\b)TJ$/.test(upper) || /TAJIKISTAN|DUSHANBE/.test(upper)) return "TJ";
  if (/(,\s*|\b)SG$/.test(upper) || /SINGAPORE/.test(upper)) return "SG";
  if (/(,\s*|\b)ID$/.test(upper) || /INDONESIA|JAKARTA|BANDUNG|BALI/.test(upper)) return "ID";
  if (/(,\s*|\b)AE$/.test(upper) || /UAE|DUBAI|ABU DHABI|EMIRATES/.test(upper)) return "AE";
  if (/(,\s*|\b)BN$/.test(upper) || /BRUNEI|BANDAR SERI BEGAWAN/.test(upper)) return "BN";
  if (/(,\s*|\b)KZ$/.test(upper) || /KAZAKHSTAN|ALMATY|ASTANA/.test(upper)) return "KZ";
  if (/(,\s*|\b)UZ$/.test(upper) || /UZBEKISTAN|TASHKENT/.test(upper)) return "UZ";
  if (/(,\s*|\b)QA$/.test(upper) || /QATAR|DOHA/.test(upper)) return "QA";
  if (/(,\s*|\b)SA$/.test(upper) || /SAUDI|RIYADH|JEDDAH/.test(upper)) return "SA";
  if (/(,\s*|\b)BH$/.test(upper) || /BAHRAIN|MANAMA/.test(upper)) return "BH";
  if (/(,\s*|\b)TR$/.test(upper) || /TURKEY|TÜRKIYE|ISTANBUL|ANKARA/.test(upper)) return "TR";
  if (/(,\s*|\b)(GB|UK)$/.test(upper) || /UNITED KINGDOM|LONDON/.test(upper)) return "GB";
  if (/(,\s*|\b)DE$/.test(upper) || /GERMANY|BERLIN|MUNICH/.test(upper)) return "DE";
  if (/(,\s*|\b)JP$/.test(upper) || /JAPAN|TOKYO|OSAKA/.test(upper)) return "JP";
  if (/(,\s*|\b)KR$/.test(upper) || /KOREA|SEOUL/.test(upper)) return "KR";
  return "OTHER";
}

export function isMalaysianProfile(
  profile?: { country?: string; location?: string } | null
): boolean {
  if (!profile) return false;
  if (profile.country && profile.country.trim()) {
    return profile.country.trim().toUpperCase() === "MY";
  }
  return inferCountryFromLocation(profile.location) === "MY";
}

export const TVET_LEVELS: TvetLevel[] = [
  "SKM 1",
  "SKM 2",
  "SKM 3",
  "DKM (L4)",
  "DLKM (L5)",
];

export const TVET_LEVEL_META: Record<
  TvetLevel,
  { short: string; label: string; mqf: string; repBonus: number }
> = {
  "SKM 1": {
    short: "SKM 1",
    label: "Sijil Kemahiran Malaysia (Level 1)",
    mqf: "MQF Level 1",
    repBonus: 50,
  },
  "SKM 2": {
    short: "SKM 2",
    label: "Sijil Kemahiran Malaysia (Level 2)",
    mqf: "MQF Level 2",
    repBonus: 50,
  },
  "SKM 3": {
    short: "SKM 3",
    label: "Sijil Kemahiran Malaysia (Level 3)",
    mqf: "MQF Level 3",
    repBonus: 50,
  },
  "DKM (L4)": {
    short: "DKM L4",
    label: "Diploma Kemahiran Malaysia (Level 4)",
    mqf: "MQF Level 4",
    repBonus: 75,
  },
  "DLKM (L5)": {
    short: "DLKM L5",
    label: "Diploma Lanjutan Kemahiran Malaysia (Level 5)",
    mqf: "MQF Level 5",
    repBonus: 100,
  },
};

export interface TvetCredential {
  level: TvetLevel;
  nossCode: string;
  field: string;
  institution: string;
  authority: TvetAuthority;
  commitmentHash: string;
  verified: boolean;
  certCode?: string;
  verifiedAt: string;
}

export interface SoulboundCredential {
  id: string;
  tokenId: number;
  kind: CredentialKind;
  title: string;
  issuer: string;
  refId: string;
  awardAmount: number;
  assetSymbol: AssetSymbol | "SSDID" | "CERT" | "ACHV";
  proofHash: string;
  issuedAt: string;
  locked: true; // ERC-5192 permanent soulbound lock
}

export interface Certificate {
  id: string;
  certCode: string; // e.g. "SX-CERT-2026-001"
  tokenId: number;
  title: string;
  category: CertificateCategory;
  recipientHandle: string;
  recipientName: string;
  recipientDid: string;
  recipientAddress: string;
  issuerName: string;
  issuerVerified: boolean;
  description: string;
  ipfsCid: string;
  proofHash: string;
  txHash?: string;
  issuedAt: string;
}

export interface LearnTrackProgress {
  trackSlug: string;
  completedLessonIds: string[];
  quizBestScore: number; // 0..100
  quizPassed: boolean;
  proofNote?: string;
  certCode?: string;
  completedAt?: string;
}

export type BadgeTier = "bronze" | "silver" | "gold" | "sovereign";

export interface Achievement {
  id: string;
  code: string;
  title: string;
  description: string;
  criteria?: string;
  tier: BadgeTier;
  category?: "milestone" | "special";
  source?: "auto" | "admin" | "verified_claim";
  assignedBy?: string;
  citation?: string;
  claimable?: boolean;
  pendingClaim?: boolean;
  unlocked: boolean;
  progress: number;
  target: number;
  unlockedAt?: string;
  tokenId?: number;
}

export interface AssignedBadge {
  id: string;
  badgeId: string;
  code: string;
  title: string;
  tier: BadgeTier;
  assignedBy: string;
  citation?: string;
  proofUrl?: string;
  ipfsCid?: string;
  tokenId?: number;
  assignedAt: string;
}

export type VerificationClaimKind = "tvet" | "ssdid_tier" | "badge_claim";
export type VerificationClaimStatus = "pending" | "approved" | "rejected";

export interface VerificationClaim {
  id: string;
  kind: VerificationClaimKind;
  status: VerificationClaimStatus;
  builderAddress: string;
  builderHandle: string;
  builderName: string;
  title: string;
  summary: string;
  proofUrl?: string;
  commitmentHash?: string;
  tvetPayload?: {
    level: TvetLevel;
    nossCode: string;
    field: string;
    institution: string;
    authority: TvetAuthority;
  };
  tierPayload?: {
    requestedTier: ComplianceTier;
    issuerLabel: string;
  };
  badgePayload?: {
    badgeId: string;
    badgeCode: string;
    badgeTitle: string;
  };
  submittedAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
  reviewNote?: string;
}

export interface ExperienceItem {
  id: string;
  kind: "work" | "education" | "hackathon" | "consortium";
  role: string;
  org: string;
  period: string;
  location: string;
  summary: string;
  proofUrl?: string;
  certId?: string;
}

export interface Endorsement {
  id: string;
  fromHandle: string;
  fromName: string;
  fromTier: ComplianceTier;
  fromOrg?: string;
  skill: string;
  message: string;
  ipfsCid: string;
  endorsedAt: string;
}

export interface HireRequest {
  id: string;
  toHandle: string;
  toAddress: string;
  fromName: string;
  fromAddress: string;
  title: string;
  budget: number;
  assetSymbol: AssetSymbol;
  summary: string;
  ipfsCid: string;
  createdAt: string;
}

export interface ContractProof {
  address: string;
  label: string;
  network: "TEIZA Devnet (36854461)";
  verified: boolean;
}

export interface PortfolioProject {
  id: string;
  title: string;
  tagline: string;
  role: string;
  summary: string;
  tags: string[];
  repoUrl?: string;
  liveUrl?: string;
  deployedContract?: string;
  coverUri?: string;
  ipfsCid: string;
  txHash?: string;
  verifiedOnTeiza: boolean;
  shippedAt: string;
}

export interface EarningsPoint {
  timestamp: number;
  value: number;
  label?: string;
}

export interface HandleVoucher {
  code: string;
  label: string;
  remainingUses: number;
  maxUses: number;
  createdBy: string;
  createdAt: string;
}

export interface BuilderProfile {
  handle: string;
  displayName: string;
  category: BuilderCategory;
  address: string;
  did: string;
  avatarUri?: string;
  ipfsCid?: string;
  lastTxHash?: string;
  handleExpiresAt?: string;
  handlePaidMyrc?: number;
  bio: string;
  location: string;
  country?: string;
  availability: AvailabilityStatus;
  hourlyRateUsd?: number;
  skills: string[];
  github?: string;
  xHandle?: string;
  website?: string;
  tier: ComplianceTier;
  tvet?: TvetCredential;
  credentialCommitment?: string;
  issuerLabel?: string;
  totalEarnedUsd: number;
  earningsByAsset: Partial<Record<AssetSymbol, number>>;
  completedCount: number;
  contractsDeployed: ContractProof[];
  credentials: SoulboundCredential[];
  certificates: Certificate[];
  assignedBadges?: AssignedBadge[];
  experience: ExperienceItem[];
  endorsements: Endorsement[];
  activityWeeks: number[]; // 112-day intensity 0..4
  projects: PortfolioProject[];
  earningsHistory: EarningsPoint[];
  updatedAt: string;
}

export interface Submission {
  id: string;
  oppId: string;
  builderHandle: string;
  builderAddress: string;
  builderTier: ComplianceTier;
  projectTitle?: string;
  track?: string;
  demoUrl?: string;
  teammates?: string[];
  summary: string;
  submissionUri: string;
  proofHash: string;
  ipfsCid?: string;
  txHash?: string;
  submittedAt: string;
  updatedAt?: string;
  awardedAmount?: number;
  awardedRank?: string;
}

export interface JudgingCriterion {
  name: string;
  weightPct: number;
  desc: string;
}

export interface ListingResource {
  label: string;
  url: string;
}

export interface ListingComment {
  id: string;
  authorHandle: string;
  authorName: string;
  isSponsor?: boolean;
  message: string;
  createdAt: string;
}

export interface TimelineStep {
  label: string;
  date: string;
  done?: boolean;
}

export interface PrizeTier {
  rank: string;
  amount: number;
}

export interface Opportunity {
  id: string;
  onChainId: number;
  kind: OpportunityKind;
  category: OpportunityCategory;
  status: OpportunityStatus;
  title: string;
  sponsorName: string;
  sponsorAddress: string;
  sponsorVerified: boolean;
  sponsorBio?: string;
  assetSymbol: AssetSymbol;
  totalBudget: number;
  remainingBudget: number;
  usdEquivalent: number;
  minTier: ComplianceTier;
  deadline: string;
  summary: string;
  requirements: string[];
  skills?: string[];
  judgingCriteria?: JudgingCriterion[];
  resources?: ListingResource[];
  timeline?: TimelineStep[];
  comments?: ListingComment[];
  prizeTiers: PrizeTier[];
  tracks?: string[];
  sealedSubmissions?: boolean;
  contactUrl?: string;
  submissions: Submission[];
  ipfsCid?: string;
  txHash?: string;
  isZeroYield: true;
  shariahCompliant?: boolean;
  createdAt: string;
}

export interface AuditReceipt {
  id: string;
  oppId: string;
  oppTitle: string;
  sponsorName: string;
  sponsorAddress: string;
  winnerHandle: string;
  winnerAddress: string;
  assetSymbol: AssetSymbol;
  amount: number;
  credentialTokenId: number;
  credentialTitle: string;
  proofHash: string;
  txHash: string;
  timestamp: string;
}

export const TIER_META: Record<
  ComplianceTier,
  { label: string; short: string; desc: string }
> = {
  0: {
    label: "Tier 0 · Open Builder",
    short: "Tier 0",
    desc: "Wallet & social proofs only. Eligible for public TEIZA NEXA bounties and hackathons.",
  },
  1: {
    label: "Tier 1 · Verified Talent (SSDID)",
    short: "Tier 1 SSDID",
    desc: "Privacy-preserving commitment attested by an IT Park, university, or ecosystem issuer. Zero PII on-chain.",
  },
  2: {
    label: "Tier 2 · SOVRA Ready",
    short: "Tier 2 SOVRA",
    desc: "Consortium-cleared pass eligible to bid on permissioned TEIZA SOVRA RFPs, security audits, and gov tenders.",
  },
};

export const AVAILABILITY_META: Record<
  AvailabilityStatus,
  { label: string; short: string; dotClass: string }
> = {
  available: {
    label: "Available for Bounties & Gigs",
    short: "Available",
    dotClass: "bg-success",
  },
  "sovra-rfp": {
    label: "Open to SOVRA Consortium RFPs",
    short: "SOVRA RFPs",
    dotClass: "bg-fg",
  },
  booked: {
    label: "Currently Booked",
    short: "Booked",
    dotClass: "bg-fgMuted",
  },
};

export const ASSET_USD_RATE: Record<AssetSymbol, number> = {
  MYRC: 0.22,
  USDC: 1,
  TEIZA: 0.5,
};

export function fmtNumber(n: number, decimals = 0): string {
  return n.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function fmtUsd(n: number): string {
  return `$${n.toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })}`;
}

export function fmtCompactUsd(n: number): string {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `$${(n / 1_000).toFixed(1)}K`;
  return `$${Math.round(n)}`;
}

export function shortAddr(addr: string): string {
  if (!addr || addr.length < 10) return addr;
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
}

export function shortCid(cid?: string): string {
  if (!cid) return "-";
  if (cid.length <= 16) return cid;
  return `${cid.slice(0, 10)}…${cid.slice(-6)}`;
}

export function daysUntil(isoDate: string): number {
  const diff = new Date(isoDate).getTime() - Date.now();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}
