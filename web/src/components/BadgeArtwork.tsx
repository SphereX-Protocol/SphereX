"use client";

import { useId } from "react";
import type { BadgeTier } from "@/lib/types";

interface BadgeArtworkProps {
  code: string;
  tier?: BadgeTier;
  unlocked?: boolean;
  pending?: boolean;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}

const SIZE_PX: Record<NonNullable<BadgeArtworkProps["size"]>, number> = {
  xs: 20,
  sm: 34,
  md: 50,
  lg: 72,
};

interface EnamelPalette {
  bg1: string;
  bg2: string;
  glow: string;
}

const ENAMEL_BY_CODE: Record<string, EnamelPalette> = {
  GENESIS: { bg1: "#06b6d4", bg2: "#1e1b4b", glow: "#67e8f9" },
  DEPLOYER: { bg1: "#3b82f6", bg2: "#312e81", glow: "#93c5fd" },
  JUALAH: { bg1: "#10b981", bg2: "#064e3b", glow: "#6ee7b7" },
  CHAMPION: { bg1: "#f59e0b", bg2: "#7f1d1d", glow: "#fde047" },
  CERTIFIED: { bg1: "#2563eb", bg2: "#1e1b4b", glow: "#93c5fd" },
  SCHOLAR: { bg1: "#a855f7", bg2: "#581c87", glow: "#f0abfc" },
  TVET: { bg1: "#1d4ed8", bg2: "#0c4a6e", glow: "#facc15" },
  SOVRA: { bg1: "#059669", bg2: "#064e3b", glow: "#fde047" },
  VOUCHED: { bg1: "#f43f5e", bg2: "#831843", glow: "#fda4af" },
  "10K-CLUB": { bg1: "#10b981", bg2: "#14532d", glow: "#fde047" },
  CORE: { bg1: "#0ea5e9", bg2: "#1e1b4b", glow: "#38bdf8" },
  MYDAC: { bg1: "#14b8a6", bg2: "#1e3a8a", glow: "#5eead4" },
  AMBASSADOR: { bg1: "#06b6d4", bg2: "#0c4a6e", glow: "#fb923c" },
  JUDGE: { bg1: "#dc2626", bg2: "#450a0a", glow: "#fde047" },
  MENTOR: { bg1: "#f97316", bg2: "#7c2d12", glow: "#fde047" },
  KOL: { bg1: "#ec4899", bg2: "#4c1d95", glow: "#67e8f9" },
};

const RIM_BY_TIER: Record<BadgeTier, [string, string, string]> = {
  bronze: ["#fcd34d", "#b45309", "#78350f"],
  silver: ["#f8fafc", "#cbd5e1", "#475569"],
  gold: ["#fef08a", "#eab308", "#a16207"],
  sovereign: ["#ffffff", "#fde047", "#10b981"],
};

