"use client";

import { useMemo } from "react";
import { clientResolveIpfsUrl } from "@/lib/onchainWrite";
import type { ComplianceTier } from "@/lib/types";

interface BuilderAvatarProps {
  seed: string;
  avatarUri?: string | null;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  tier?: ComplianceTier;
  className?: string;
}

const SIZE_MAP: Record<NonNullable<BuilderAvatarProps["size"]>, string> = {
  xs: "h-5 w-5 rounded-md",
  sm: "h-6 w-6 rounded-lg",
  md: "h-9 w-9 rounded-xl",
  lg: "h-12 w-12 rounded-2xl",
  xl: "h-20 w-20 rounded-2xl sm:h-24 sm:w-24 sm:rounded-3xl",
};

const PALETTES = [
  ["#18181b", "#3f3f46", "#4ade80"],
  ["#111827", "#334155", "#e4e4e7"],
  ["#0f1f1c", "#1f3d35", "#4ade80"],
  ["#1a1a1f", "#52525b", "#d4d4d8"],
  ["#161922", "#3b4252", "#a3be8c"],
  ["#1f1b18", "#443a33", "#e5c07b"],
];

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function BuilderAvatar({
  seed,
  avatarUri,
  size = "md",
  tier,
  className = "",
}: BuilderAvatarProps) {
  const src = clientResolveIpfsUrl(avatarUri);
  const hash = useMemo(() => hashSeed(seed || "spherex"), [seed]);
  const [bg, mid, accent] = PALETTES[hash % PALETTES.length];
  const pattern = useMemo(() => {
    const cells: Array<{ x: number; y: number; fill: string }> = [];
    for (let y = 0; y < 5; y++) {
      for (let x = 0; x < 3; x++) {
        const bit = (hash >> ((y * 3 + x) % 24)) & 3;
        if (bit === 0) continue;
        const fill = bit === 3 ? accent : mid;
        cells.push({ x, y, fill });
        if (x < 2) cells.push({ x: 4 - x, y, fill });
      }
    }
    return cells;
  }, [hash, accent, mid]);

  return (
    <div className={`relative inline-flex shrink-0 ${className}`}>
      <div
        className={`flex items-center justify-center overflow-hidden bg-inset ${SIZE_MAP[size]}`}
        style={{ backgroundColor: bg }}
      >
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={src}
            alt={seed || "Builder avatar"}
            className="h-full w-full object-cover"
          />
        ) : (
          <svg viewBox="0 0 5 5" className="h-full w-full p-[16%]" aria-hidden="true">
            {pattern.map((c, idx) => (
              <rect
                key={idx}
                x={c.x}
                y={c.y}
                width={0.92}
                height={0.92}
                rx={0.18}
                fill={c.fill}
              />
            ))}
          </svg>
        )}
      </div>

      {tier !== undefined && tier > 0 && (size === "lg" || size === "xl") && (
        <span
          title={`Tier ${tier} Verified`}
          className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-canvas ring-2 ring-canvas"
        >
          <span
            className={`h-2.5 w-2.5 rounded-full ${
              tier === 2 ? "bg-success" : "bg-fg"
            }`}
          />
        </span>
      )}
    </div>
  );
}
