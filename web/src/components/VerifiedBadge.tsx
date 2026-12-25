"use client";

import { useId } from "react";
import type { ComplianceTier } from "@/lib/types";
import { BadgeTooltip } from "./BadgeTooltip";

interface VerifiedBadgeProps {
  tier: ComplianceTier;
  issuerLabel?: string;
  size?: "sm" | "md" | "lg";
  showTooltip?: boolean;
  className?: string;
}

const SIZE_PX: Record<NonNullable<VerifiedBadgeProps["size"]>, number> = {
  sm: 16,
  md: 20,
  lg: 26,
};

// Classic 12-petal Twitter / X / Meta scalloped rosette seal path
const SEAL_PATH =
  "M12 1.2l2.15 1.85 2.82-.32 1.12 2.61 2.61 1.12-.32 2.82L22.8 12l-1.85 2.15.32 2.82-2.61 1.12-1.12 2.61-2.82-.32L12 22.8l-2.15-1.85-2.82.32-1.12-2.61-2.61-1.12.32-2.82L1.2 12l1.85-2.15-.32-2.82 2.61-1.12 1.12-2.61 2.82.32L12 1.2z";

export function VerifiedBadge({
  tier,
  issuerLabel,
  size = "md",
  showTooltip = true,
  className = "",
}: VerifiedBadgeProps) {
  const reactId = useId();
  const uid = reactId.replace(/[^a-zA-Z0-9_-]/g, "");

  if (tier === 0) return null;

  const px = SIZE_PX[size];
  const isGold = tier >= 2;

  const svg = (
    <svg
      width={px}
      height={px}
      viewBox="0 0 24 24"
      fill="none"
      aria-label={isGold ? "Tier 2 SOVRA Verified" : "Tier 1 SSDID Verified"}
      className={`shrink-0 drop-shadow-[0_2px_6px_rgba(0,0,0,0.35)] transition-transform duration-150 hover:scale-110 ${className}`}
    >
      <defs>
        <linearGradient
          id={`vbg-${uid}`}
          x1="2"
          y1="2"
          x2="22"
          y2="22"
          gradientUnits="userSpaceOnUse"
        >
          {isGold ? (
            <>
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="48%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#b45309" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="50%" stopColor="#1d9bf0" />
              <stop offset="100%" stopColor="#2563eb" />
            </>
          )}
        </linearGradient>
        <linearGradient
          id={`vshine-${uid}`}
          x1="4"
          y1="2"
          x2="16"
          y2="14"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.48" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Outer scalloped seal */}
      <path d={SEAL_PATH} fill={`url(#vbg-${uid})`} />

      {/* Subtle top specular gloss */}
      <path
        d={SEAL_PATH}
        fill={`url(#vshine-${uid})`}
        transform="translate(12 12) scale(0.86) translate(-12 -12)"
      />

      {/* Crisp checkmark */}
      <path
        d="M8.1 12.25l2.55 2.55 5.3-5.4"
        stroke={isGold ? "#18181b" : "#ffffff"}
        strokeWidth="2.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );

  if (!showTooltip) return svg;

  return (
    <BadgeTooltip
      tier={isGold ? "gold" : "silver"}
      unlocked
      title={isGold ? "Tier 2 · SOVRA Consortium Verified" : "Tier 1 · SSDID Verified"}
      description={
        isGold
          ? "Highest sovereign clearance for permissioned L3 RFPs, Shariah treasury grants, and consortium escrows."
          : "Verified builder identity via trusted regional issuer (0 bytes PII on-chain). Eligible for institutional bounties."
      }
      statusLabel={isGold ? "SOVRA Verified" : "ID Verified"}
      statusTone="success"
      metaLines={[
        issuerLabel
          ? `Issuer: ${issuerLabel}`
          : isGold
            ? "Issuer: TEIZA Consortium"
            : "SSDID Selective Disclosure",
        "Zero raw PII on-chain",
      ]}
    >
      <span className="inline-flex cursor-help items-center align-middle" tabIndex={0}>
        {svg}
      </span>
    </BadgeTooltip>
  );
}