function renderSigil(code: string) {
  switch (code.toUpperCase()) {
    case "GENESIS":
      return (
        <g>
          {/* Glowing orbital ring */}
          <ellipse
            cx="32"
            cy="32"
            rx="16"
            ry="6.5"
            transform="rotate(-24 32 32)"
            stroke="#bae6fd"
            strokeWidth="1.6"
            strokeOpacity="0.85"
            fill="none"
          />
          {/* 4-point faceted compass star */}
          <polygon points="32,14 36.2,27.8 32,32" fill="#ffffff" />
          <polygon points="32,14 27.8,27.8 32,32" fill="#67e8f9" />
          <polygon points="50,32 36.2,27.8 32,32" fill="#e0f2fe" />
          <polygon points="50,32 36.2,36.2 32,32" fill="#38bdf8" />
          <polygon points="32,50 36.2,36.2 32,32" fill="#0284c7" />
          <polygon points="32,50 27.8,36.2 32,32" fill="#7dd3fc" />
          <polygon points="14,32 27.8,36.2 32,32" fill="#0ea5e9" />
          <polygon points="14,32 27.8,27.8 32,32" fill="#f0f9ff" />
          {/* Radiant core */}
          <circle cx="32" cy="32" r="4.2" fill="#fef08a" />
          <circle cx="31" cy="31" r="1.5" fill="#ffffff" />
          {/* Tiny sparkles */}
          <circle cx="43.5" cy="20.5" r="1.6" fill="#fef08a" />
          <circle cx="20.5" cy="43.5" r="1.2" fill="#bae6fd" />
        </g>
      );

    case "DEPLOYER":
      return (
        <g>
          {/* 3D isometric shaded smart contract cube */}
          <polygon points="32,16 46,24 32,32 18,24" fill="#7dd3fc" />
          <polygon points="18,24 32,32 32,48 18,40" fill="#2563eb" />
          <polygon points="46,24 32,32 32,48 46,40" fill="#4f46e5" />
          {/* Crisp edges */}
          <path
            d="M32 16l14 8v16l-14 8-14-8V24l14-8zm0 16l14-8M32 32L18 24m14 8v16"
            stroke="#e0f2fe"
            strokeWidth="1.2"
            strokeOpacity="0.85"
            strokeLinejoin="round"
            fill="none"
          />
          {/* Floating deployment diamond */}
          <polygon points="32,20 35.5,24 32,28 28.5,24" fill="#ffffff" />
          {/* Terminal glow nodes */}
          <circle cx="32" cy="16" r="2.2" fill="#fef08a" />
          <circle cx="46" cy="24" r="1.8" fill="#67e8f9" />
          <circle cx="18" cy="24" r="1.8" fill="#67e8f9" />
          <circle cx="32" cy="48" r="2" fill="#a78bfa" />
        </g>
      );

    case "JUALAH":
      return (
        <g>
          {/* Emerald & gold vault diamond */}
          <polygon points="32,14 45,31 32,31" fill="#6ee7b7" />
          <polygon points="32,14 19,31 32,31" fill="#a7f3d0" />
          <polygon points="32,50 45,33 32,33" fill="#047857" />
          <polygon points="32,50 19,33 32,33" fill="#10b981" />
          {/* Golden equilibrium bar */}
          <rect x="17" y="30" width="30" height="4" rx="2" fill="#facc15" />
          <circle cx="32" cy="32" r="4.8" fill="#fef08a" stroke="#b45309" strokeWidth="1.2" />
          <circle cx="32" cy="32" r="2" fill="#10b981" />
          {/* Corner coin sparks */}
          <circle cx="43.5" cy="19.5" r="2" fill="#fde047" />
          <circle cx="20.5" cy="44.5" r="1.5" fill="#d1fae5" />
        </g>
      );

    case "CHAMPION":
      return (
        <g>
          {/* Trophy handles */}
          <path
            d="M21 21h-4a3.5 3.5 0 0 0 3.5 6H22M43 21h4a3.5 3.5 0 0 1-3.5 6H42"
            stroke="#fde047"
            strokeWidth="2.8"
            strokeLinecap="round"
            fill="none"
          />
          {/* Sculpted chalice cup */}
          <path d="M20.5 18h23v10.5c0 6.5-5.1 11.5-11.5 11.5S20.5 35 20.5 28.5V18z" fill="#f59e0b" />
          <path d="M20.5 18h11.5v22c-6.4 0-11.5-5-11.5-11.5V18z" fill="#fcd34d" />
          {/* Rim highlight */}
          <rect x="19" y="16.5" width="26" height="3.2" rx="1.6" fill="#fef9c3" />
          {/* Stem & pedestal */}
          <rect x="29.5" y="39.5" width="5" height="6" fill="#d97706" />
          <rect x="23" y="44.5" width="18" height="4.5" rx="2" fill="#fef08a" stroke="#b45309" strokeWidth="1" />
          {/* Star emblem inside cup */}
          <polygon
            points="32,22.5 33.7,26.8 38.2,27.1 34.7,30 35.8,34.4 32,32 28.2,34.4 29.3,30 25.8,27.1 30.3,26.8"
            fill="#ffffff"
          />
        </g>
      );

    case "CERTIFIED":
      return (
        <g>
          {/* Ribbon tails behind seal */}
          <polygon points="35.5,39 39.5,39 42.5,50 37.5,47 33.5,50" fill="#ef4444" />
          <polygon points="32.5,39 36.5,39 34.5,49 30.5,46.5 28.5,49" fill="#b91c1c" />
          {/* Tilted parchment scroll */}
          <rect
            x="19"
            y="16"
            width="24"
            height="28"
            rx="3.5"
            transform="rotate(-4 31 30)"
            fill="#f8fafc"
          />
          <g transform="rotate(-4 31 30)">
            <rect x="23.5" y="21.5" width="15" height="2.4" rx="1.2" fill="#2563eb" />
            <rect x="23.5" y="26.5" width="12" height="2" rx="1" fill="#94a3b8" />
            <rect x="23.5" y="30.8" width="9" height="2" rx="1" fill="#cbd5e1" />
          </g>
          {/* Golden-crimson wax seal */}
          <circle cx="37.5" cy="36.5" r="7.5" fill="#facc15" stroke="#b45309" strokeWidth="1.2" />
          <circle cx="37.5" cy="36.5" r="5.2" fill="#ef4444" />
          <path
            d="M35.1 36.6l1.7 1.7 3.2-3.4"
            stroke="#ffffff"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </g>
      );

    case "SCHOLAR":
      return (
        <g>
          {/* Cap base */}
          <path d="M21 31v8.2c0 3.4 4.9 5.8 11 5.8s11-2.4 11-5.8V31l-11 5-11-5z" fill="#6b21a8" />
          <path d="M21 31v8.2c0 3.4 4.9 5.8 11 5.8V36l-11-5z" fill="#9333ea" />
          {/* Mortarboard diamond top */}
          <polygon points="32,17 49,26 32,35 15,26" fill="#e9d5ff" />
          <polygon points="32,17 49,26 32,35" fill="#c084fc" />
          {/* Center button */}
          <circle cx="32" cy="26" r="2.2" fill="#facc15" />
          {/* Golden tassel */}
          <path d="M32 26l14.5 2.2v11" stroke="#fde047" strokeWidth="2.2" strokeLinecap="round" fill="none" />
          <circle cx="46.5" cy="40.5" r="3" fill="#facc15" />
          {/* Sparkle stars */}
          <circle cx="18" cy="19" r="1.6" fill="#fef08a" />
          <circle cx="47" cy="17.5" r="1.3" fill="#f5d0fe" />
        </g>
      );

    case "TVET":
      return (
        <g>
          {/* Jalur-gold beveled precision gear */}
          <g fill="#facc15" stroke="#b45309" strokeWidth="0.9">
            <rect x="29" y="13" width="6" height="38" rx="2" />
            <rect x="13" y="29" width="38" height="6" rx="2" />
            <rect x="29" y="13" width="6" height="38" rx="2" transform="rotate(45 32 32)" />
            <rect x="29" y="13" width="6" height="38" rx="2" transform="rotate(-45 32 32)" />
          </g>
          <circle cx="32" cy="32" r="14" fill="#fde047" />
          {/* Royal cobalt inner plate */}
          <circle cx="32" cy="32" r="10.8" fill="#1e3a8a" />
          {/* Verified emerald check core */}
          <circle cx="32" cy="32" r="8" fill="#10b981" />
          <path
            d="M27.6 32.3l3 3.1 6-6.2"
            stroke="#ffffff"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </g>
      );

    case "SOVRA":
      return (
        <g>
          {/* Sovereign gold-rimmed kite shield */}
          <path
            d="M32 14l14 5.5v11.2c0 8.5-5.8 14.2-14 17.5-8.2-3.3-14-9-14-17.5V19.5L32 14z"
            fill="#10b981"
            stroke="#fde047"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path
            d="M32 14v34.2c-8.2-3.3-14-9-14-17.5V19.5L32 14z"
            fill="#34d399"
            fillOpacity="0.4"
          />
          {/* Selective disclosure eye prism */}
          <path
            d="M22.5 31c2.5-4.3 6-6.2 9.5-6.2s7 1.9 9.5 6.2c-2.5 4.3-6 6.2-9.5 6.2s-7-1.9-9.5-6.2z"
            fill="#022c22"
          />
          <circle cx="32" cy="31" r="4.2" fill="#facc15" />
          <circle cx="32" cy="31" r="2" fill="#ffffff" />
          {/* Crown dot */}
          <polygon points="32,17.5 34.4,21 32,23 29.6,21" fill="#fef08a" />
        </g>
      );

    case "VOUCHED":
      return (
        <g>
          {/* Interlocking rose-gold & pink-pearl peer rings */}
          <circle cx="26.5" cy="32" r="10.2" stroke="#fda4af" strokeWidth="4" fill="none" />
          <circle cx="37.5" cy="32" r="10.2" stroke="#fef08a" strokeWidth="4" fill="none" />
          <circle cx="26.5" cy="32" r="10.2" stroke="#ffffff" strokeWidth="1.2" strokeOpacity="0.7" fill="none" />
          {/* Center verified nexus badge */}
          <circle cx="32" cy="32" r="6.8" fill="#ffffff" />
          <path
            d="M28.6 32.1l2.3 2.3 4.6-4.8"
            stroke="#e11d48"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </g>
      );

    case "10K-CLUB":
      return (
        <g>
          {/* Rising 3D stepped golden vault bars */}
          <rect x="18" y="34" width="7.5" height="12" rx="2" fill="#34d399" />
          <rect x="28.25" y="27.5" width="7.5" height="18.5" rx="2" fill="#facc15" />
          <rect x="38.5" y="21" width="7.5" height="25" rx="2" fill="#fef08a" />
          {/* Bar base */}
          <rect x="16" y="45" width="32" height="3.2" rx="1.6" fill="#065f46" />
          {/* Ascending spark curve */}
          <path
            d="M19 30l11-8 7 3 8.5-9"
            stroke="#ffffff"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
          {/* Floating diamond crest */}
          <polygon points="45,12 49,16.5 45,21 41,16.5" fill="#67e8f9" stroke="#ffffff" strokeWidth="1" />
        </g>
      );

    case "CORE":
      return (
        <g>
          {/* Glowing planetary SphereX core */}
          <circle cx="32" cy="32" r="10.5" fill="#38bdf8" />
          <circle cx="29" cy="28.5" r="5" fill="#e0f2fe" fillOpacity="0.65" />
          {/* Dual luminous tilted orbital rings */}
          <ellipse
            cx="32"
            cy="32"
            rx="18.5"
            ry="6.8"
            transform="rotate(-30 32 32)"
            stroke="#fef08a"
            strokeWidth="2.4"
            fill="none"
          />
          <ellipse
            cx="32"
            cy="32"
            rx="18.5"
            ry="6.8"
            transform="rotate(42 32 32)"
            stroke="#67e8f9"
            strokeWidth="2"
            fill="none"
          />
          {/* Star nodes */}
          <circle cx="48" cy="23" r="2.6" fill="#fef08a" />
          <circle cx="17" cy="21" r="2" fill="#a78bfa" />
          <circle cx="32" cy="32" r="3" fill="#ffffff" />
        </g>
      );

    case "MYDAC":
      return (
        <g>
          {/* Outer hexagonal crystal */}
          <polygon
            points="32,14 48,23 48,41 32,50 16,41 16,23"
            fill="#0f766e"
            stroke="#5eead4"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Golden bridge veins */}
          <path
            d="M32 14v36M48 23L16 41M16 23l32 18"
            stroke="#facc15"
            strokeWidth="1.6"
            strokeOpacity="0.85"
          />
          {/* Inner jewel lattice */}
          <polygon
            points="32,21.5 41.5,27 41.5,37 32,42.5 22.5,37 22.5,27"
            fill="#2563eb"
            stroke="#e0f2fe"
            strokeWidth="1.4"
          />
          {/* Radiant center gem */}
          <polygon points="32,26 37.2,32 32,38 26.8,32" fill="#fde047" />
          <circle cx="31" cy="30.5" r="1.6" fill="#ffffff" />
        </g>
      );

    case "AMBASSADOR":
      return (
        <g>
          {/* Dimensional ocean globe */}
          <circle cx="32" cy="32" r="15" fill="#0284c7" stroke="#bae6fd" strokeWidth="1.6" />
          <ellipse cx="32" cy="32" rx="7.2" ry="15" stroke="#e0f2fe" strokeWidth="1.4" fill="none" />
          <path
            d="M17.5 32h29M20.5 24.5h23M20.5 39.5h23"
            stroke="#7dd3fc"
            strokeWidth="1.3"
            strokeOpacity="0.85"
          />
          {/* Corridor hub beacons (MY / TJ / Global) */}
          <circle cx="38.5" cy="25" r="3" fill="#fb923c" stroke="#ffffff" strokeWidth="1.1" />
          <circle cx="24" cy="35" r="2.6" fill="#facc15" stroke="#ffffff" strokeWidth="1" />
          <circle cx="35" cy="39.5" r="2.4" fill="#34d399" stroke="#ffffff" strokeWidth="1" />
          {/* Curved route arc */}
          <path
            d="M24 35 Q31 24 38.5 25"
            stroke="#fef08a"
            strokeWidth="1.4"
            strokeDasharray="2 2"
            fill="none"
          />
        </g>
      );

    case "JUDGE":
      return (
        <g>
          {/* Golden pillar & base */}
          <rect x="30" y="18" width="4" height="25" rx="2" fill="#facc15" />
          <rect x="22" y="42.5" width="20" height="4.5" rx="2" fill="#fde047" stroke="#b45309" strokeWidth="1" />
          {/* Balance beam */}
          <rect x="16" y="21.5" width="32" height="3.2" rx="1.6" fill="#fef08a" />
          {/* Left scale pan */}
          <path d="M19 24.5l-4.5 9.5h9L19 24.5z" fill="#fca5a5" fillOpacity="0.35" stroke="#fde047" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M14 34a5 3.5 0 0 0 10 0z" fill="#facc15" />
          {/* Right scale pan */}
          <path d="M45 24.5l-4.5 9.5h9L45 24.5z" fill="#fca5a5" fillOpacity="0.35" stroke="#fde047" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M40 34a5 3.5 0 0 0 10 0z" fill="#facc15" />
          {/* Crown finial */}
          <circle cx="32" cy="17.5" r="3.4" fill="#ffffff" stroke="#d97706" strokeWidth="1.3" />
        </g>
      );

    case "MENTOR":
      return (
        <g>
          {/* Ascending dual-wing golden chevrons */}
          <path
            d="M17 37.5L32 22.5l15 15"
            stroke="#fef08a"
            strokeWidth="5.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
          <path
            d="M22.5 44.5l9.5-9.5 9.5 9.5"
            stroke="#fb923c"
            strokeWidth="4.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
          {/* Guiding star beacon */}
          <polygon
            points="32,12 34.4,17.2 40,17.8 35.8,21.5 36.9,27 32,24.1 27.1,27 28.2,21.5 24,17.8 29.6,17.2"
            fill="#ffffff"
          />
        </g>
      );

    case "KOL":
      return (
        <g>
          {/* Vibrant broadcast signal waves */}
          <path
            d="M24 24a11.3 11.3 0 0 0 0 16M40 24a11.3 11.3 0 0 1 0 16"
            stroke="#f9a8d4"
            strokeWidth="2.8"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M18.5 18.5a19 19 0 0 0 0 27M45.5 18.5a19 19 0 0 1 0 27"
            stroke="#67e8f9"
            strokeWidth="2.6"
            strokeLinecap="round"
            fill="none"
          />
          {/* Center glowing orb */}
          <circle cx="32" cy="32" r="6.8" fill="#fef08a" stroke="#ec4899" strokeWidth="1.6" />
          <circle cx="30.5" cy="30.5" r="2.3" fill="#ffffff" />
          {/* Floating sparkle */}
          <circle cx="32" cy="16.5" r="1.8" fill="#fef08a" />
        </g>
      );

    default:
      return (
        <g>
          <polygon
            points="32,15 36.8,25.2 48,26.8 39.8,34.5 41.8,45.6 32,40.2 22.2,45.6 24.2,34.5 16,26.8 27.2,25.2"
            fill="#fde047"
            stroke="#ffffff"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        </g>
      );
  }
}

