import { BADGE_CATALOG } from "./badges";
import {
  TVET_LEVEL_META,
  isMalaysianProfile,
  type Achievement,
  type BuilderProfile,
  type VerificationClaim,
} from "./types";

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
  const badgeBonus = Math.min(100, (profile.assignedBadges?.length ?? 0) * 30);
  const credentials = Math.min(180, profile.credentials.length * 45 + badgeBonus);
  const projects = Math.min(160, profile.projects.length * 55 + profile.contractsDeployed.length * 25);
  // Only verified Malaysian TVET credentials earn reputation points (pending claims do not)
  const tvetBonus =
    isMalaysianProfile(profile) && profile.tvet && profile.tvet.verified
      ? TVET_LEVEL_META[profile.tvet.level].repBonus
      : 0;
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

export function computeAchievements(
  profile: BuilderProfile,
  pendingClaims: VerificationClaim[] = []
): Achievement[] {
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
  const tvetVerified = Boolean(profile.tvet?.verified);

  const addrLower = profile.address.toLowerCase();
  const builderPending = pendingClaims.filter(
    (c) => c.status === "pending" && c.builderAddress.toLowerCase() === addrLower
  );
  const assignedMap = new Map(
    (profile.assignedBadges ?? []).map((b) => [b.badgeId, b])
  );

  const hasPendingBadgeClaim = (badgeId: string) =>
    builderPending.some(
      (c) => c.kind === "badge_claim" && c.badgePayload?.badgeId === badgeId
    );
  const hasPendingTvet =
    (Boolean(profile.tvet) && !profile.tvet?.verified) ||
    builderPending.some((c) => c.kind === "tvet");
  const hasPendingSovra = builderPending.some(
    (c) => c.kind === "ssdid_tier" && (c.tierPayload?.requestedTier ?? 0) >= 2
  );

  const eligibleForTvet = isMalaysianProfile(profile);

  return BADGE_CATALOG.filter((item) => {
    if (item.id === "ach-tvet") {
      return eligibleForTvet || tvetVerified;
    }
    return true;
  }).map((item) => {
    const assigned = assignedMap.get(item.id);
    let unlocked = false;
    let progress = 0;
    let target = 1;
    let tier = item.tier;
    let unlockedAt: string | undefined;
    let source: Achievement["source"] = "auto";
    let pendingClaim = false;

    switch (item.id) {
      case "ach-pioneer":
        unlocked = hasHandle;
        progress = hasHandle ? 1 : 0;
        unlockedAt = hasHandle ? profile.updatedAt : undefined;
        break;
      case "ach-shipper":
        unlocked = contractsCount >= 1;
        progress = Math.min(1, contractsCount);
        break;
      case "ach-jualah":
        unlocked = completedCount >= 1;
        progress = Math.min(1, completedCount);
        break;
      case "ach-champion":
        unlocked = hackathonWins >= 1;
        progress = Math.min(1, hackathonWins);
        break;
      case "ach-certified":
        unlocked = certCount >= 1;
        progress = Math.min(1, certCount);
        break;
      case "ach-scholar":
        unlocked = scholarCerts >= 1;
        progress = Math.min(1, scholarCerts);
        break;
      case "ach-tvet":
        tier =
          profile.tvet &&
          (profile.tvet.level === "DKM (L4)" || profile.tvet.level === "DLKM (L5)")
            ? "gold"
            : "silver";
        unlocked = tvetVerified;
        progress = tvetVerified ? 1 : 0;
        source = "verified_claim";
        unlockedAt = tvetVerified ? profile.tvet?.verifiedAt : undefined;
        pendingClaim = !tvetVerified && hasPendingTvet;
        break;
      case "ach-sovra":
        target = 2;
        unlocked = profile.tier >= 2;
        progress = profile.tier;
        source = "verified_claim";
        pendingClaim = profile.tier < 2 && hasPendingSovra;
        break;
      case "ach-trusted":
        target = 2;
        unlocked = endorseCount >= 2;
        progress = Math.min(2, endorseCount);
        break;
      case "ach-10k":
        target = 10_000;
        unlocked = earned >= 10_000;
        progress = Math.min(10_000, earned);
        break;
      default:
        // Special ecosystem badges are granted by admin assignment or verified claim
        source = "admin";
        pendingClaim = !assigned && hasPendingBadgeClaim(item.id);
        break;
    }

    if (assigned) {
      unlocked = true;
      progress = target;
      source = "admin";
      unlockedAt = assigned.assignedAt;
      pendingClaim = false;
    }

    return {
      id: item.id,
      code: item.code,
      title: item.title,
      description: item.description,
      criteria: item.criteria,
      tier,
      category: item.category,
      source,
      assignedBy: assigned?.assignedBy,
      citation: assigned?.citation,
      claimable: item.claimable,
      pendingClaim,
      unlocked,
      progress,
      target,
      unlockedAt,
      tokenId: assigned?.tokenId,
    };
  });
}
