import type { BadgeTier } from "./types";

export interface BadgeCatalogItem {
  id: string;
  code: string;
  title: string;
  description: string;
  criteria: string;
  tier: BadgeTier;
  category: "milestone" | "special";
  claimable: boolean;
}

export const BADGE_CATALOG: BadgeCatalogItem[] = [
  // ── 10 Milestone Achievements ──────────────────────────────────────────────
  {
    id: "ach-pioneer",
    code: "GENESIS",
    title: "Genesis .teiza Pioneer",
    description: "Claimed a unique .teiza handle mapped to a W3C did:teiza identifier.",
    criteria: "Register a .teiza handle in Passport.",
    tier: "bronze",
    category: "milestone",
    claimable: false,
  },
  {
    id: "ach-shipper",
    code: "DEPLOYER",
    title: "First Contract Shipped",
    description: "Deployed and indexed a verified smart contract on TEIZA Devnet (36854461).",
    criteria: "Verify at least 1 deployed smart contract on TEIZA Devnet.",
    tier: "bronze",
    category: "milestone",
    claimable: false,
  },
  {
    id: "ach-jualah",
    code: "JUALAH",
    title: "Ju'alah Earner",
    description: "Completed a bounty, hackathon, or grant with zero-yield escrow payout.",
    criteria: "Complete 1 escrowed listing payout on SphereX.",
    tier: "silver",
    category: "milestone",
    claimable: false,
  },
  {
    id: "ach-champion",
    code: "CHAMPION",
    title: "Corridor Champion",
    description: "Earned a hackathon podium credential or verified hackathon certificate.",
    criteria: "Win a hackathon podium slot or hold a Hackathon certificate.",
    tier: "gold",
    category: "milestone",
    claimable: false,
  },
  {
    id: "ach-certified",
    code: "CERTIFIED",
    title: "Certified Builder",
    description: "Received an issuer-signed verifiable certificate pinned to IPFS.",
    criteria: "Hold at least 1 verified ERC-5192 certificate.",
    tier: "silver",
    category: "milestone",
    claimable: false,
  },
  {
    id: "ach-scholar",
    code: "SCHOLAR",
    title: "SphereX Scholar",
    description: "Completed a SphereX Learn track or bootcamp and minted a Soulbound certificate.",
    criteria: "Pass a SphereX Learn track quiz and mint its certificate.",
    tier: "silver",
    category: "milestone",
    claimable: false,
  },
  {
    id: "ach-tvet",
    code: "TVET",
    title: "TVET Certified",
    description:
      "Verified Malaysian TVET skills credential (SKM / DKM / DLKM under JPK, MQA, or MTUN).",
    criteria: "Submit a TVET credential in Passport and pass admin verification.",
    tier: "gold",
    category: "milestone",
    claimable: false,
  },
  {
    id: "ach-sovra",
    code: "SOVRA",
    title: "SOVRA Cleared",
    description: "Achieved Tier 2 selective-disclosure clearance for permissioned L3 RFPs.",
    criteria: "Pass Tier 2 SSDID consortium verification (0 bytes PII on-chain).",
    tier: "sovereign",
    category: "milestone",
    claimable: false,
  },
  {
    id: "ach-trusted",
    code: "VOUCHED",
    title: "Trusted by Peers",
    description: "Received at least 2 signed skill endorsements from builders or sponsors.",
    criteria: "Collect 2+ IPFS-pinned endorsements on your profile.",
    tier: "silver",
    category: "milestone",
    claimable: false,
  },
  {
    id: "ach-10k",
    code: "10K-CLUB",
    title: "10K Verified Club",
    description: "Earned $10,000+ equivalent across MYRC, TEIZA, and USDC escrows.",
    criteria: "Reach $10,000 cumulative verified payouts.",
    tier: "gold",
    category: "milestone",
    claimable: false,
  },

  // ── 6 Special Ecosystem / Admin-Issued Badges ──────────────────────────────
  {
    id: "badge-core",
    code: "CORE",
    title: "TEIZA Core Contributor",
    description: "Shipped core infrastructure, specs, or tooling adopted across TEIZA Devnet.",
    criteria: "Assigned by TEIZA Foundation or verified via PR / release proof.",
    tier: "sovereign",
    category: "special",
    claimable: true,
  },
  {
    id: "badge-mydac",
    code: "MYDAC",
    title: "MyDAC Corridor Partner",
    description: "Verified Malaysia Digital Asset Centre partner or institutional contributor.",
    criteria: "Approved by MyDAC / TEIZA Consortium admins.",
    tier: "sovereign",
    category: "special",
    claimable: true,
  },
  {
    id: "badge-ambassador",
    code: "AMBASSADOR",
    title: "Corridor Ambassador",
    description: "Official regional builder lead hosting TEIZA workshops or campus chapters.",
    criteria: "Submit workshop / chapter link for admin verification.",
    tier: "gold",
    category: "special",
    claimable: true,
  },
  {
    id: "badge-judge",
    code: "JUDGE",
    title: "Hackathon Judge",
    description: "Verified technical or Shariah reviewer on an official SphereX hackathon.",
    criteria: "Assigned by event organizers or verified via rubric record.",
    tier: "gold",
    category: "special",
    claimable: true,
  },
  {
    id: "badge-mentor",
    code: "MENTOR",
    title: "Builder Mentor",
    description: "Guided builders through SphereX Learn tracks or corridor buildathons.",
    criteria: "Submit mentorship / cohort review proof for admin approval.",
    tier: "silver",
    category: "special",
    claimable: true,
  },
  {
    id: "badge-kol",
    code: "KOL",
    title: "Verified Marketing & KOL",
    description: "Recognized brand marketer, growth strategist, content creator, or KOL covering TEIZA & sovereign finance.",
    criteria: "Submit portfolio of campaigns, threads, videos, or deep dives for review.",
    tier: "silver",
    category: "special",
    claimable: true,
  },
];

export function getBadgeById(id: string): BadgeCatalogItem | undefined {
  return BADGE_CATALOG.find((b) => b.id === id);
}

export function getBadgeByCode(code: string): BadgeCatalogItem | undefined {
  const upper = code.toUpperCase();
  return BADGE_CATALOG.find((b) => b.code.toUpperCase() === upper);
}

export const BADGE_TIER_LABEL: Record<BadgeTier, string> = {
  bronze: "Bronze",
  silver: "Silver",
  gold: "Gold",
  sovereign: "Sovereign",
};