export function BadgeArtwork({
  code,
  tier = "silver",
  unlocked = true,
  pending = false,
  size = "md",
  className = "",
}: BadgeArtworkProps) {
  const reactId = useId();
  const uid = reactId.replace(/[^a-zA-Z0-9_-]/g, "");
  const px = SIZE_PX[size];

  const enamel = ENAMEL_BY_CODE[code.toUpperCase()] ?? {
    bg1: "#3b82f6",
    bg2: "#1e1b4b",
    glow: "#93c5fd",
  };
  const [rim1, rim2, rim3] = RIM_BY_TIER[tier];

  const bg1 = unlocked ? enamel.bg1 : pending ? "#334155" : "#1f2937";
  const bg2 = unlocked ? enamel.bg2 : pending ? "#0f172a" : "#0b0f17";
  const r1 = unlocked ? rim1 : pending ? "#94a3b8" : "#4b5563";
  const r2 = unlocked ? rim2 : pending ? "#64748b" : "#374151";
  const r3 = unlocked ? rim3 : pending ? "#334155" : "#1f2937";

  const frameShape = () => {
    if (tier === "sovereign") {
      return (
        <>
          <polygon
            points="32,2 56,13.5 62,32 56,50.5 32,62 8,50.5 2,32 8,13.5"
            fill={`url(#bg-${uid})`}
            stroke={`url(#rim-${uid})`}
            strokeWidth="2.8"
          />
          <polygon
            points="32,6.5 52,16.5 57.5,32 52,47.5 32,57.5 12,47.5 6.5,32 12,16.5"
            fill="none"
            stroke="#ffffff"
            strokeWidth="0.9"
            strokeOpacity={unlocked ? "0.45" : "0.14"}
          />
          {unlocked && (
            <polygon points="32,3.5 35.8,8.5 32,11.5 28.2,8.5" fill="#fef08a" stroke="#10b981" strokeWidth="0.8" />
          )}
        </>
      );
    }

    if (tier === "gold") {
      return (
        <>
          <circle
            cx="32"
            cy="32"
            r="29"
            fill={`url(#bg-${uid})`}
            stroke={`url(#rim-${uid})`}
            strokeWidth="2.8"
          />
          <circle
            cx="32"
            cy="32"
            r="24.2"
            fill="none"
            stroke="#fef08a"
            strokeWidth="1"
            strokeOpacity={unlocked ? "0.5" : "0.14"}
            strokeDasharray={pending && !unlocked ? "3 3" : undefined}
          />
          {unlocked && (
            <>
              <circle cx="32" cy="4.2" r="2" fill="#fef9c3" />
              <circle cx="32" cy="59.8" r="2" fill="#fef9c3" />
              <circle cx="4.2" cy="32" r="2" fill="#fef9c3" />
              <circle cx="59.8" cy="32" r="2" fill="#fef9c3" />
            </>
          )}
        </>
      );
    }

    if (tier === "silver") {
      return (
        <>
          <polygon
            points="32,3 57.5,17.5 57.5,46.5 32,61 6.5,46.5 6.5,17.5"
            fill={`url(#bg-${uid})`}
            stroke={`url(#rim-${uid})`}
            strokeWidth="2.6"
          />
          <polygon
            points="32,8 53,20 53,44 32,56 11,44 11,20"
            fill="none"
            stroke="#f8fafc"
            strokeWidth="0.9"
            strokeOpacity={unlocked ? "0.42" : "0.14"}
          />
        </>
      );
    }

    // Bronze: chamfered octagon
    return (
      <>
        <polygon
          points="20,4 44,4 60,20 60,44 44,60 20,60 4,44 4,20"
          fill={`url(#bg-${uid})`}
          stroke={`url(#rim-${uid})`}
          strokeWidth="2.5"
        />
        <polygon
          points="22,8.5 42,8.5 55.5,22 55.5,42 42,55.5 22,55.5 8.5,42 8.5,22"
          fill="none"
          stroke="#fde68a"
          strokeWidth="0.85"
          strokeOpacity={unlocked ? "0.35" : "0.12"}
        />
      </>
    );
  };

  return (
    <svg
      width={px}
      height={px}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 transition-transform duration-200 ${
        unlocked
          ? "drop-shadow-[0_6px_14px_rgba(0,0,0,0.42)]"
          : pending
            ? "opacity-85"
            : "opacity-55"
      } ${className}`}
    >
      <defs>
        <radialGradient
          id={`bg-${uid}`}
          cx="35%"
          cy="28%"
          r="78%"
        >
          <stop offset="0%" stopColor={bg1} />
          <stop offset="100%" stopColor={bg2} />
        </radialGradient>
        <linearGradient
          id={`rim-${uid}`}
          x1="0"
          y1="0"
          x2="64"
          y2="64"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor={r1} />
          <stop offset="50%" stopColor={r2} />
          <stop offset="100%" stopColor={r3} />
        </linearGradient>
        <linearGradient
          id={`gloss-${uid}`}
          x1="12"
          y1="6"
          x2="44"
          y2="34"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>

      {frameShape()}

      {/* Glossy top-left glass reflection */}
      {unlocked && (
        <ellipse
          cx="26"
          cy="19"
          rx="18"
          ry="9.5"
          transform="rotate(-22 26 19)"
          fill={`url(#gloss-${uid})`}
        />
      )}

      {/* Subtle ambient core glow when unlocked */}
      {unlocked && (
        <circle cx="32" cy="32" r="15" fill={enamel.glow} fillOpacity="0.16" />
      )}

      {/* Pending dashed outer ring */}
      {pending && !unlocked && (
        <circle
          cx="32"
          cy="32"
          r="30.2"
          fill="none"
          stroke="#94a3b8"
          strokeWidth="1.1"
          strokeDasharray="3 3"
        />
      )}

      {/* Center illustration (desaturated if locked) */}
      <g style={unlocked ? undefined : { filter: "grayscale(1)", opacity: pending ? 0.85 : 0.45 }}>
        {renderSigil(code)}
      </g>

      {/* Subtle locked icon overlay for locked badges */}
      {!unlocked && !pending && size !== "xs" && (
        <g>
          <circle cx="50" cy="50" r="7" fill="#0f172a" stroke="#475569" strokeWidth="1.1" />
          <rect x="47.3" y="49.5" width="5.4" height="4.2" rx="1" fill="#94a3b8" />
          <path d="M48.4 49.5v-1.2a1.6 1.6 0 0 1 3.2 0v1.2" stroke="#94a3b8" strokeWidth="1.1" fill="none" />
        </g>
      )}
    </svg>
  );
}
