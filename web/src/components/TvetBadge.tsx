"use client";

import Link from "next/link";
import { TVET_LEVEL_META, type TvetCredential } from "@/lib/types";
import { BadgeArtwork } from "./BadgeArtwork";
import { BadgeTooltip } from "./BadgeTooltip";

interface TvetBadgeProps {
  tvet?: TvetCredential;
  compact?: boolean;
  linkToVerify?: boolean;
}

export function TvetBadge({ tvet, compact = false, linkToVerify = false }: TvetBadgeProps) {
  if (!tvet) return null;

  const meta = TVET_LEVEL_META[tvet.level];
  const tier = tvet.level === "DKM (L4)" || tvet.level === "DLKM (L5)" ? "gold" : "silver";

  const pill = (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-mono font-medium transition ${
        compact
          ? "bg-inset px-2 py-0.5 text-[9px] text-fg"
          : "bg-inset px-2.5 py-0.5 text-[10px] text-fg hover:bg-elevated"
      }`}
    >
      <BadgeArtwork
        code="TVET"
        tier={tier}
        unlocked={tvet.verified}
        pending={!tvet.verified}
        size="xs"
      />
      <span>TVET · {meta.short}</span>
      <span
        className={`h-1.5 w-1.5 rounded-full ${tvet.verified ? "bg-success" : "bg-fgMuted"}`}
      />
    </span>
  );

  const wrapped = (
    <BadgeTooltip
      badgeCode="TVET"
      tier={tier}
      unlocked={tvet.verified}
      pending={!tvet.verified}
      title={`${meta.label}`}
      description={`${tvet.field} at ${tvet.institution}. ${
        tvet.verified
          ? "Verified Malaysian TVET credential with zero PII on-chain."
          : "Self-claimed credential awaiting JPK / MyDAC admin approval."
      }`}
      statusLabel={tvet.verified ? "Verified · 0B PII" : "Pending Review"}
      statusTone={tvet.verified ? "success" : "pending"}
      metaLines={[
        `${tvet.authority} · ${meta.mqf} · NOSS ${tvet.nossCode}`,
        tvet.certCode ? `Cert: ${tvet.certCode}` : `Commitment: ${tvet.commitmentHash.slice(0, 14)}…`,
      ]}
    >
      {linkToVerify && tvet.certCode && tvet.verified ? (
        <Link href={`/verify/${tvet.certCode}`} className="inline-flex">
          {pill}
        </Link>
      ) : (
        <span className="inline-flex cursor-help" tabIndex={0}>
          {pill}
        </span>
      )}
    </BadgeTooltip>
  );

  return wrapped;
}
