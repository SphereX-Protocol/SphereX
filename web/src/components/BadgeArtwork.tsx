"use client";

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
  xs: 18,
  sm: 32,
  md: 48,
  lg: 68,
};

function renderSigil(code: string, stroke: string, fill: string) {
  switch (code.toUpperCase()) {
    case "GENESIS":
      // Compass spark / origin node
      return (
        <g stroke={stroke} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <circle cx="32" cy="32" r="5" fill={fill} />
          <path d="M32 18v7M32 39v7M18 32h7M39 32h7" />
          <path d="M23 23l3.5 3.5M37.5 37.5L41 41M41 23l-3.5 3.5M26.5 37.5L23 41" opacity="0.65" />
        </g>
      );
    case "DEPLOYER":
      // Smart contract block / deployment brackets
      return (
        <g stroke={stroke} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <polygon points="32,19 43,25.5 43,38.5 32,45 21,38.5 21,25.5" />
          <path d="M21 25.5L32 32l11-6.5M32 32v13" />
          <circle cx="32" cy="25.5" r="1.7" fill={fill} stroke="none" />
        </g>
      );
    case "JUALAH":
      // Balanced escrow vault diamonds
      return (
        <g stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M32 18l11 14-11 14-11-14z" />
          <path d="M25.5 32h13" />
          <circle cx="32" cy="32" r="3" fill={fill} stroke="none" />
          <path d="M32 23.5v3M32 37.5v3" opacity="0.7" />
        </g>
      );
    case "CHAMPION":
      // Architectural podium trophy cup
      return (
        <g stroke={stroke} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M23 20h18v7a9 9 0 0 1-18 0v-7z" />
          <path d="M23 23h-4a3 3 0 0 0 3 5h1M41 23h4a3 3 0 0 1-3 5h-1" />
          <path d="M32 36v6M25.5 44h13" />
          <polygon points="32,23.5 33.4,26.8 36.8,27.1 34.1,29.3 35,32.6 32,30.7 29,32.6 29.9,29.3 27.2,27.1 30.6,26.8" fill={fill} stroke="none" />
        </g>
      );
    case "CERTIFIED":
      // Wax-seal certificate scroll
      return (
        <g stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <rect x="21" y="19" width="22" height="24" rx="3" />
          <path d="M26 25h12M26 30h8" />
          <circle cx="37" cy="37" r="4.5" fill={fill} stroke="none" />
          <path d="M35.4 37l1.2 1.2 2.4-2.5" stroke="#0d0d0d" strokeWidth="1.5" />
        </g>
      );
    case "SCHOLAR":
      // Mortarboard / academy cap
      return (
        <g stroke={stroke} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <polygon points="32,20 46,27 32,34 18,27" />
          <path d="M23 30v7.5c0 2.5 4 4.5 9 4.5s9-2 9-4.5V30" />
          <path d="M44 28.5V38" />
          <circle cx="44" cy="39.5" r="1.8" fill={fill} stroke="none" />
        </g>
      );
    case "TVET":
      // Malaysian technical skills gear + verified chevron
      return (
        <g stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <circle cx="32" cy="32" r="9.5" />
          <path d="M32 18.5v3.2M32 42.3v3.2M18.5 32h3.2M42.3 32h3.2M22.5 22.5l2.3 2.3M39.2 39.2l2.3 2.3M41.5 22.5l-2.3 2.3M24.8 39.2l-2.3 2.3" />
          <path d="M27.5 32.3l3 3.1 6-6.2" strokeWidth="2.4" />
        </g>
      );
    case "SOVRA":
      // Orbital sovereign eye / selective disclosure shield
      return (
        <g stroke={stroke} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M32 18l12 5v9.5c0 7-5 11.5-12 14-7-2.5-12-7-12-14V23l12-5z" />
          <path d="M24.5 32c2-3.5 4.8-5 7.5-5s5.5 1.5 7.5 5c-2 3.5-4.8 5-7.5 5s-5.5-1.5-7.5-5z" />
          <circle cx="32" cy="32" r="2.2" fill={fill} stroke="none" />
        </g>
      );
    case "VOUCHED":
      // Interlocking peer endorsement rings
      return (
        <g stroke={stroke} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <circle cx="27.5" cy="32" r="7.5" />
          <circle cx="36.5" cy="32" r="7.5" />
          <path d="M29.8 32l1.6 1.8 3.2-3.6" />
        </g>
      );
    case "10K-CLUB":
      // Crowned bar chart / 10K vault emblem
      return (
        <g stroke={stroke} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M21 38v4h22v-4" />
          <path d="M21 34l5-7 6 5 6-10 5 12" />
          <circle cx="38" cy="22" r="2.1" fill={fill} stroke="none" />
          <path d="M26 27h.01M32 32h.01" strokeWidth="3" />
        </g>
      );
    case "CORE":
      // Swirling orbital sphere core (homage to SphereX logo)
      return (
        <g stroke={stroke} strokeWidth="2.1" strokeLinecap="round" fill="none">
          <circle cx="32" cy="32" r="12" />
          <ellipse cx="32" cy="32" rx="12" ry="5" transform="rotate(-32 32 32)" />
          <ellipse cx="32" cy="32" rx="12" ry="5" transform="rotate(58 32 32)" />
          <circle cx="32" cy="32" r="2.8" fill={fill} stroke="none" />
        </g>
      );
    case "MYDAC":
      // Dual-corridor digital asset lattice
      return (
        <g stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <polygon points="32,18 44,24 44,40 32,46 20,40 20,24" />
          <polygon points="32,24 38.5,27.5 38.5,36.5 32,40 25.5,36.5 25.5,27.5" opacity="0.8" />
          <path d="M32 18v6M44 24l-5.5 3.5M44 40l-5.5-3.5M32 46v-6M20 40l5.5-3.5M20 24l5.5 3.5" opacity="0.55" />
          <circle cx="32" cy="32" r="2.6" fill={fill} stroke="none" />
        </g>
      );
    case "AMBASSADOR":
      // Meridian globe / regional hub nodes
      return (
        <g stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <circle cx="32" cy="32" r="12" />
          <ellipse cx="32" cy="32" rx="5.5" ry="12" />
          <path d="M20 32h24M22.5 25.5h19M22.5 38.5h19" opacity="0.7" />
          <circle cx="37.5" cy="25.5" r="2.1" fill={fill} stroke="none" />
        </g>
      );
    case "JUDGE":
      // Balanced precision scales
      return (
        <g stroke={stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M32 19v24M25 43h14M20 25h24" />
          <path d="M20 25l-3.5 8h7L20 25zM44 25l-3.5 8h7L44 25z" />
          <circle cx="32" cy="21" r="2" fill={fill} stroke="none" />
        </g>
      );
    case "MENTOR":
      // Guiding beacon / dual chevron stars
      return (
        <g stroke={stroke} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M21 37l11-11 11 11" />
          <path d="M25 42.5l7-7 7 7" opacity="0.7" />
          <circle cx="32" cy="20" r="2.8" fill={fill} stroke="none" />
        </g>
      );
    case "KOL":
      // Broadcast signal waves / verified voice
      return (
        <g stroke={stroke} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <circle cx="32" cy="32" r="3.4" fill={fill} stroke="none" />
          <path d="M26 26a8.5 8.5 0 0 0 0 12M38 26a8.5 8.5 0 0 1 0 12" />
          <path d="M21.5 21.5a14.8 14.8 0 0 0 0 21M42.5 21.5a14.8 14.8 0 0 1 0 21" opacity="0.6" />
        </g>
      );
    default:
      return (
        <g stroke={stroke} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <polygon points="32,19 35.8,26.8 44.4,28 38.2,34 39.7,42.5 32,38.4 24.3,42.5 25.8,34 19.6,28 28.2,26.8" />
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
  const px = SIZE_PX[size];
  const uid = `${code}-${tier}-${size}`.replace(/[^a-zA-Z0-9_-]/g, "");

  // Pure monochrome obsidian / brushed silver / crisp white metallic styling
  const palette = unlocked
    ? tier === "sovereign"
      ? {
          bgTop: "#262626",
          bgBot: "#080808",
          rimTop: "#ffffff",
          rimBot: "#737373",
          stroke: "#ffffff",
          fill: "#ffffff",
          accent: "#34d399",
        }
      : tier === "gold"
        ? {
            bgTop: "#222222",
            bgBot: "#0c0c0c",
            rimTop: "#f5f5f5",
            rimBot: "#8a8a8a",
            stroke: "#f5f5f5",
            fill: "#f5f5f5",
            accent: "#34d399",
          }
        : tier === "silver"
          ? {
              bgTop: "#1f1f1f",
              bgBot: "#0d0d0d",
              rimTop: "#e5e5e5",
              rimBot: "#666666",
              stroke: "#e5e5e5",
              fill: "#e5e5e5",
              accent: "#a3a3a3",
            }
          : {
              bgTop: "#1b1b1b",
              bgBot: "#0e0e0e",
              rimTop: "#b3b3b3",
              rimBot: "#525252",
              stroke: "#d4d4d4",
              fill: "#d4d4d4",
              accent: "#737373",
            }
    : {
        bgTop: "#141414",
        bgBot: "#0d0d0d",
        rimTop: pending ? "#a3a3a3" : "#404040",
        rimBot: pending ? "#525252" : "#262626",
        stroke: pending ? "#a3a3a3" : "#525252",
        fill: pending ? "#737373" : "#404040",
        accent: pending ? "#a3a3a3" : "#404040",
      };

  const renderFrame = () => {
    if (tier === "sovereign") {
      // Diamond-crested sovereign orbital seal
      return (
        <>
          <polygon
            points="32,2 56,14 62,32 56,50 32,62 8,50 2,32 8,14"
            fill={`url(#bg-${uid})`}
            stroke={`url(#rim-${uid})`}
            strokeWidth="2.2"
          />
          <polygon
            points="32,7 51,17 56,32 51,47 32,57 13,47 8,32 13,17"
            fill="none"
            stroke={palette.rimTop}
            strokeWidth="0.9"
            strokeOpacity={unlocked ? "0.42" : "0.18"}
          />
          {/* Top sovereign crest */}
          {unlocked && (
            <polygon points="32,5 35,9.5 32,12 29,9.5" fill={palette.accent} />
          )}
        </>
      );
    }

    if (tier === "gold") {
      // Double-ring precision medallion with cardinal ticks
      return (
        <>
          <circle
            cx="32"
            cy="32"
            r="28.5"
            fill={`url(#bg-${uid})`}
            stroke={`url(#rim-${uid})`}
            strokeWidth="2.2"
          />
          <circle
            cx="32"
            cy="32"
            r="23.5"
            fill="none"
            stroke={palette.rimTop}
            strokeWidth="1"
            strokeOpacity={unlocked ? "0.4" : "0.18"}
            strokeDasharray={pending ? "3 3" : undefined}
          />
          <path
            d="M32 3.5v4M32 56.5v4M3.5 32h4M56.5 32h4"
            stroke={palette.rimTop}
            strokeWidth="1.6"
            strokeOpacity={unlocked ? "0.65" : "0.22"}
            strokeLinecap="round"
          />
        </>
      );
    }

    if (tier === "silver") {
      // Faceted hexagonal shield
      return (
        <>
          <polygon
            points="32,3 57,17.5 57,46.5 32,61 7,46.5 7,17.5"
            fill={`url(#bg-${uid})`}
            stroke={`url(#rim-${uid})`}
            strokeWidth="2.2"
          />
          <polygon
            points="32,8.5 52,20 52,44 32,55.5 12,44 12,20"
            fill="none"
            stroke={palette.rimTop}
            strokeWidth="0.9"
            strokeOpacity={unlocked ? "0.35" : "0.15"}
            strokeDasharray={pending ? "3 3" : undefined}
          />
        </>
      );
    }

    // Bronze: chamfered architectural octagon
    return (
      <>
        <polygon
          points="20,4 44,4 60,20 60,44 44,60 20,60 4,44 4,20"
          fill={`url(#bg-${uid})`}
          stroke={`url(#rim-${uid})`}
          strokeWidth="2.1"
        />
        <polygon
          points="22,9 42,9 55,22 55,42 42,55 22,55 9,42 9,22"
          fill="none"
          stroke={palette.rimTop}
          strokeWidth="0.85"
          strokeOpacity={unlocked ? "0.28" : "0.14"}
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
        unlocked ? "drop-shadow-[0_4px_10px_rgba(0,0,0,0.45)]" : pending ? "opacity-80" : "opacity-45"
      } ${className}`}
    >
      <defs>
        <linearGradient id={`bg-${uid}`} x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={palette.bgTop} />
          <stop offset="100%" stopColor={palette.bgBot} />
        </linearGradient>
        <linearGradient id={`rim-${uid}`} x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={palette.rimTop} />
          <stop offset="100%" stopColor={palette.rimBot} />
        </linearGradient>
      </defs>

      {renderFrame()}

      {/* Pending dashed outer ring */}
      {pending && !unlocked && (
        <circle
          cx="32"
          cy="32"
          r="30"
          fill="none"
          stroke="#a3a3a3"
          strokeWidth="1"
          strokeDasharray="3 3"
        />
      )}

      {renderSigil(code, palette.stroke, palette.fill)}

      {/* Subtle verified corner pip for unlocked sovereign/gold/silver badges */}
      {unlocked && size !== "xs" && (
        <g>
          <circle cx="50" cy="50" r="6.5" fill="#0d0d0d" />
          <circle cx="50" cy="50" r="4.5" fill="#34d399" />
          <path d="M48 50.2l1.4 1.4 2.7-2.8" stroke="#0d0d0d" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
    </svg>
  );
}
