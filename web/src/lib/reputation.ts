import { TVET_LEVEL_META, type Achievement, type BuilderProfile } from "./types";

export interface ReputationBreakdown {
  earnings: number;
  credentials: number;
  projects: number;
  certificates: number;
  endorsements: number;
  tier: number;
}

export interface ReputationSummary {
  score: number; // 0..1000
  rank: "Initiate" | "Craftsman" | "Architect" | "Sovereign";
  nextRankAt: number;
  breakdown: ReputationBreakdown;
}

export function computeReputation(profile: BuilderProfile): ReputationSummary {
  const earnings = Math.min(260, Math.round((profile.totalEarnedUsd / 40_000) * 260));
  const credentials = Math.min(180, profile.credentials.length * 45);
  const projects = Math.min(160, profile.projects.length * 55 + profile.contractsDeployed.length * 25);
  const tvetBonus = profile.tvet ? TVET_LEVEL_META[profile.tvet.level].repBonus : 0;
  const certificates = Math.min(220, (profile.certificates?.length ?? 0) * 75 + tvetBonus);
  const endorsements = Math.min(100, (profile.endorsements?.length ?? 0) * 35);
  const tier = profile.tier === 2 ? 120 : profile.tier === 1 ? 65 : 20;

  const score = Math.min(1000, earnings + credentials + projects + certificates + endorsements + tier);

  let rank: ReputationSummary["rank"] = "Initiate";
  let nextRankAt = 300;
  if (score >= 760) {
    rank = "Sovereign";
    nextRankAt = 1000;
  } else if (score >= 520) {
    rank = "Architect";
    nextRankAt = 760;
  } else if (score >= 300) {
    rank = "Craftsman";
    nextRankAt = 520;
  }

  return {
    score,
    rank,
    nextRankAt,
    breakdown: { earnings, credentials, projects, certificates, endorsements, tier },
  };
}

export function computeAchievements(profile: BuilderProfile): Achievement[] {
  const hasHandle = Boolean(profile.handle);
  const contractsCount = profile.contractsDeployed.length;
  const completedCount = profile.completedCount;
  const hackathonWins =
    profile.credentials.filter((c) => c.kind === "hackathon").length +
    (profile.certificates ?? []).filter((c) => c.category === "Hackathon").length;
  const certCount = profile.certificates?.length ?? 0;
  const endorseCount = profile.endorsements?.length ?? 0;
  const earned = profile.totalEarnedUsd;
  const scholarCerts = (profile.certificates ?? []).filter(
    (c) => c.category === "Bootcamp" || c.category === "Certification"
  ).length;

  return [
    {
      id: "ach-pioneer",
      code: "GENESIS",
      title: "Genesis .teiza Pioneer",
      description: "Claimed a unique .teiza handle mapped to a W3C did:teiza identifier.",
      tier: "bronze",
      unlocked: hasHandle,
      progress: hasHandle ? 1 : 0,
      target: 1,
      unlockedAt: hasHandle ? profile.updatedAt : undefined,
    },
    {
      id: "ach-shipper",
      code: "DEPLOYER",
      title: "First Contract Shipped",
      description: "Deployed and indexed a verified smart contract on TEIZA Devnet (36854461).",
      tier: "bronze",
      unlocked: contractsCount >= 1,
      progress: Math.min(1, contractsCount),
      target: 1,
    },
    {
      id: "ach-jualah",
      code: "JUALAH",
      title: "Ju'alah Earner",
      description: "Completed a bounty, hackathon, or grant with zero-yield escrow payout.",
      tier: "silver",
      unlocked: completedCount >= 1,
      progress: Math.min(1, completedCount),
      target: 1,
    },
    {
      id: "ach-champion",
      code: "CHAMPION",
      title: "Corridor Champion",
      description: "Earned a hackathon podium credential or verified hackathon certificate.",
      tier: "gold",
      unlocked: hackathonWins >= 1,
      progress: Math.min(1, hackathonWins),
      target: 1,
    },
    {
      id: "ach-certified",
      code: "CERTIFIED",
      title: "Certified Builder",
      description: "Received an issuer-signed verifiable certificate pinned to IPFS.",
      tier: "silver",
      unlocked: certCount >= 1,
      progress: Math.min(1, certCount),
      target: 1,
    },
    {
      id: "ach-scholar",
      code: "SCHOLAR",
      title: "SphereX Scholar",
      description: "Completed a SphereX Learn track or bootcamp and minted a Soulbound certificate.",
      tier: "silver",
      unlocked: scholarCerts >= 1,
      progress: Math.min(1, scholarCerts),
      target: 1,
    },
    {
      id: "ach-tvet",
      code: "TVET",
      title: "TVET Certified",
      description:
        "Verified Malaysian TVET skills credential (SKM / DKM / DLKM under JPK, MQA, or MTUN).",
      tier:
        profile.tvet &&
        (profile.tvet.level === "DKM (L4)" || profile.tvet.level === "DLKM (L5)")
          ? "gold"
          : "silver",
      unlocked: Boolean(profile.tvet),
      progress: profile.tvet ? 1 : 0,
      target: 1,
      unlockedAt: profile.tvet?.verifiedAt,
    },
    {
      id: "ach-sovra",
      code: "SOVRA",
      title: "SOVRA Cleared",
      description: "Achieved Tier 2 selective-disclosure clearance for permissioned L3 RFPs.",
      tier: "sovereign",
      unlocked: profile.tier >= 2,
      progress: profile.tier,
      target: 2,
    },
    {
      id: "ach-trusted",
      code: "VOUCHED",
      title: "Trusted by Peers",
      description: "Received at least 2 signed skill endorsements from builders or sponsors.",
      tier: "silver",
      unlocked: endorseCount >= 2,
      progress: Math.min(2, endorseCount),
      target: 2,
    },
    {
      id: "ach-10k",
      code: "10K-CLUB",
      title: "10K Verified Club",
      description: "Earned $10,000+ equivalent across MYRC, TEIZA, and USDC escrows.",
      tier: "gold",
      unlocked: earned >= 10_000,
      progress: Math.min(10_000, earned),
      target: 10_000,
    },
  ];
}
