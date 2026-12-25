"use client";

import Link from "next/link";
import { GraduationCap } from "lucide-react";
import { TVET_LEVEL_META, type TvetCredential } from "@/lib/types";

interface TvetBadgeProps {
  tvet?: TvetCredential;
  compact?: boolean;
  linkToVerify?: boolean;
}

export function TvetBadge({ tvet, compact = false, linkToVerify = false }: TvetBadgeProps) {
  if (!tvet) return null;

  const meta = TVET_LEVEL_META[tvet.level];
  const tooltip = `${meta.label} · ${tvet.field} · ${tvet.institution} (${tvet.authority} · NOSS ${tvet.nossCode})${tvet.verified ? " · Verified" : " · Pending verification"}`;

  const inner = (
    <span
      title={tooltip}
      className={`inline-flex items-center gap-1.5 rounded-full font-mono font-medium transition ${
        compact
          ? "bg-inset px-2 py-0.5 text-[9px] text-fg"
          : "bg-inset px-2.5 py-0.5 text-[10px] text-fg hover:bg-elevated"
      }`}
    >
      <GraduationCap className={compact ? "h-2.5 w-2.5 text-fgSecondary" : "h-3 w-3 text-fgSecondary"} />
      <span>TVET · {meta.short}</span>
      <span
        className={`h-1.5 w-1.5 rounded-full ${tvet.verified ? "bg-success" : "bg-fgMuted"}`}
      />
    </span>
  );

  if (linkToVerify && tvet.certCode) {
    return (
      <Link href={`/verify/${tvet.certCode}`} className="inline-flex">
        {inner}
      </Link>
    );
  }

  return inner;
}
