"use client";

import Link from "next/link";
import type { PointerEvent } from "react";
import { ArrowRight } from "lucide-react";

export interface SphereHub {
  id: string;
  name: string;
  city: string;
  code: string;
  buildersCount: number;
  highlight: string;
  /** Grid column (0..71) on the 72x32 dot-matrix world map */
  col: number;
  /** Grid row (0..31) on the 72x32 dot-matrix world map */
  row: number;
  isCorridor?: boolean;
}

const MAP_COLS = 72;
const MAP_PAD_X = 30;
const MAP_PAD_Y = 18;
const MAP_STEP_X = 13.24;
const MAP_STEP_Y = 13.0;

const colToX = (col: number) => MAP_PAD_X + col * MAP_STEP_X;
const rowToY = (row: number) => MAP_PAD_Y + row * MAP_STEP_Y;

// 72x32 stylized real-world dot-matrix silhouette ('#' = land, '.' = ocean)
const WORLD_BITMAP: readonly string[] = [
  "........................................................................", // 00
  "........................#####...........................................", // 01 Greenland
  ".............######....######...........................................", // 02 Arctic Canada + Greenland
  "...####...###########...#####.......###.....###############..#####......", // 03 Alaska + Canada + Scandinavia + Siberia
  "...##################...####..##...####..##########################.....", // 04 N. America + Iceland + Eurasia
  "....################.....#.........###..##########################......", // 05 Canada + Scandinavia + Russia
  "........##########................##.###.#######################........", // 06 US + UK + Eurasia
  "........############.............##..#.####.##################..#.......", // 07 US + London/Berlin + Russia + E. Asia
  ".........##########.................###.####.###############...#........", // 08 US + Central Europe + Kazakhstan
  ".........#########................#####.####..##############...##.......", // 09 US/Mexico + Europe + Uzbekistan + Japan
  "..........#######................###.##.#####.#############.##.##.......", // 10 Mexico + Iberia/Turkey + Tajikistan + Korea + JP
  "...........#####..................########.###.############..#.#........", // 11 C. America + Med/N. Africa + Middle East + China
  "............###...................##########.#..###########.............", // 12 C. America + Sahara + Arabia + S. China
  ".............##..#...............###########.##.##########..............", // 13 Panama + Africa + Saudi/UAE + India/SE Asia
  "................####.............###########.#####..####.#..............", // 14 N. S.America + Africa + Arabia + India/SE Asia
  ".................######..........###########.###.###.##..#..#...........", // 15 S. America + Africa + Horn + India + SE Asia + PH
  "..................########........#########..##...##.###.#..#...........", // 16 Brazil + C. Africa + India + Indochina + PH
  "...................#########.......########..##...#..##..#..#...........", // 17 Brazil + E. Africa + India + Malay
  "....................########........#######..#.......#..##..............", // 18 Brazil + Africa + S. India + Malay/Borneo
  "....................#######.........######............####..............", // 19 Brazil + S. Africa + Sumatra/Borneo
  "....................######..........#####.............#..#..............", // 20 S. America + S. Africa + Sumatra/Borneo
  "....................#####...........#####..............###..............", // 21 S. America + S. Africa + Java
  "....................####............####.#...................####.......", // 22 Argentina + S. Africa + Madagascar + Australia
  "....................###.............####.#..................######......", // 23 Argentina + S. Africa + Madagascar + Australia
  "....................##...............###.#..................######......", // 24 Chile/Arg + S. Africa + Australia
  "....................##................##.....................#####......", // 25 Chile/Arg + Australia
  "....................#........................................##.##......", // 26 Tierra + Australia
  "....................#................................................#..", // 27 NZ
  ".....................................................................#..", // 28 NZ
  "........................................................................", // 29
  "........................................................................", // 30
  "........................................................................", // 31
];

const LAND_DOTS: Array<{ x: number; y: number; key: string }> = [];
WORLD_BITMAP.forEach((rowStr, r) => {
  for (let c = 0; c < Math.min(MAP_COLS, rowStr.length); c++) {
    if (rowStr[c] === "#") {
      LAND_DOTS.push({ x: colToX(c), y: rowToY(r), key: `${r}-${c}` });
    }
  }
});

export const HUBS: SphereHub[] = [
  {
    id: "my",
    name: "Malaysia",
    city: "Kuala Lumpur",
    code: "MY",
    buildersCount: 142,
    highlight: "TEIZA Consortium & BLOX MYRC headquarters",
    col: 55.2,
    row: 18.6,
    isCorridor: true,
  },
  {
    id: "tj",
    name: "Tajikistan",
    city: "Dushanbe",
    code: "TJ",
    buildersCount: 86,
    highlight: "IT Park Dushanbe digital trade corridor hub",
    col: 48.8,
    row: 10.6,
    isCorridor: true,
  },
  {
    id: "sg",
    name: "Singapore",
    city: "Singapore",
    code: "SG",
    buildersCount: 64,
    highlight: "ASEAN institutional liquidity & audit partners",
    col: 56.1,
    row: 19.6,
    isCorridor: true,
  },
  {
    id: "id",
    name: "Indonesia",
    city: "Jakarta",
    code: "ID",
    buildersCount: 58,
    highlight: "Shariah fintech & consumer Web3 builders",
    col: 56.4,
    row: 21.0,
  },
  {
    id: "ae",
    name: "UAE",
    city: "Dubai",
    code: "AE",
    buildersCount: 51,
    highlight: "MENA sovereign finance & Ju'alah sponsors",
    col: 45.6,
    row: 13.6,
    isCorridor: true,
  },
  {
    id: "bn",
    name: "Brunei",
    city: "Bandar Seri Begawan",
    code: "BN",
    buildersCount: 19,
    highlight: "Borneo Islamic digital economy fellows",
    col: 57.6,
    row: 18.6,
  },
  {
    id: "kz",
    name: "Kazakhstan",
    city: "Almaty",
    code: "KZ",
    buildersCount: 44,
    highlight: "Central Asia zkEVM & security researchers",
    col: 50.8,
    row: 8.6,
  },
  {
    id: "uz",
    name: "Uzbekistan",
    city: "Tashkent",
    code: "UZ",
    buildersCount: 37,
    highlight: "Silk Road trade settlement engineers",
    col: 48.2,
    row: 9.6,
  },
  {
    id: "qa",
    name: "Qatar",
    city: "Doha",
    code: "QA",
    buildersCount: 28,
    highlight: "Regulated Sukuk & asset tokenization guild",
    col: 44.8,
    row: 13.3,
  },
  {
    id: "sa",
    name: "Saudi Arabia",
    city: "Riyadh",
    code: "SA",
    buildersCount: 49,
    highlight: "Enterprise SOVRA RFP & Shariah governance",
    col: 43.4,
    row: 13.8,
  },
  {
    id: "bh",
    name: "Bahrain",
    city: "Manama",
    code: "BH",
    buildersCount: 21,
    highlight: "Islamic banking sandbox & compliance auditors",
    col: 44.4,
    row: 12.8,
  },
  {
    id: "tr",
    name: "Turkey",
    city: "Istanbul",
    code: "TR",
    buildersCount: 62,
    highlight: "Eurasia protocol designers & KOLs",
    col: 40.8,
    row: 10.2,
  },
  {
    id: "gb",
    name: "United Kingdom",
    city: "London",
    code: "GB",
    buildersCount: 39,
    highlight: "Global cross-border legal & smart contract auditors",
    col: 34.4,
    row: 7.0,
  },
  {
    id: "de",
    name: "Germany",
    city: "Berlin",
    code: "DE",
    buildersCount: 34,
    highlight: "W3C DID & SSDID privacy standards contributors",
    col: 37.0,
    row: 7.4,
  },
  {
    id: "jp",
    name: "Japan",
    city: "Tokyo",
    code: "JP",
    buildersCount: 31,
    highlight: "ZK cryptography & hardware attestation builders",
    col: 63.8,
    row: 10.2,
  },
  {
    id: "kr",
    name: "South Korea",
    city: "Seoul",
    code: "KR",
    buildersCount: 36,
    highlight: "High-throughput dApp UI & growth teams",
    col: 61.2,
    row: 10.4,
  },
];

export function CorridorWorldMap({
  activeHubId,
  onSelectHub,
}: {
  activeHubId: string;
  onSelectHub: (id: string) => void;
}) {
  const byId = new Map(HUBS.map((h) => [h.id, h]));
  const activeHub = byId.get(activeHubId) ?? HUBS[0];
  const ax = colToX(activeHub.col);
  const ay = rowToY(activeHub.row);

  const my = byId.get("my")!;
  const tj = byId.get("tj")!;
  const sg = byId.get("sg")!;
  const ae = byId.get("ae")!;

  const mx = colToX(my.col);
  const myY = rowToY(my.row);
  const tx = colToX(tj.col);
  const ty = rowToY(tj.row);
  const sx = colToX(sg.col);
  const sy = rowToY(sg.row);
  const ex = colToX(ae.col);
  const ey = rowToY(ae.row);

  const corridorPaths = [
    `M ${mx} ${myY} Q ${(mx + tx) / 2 - 8} ${Math.min(myY, ty) - 42} ${tx} ${ty}`,
    `M ${mx} ${myY} Q ${(mx + sx) / 2 + 10} ${myY + 18} ${sx} ${sy}`,
    `M ${tx} ${ty} Q ${(tx + ex) / 2 - 14} ${(ty + ey) / 2 - 20} ${ex} ${ey}`,
    `M ${ex} ${ey} Q ${(ex + mx) / 2 - 12} ${myY - 12} ${mx} ${myY}`,
  ];

  // Clamp tooltip horizontally so edge hubs never clip
  const tooltipX = Math.max(76, Math.min(924, ax));
  const tooltipY = ay < 68 ? ay + 34 : ay - 22;

  return (
    <div className="relative mx-auto w-full max-w-[1000px] overflow-hidden rounded-3xl bg-surface/60 px-2 py-4 sm:px-6 sm:py-8">
      <svg
        viewBox="0 0 1000 440"
        className="h-auto w-full select-none"
        role="img"
        aria-label="Global SphereX regional hubs dot-matrix world map"
      >
        {/* Crisp dot-matrix world landmass */}
        <g>
          {LAND_DOTS.map((dot) => {
            const dist = Math.hypot(dot.x - ax, dot.y - ay);
            const near = dist < 56;
            const mid = !near && dist < 105;
            return (
              <circle
                key={dot.key}
                cx={dot.x}
                cy={dot.y}
                r={near ? 2.6 : 2.15}
                fill={near ? "var(--success)" : "var(--fg-muted)"}
                fillOpacity={near ? 0.52 : mid ? 0.48 : 0.28}
              />
            );
          })}
        </g>

        {/* Dashed curved corridor arcs (KL <-> Dushanbe <-> Dubai <-> Singapore) */}
        <g
          fill="none"
          stroke="var(--success)"
          strokeWidth="1.25"
          strokeDasharray="4 4"
          strokeOpacity="0.65"
        >
          {corridorPaths.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </g>

        {/* Interactive Hub Markers */}
        {HUBS.map((hub) => {
          const isActive = hub.id === activeHubId;
          const x = colToX(hub.col);
          const y = rowToY(hub.row);
          return (
            <g
              key={hub.id}
              onClick={() => onSelectHub(hub.id)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelectHub(hub.id);
                }
              }}
              tabIndex={0}
              role="button"
              aria-label={`${hub.name} hub in ${hub.city}`}
              className="cursor-pointer outline-none"
            >
              <circle cx={x} cy={y} r="14" fill="transparent" />

              {isActive && (
                <>
                  <circle cx={x} cy={y} r="16" fill="var(--success)" fillOpacity="0.14" />
                  <circle
                    cx={x}
                    cy={y}
                    r="10"
                    fill="none"
                    stroke="var(--success)"
                    strokeWidth="1.25"
                    strokeOpacity="0.72"
                  />
                </>
              )}

              <circle
                cx={x}
                cy={y}
                r={isActive ? 4.8 : hub.isCorridor ? 3.8 : 3}
                fill={
                  isActive
                    ? "var(--success)"
                    : hub.isCorridor
                      ? "var(--fg-primary)"
                      : "var(--fg-secondary)"
                }
              />
            </g>
          );
        })}

        {/* Clamped active hub pill tooltip */}
        <g transform={`translate(${tooltipX}, ${tooltipY})`} pointerEvents="none">
          <rect
            x="-60"
            y="-16"
            width="120"
            height="22"
            rx="11"
            fill="var(--bg-canvas)"
            fillOpacity="0.94"
          />
          <text
            x="0"
            y="-1.5"
            textAnchor="middle"
            fill="var(--fg-primary)"
            fontSize="10.5"
            fontWeight="600"
            fontFamily="var(--font-sans)"
          >
            {activeHub.city}
          </text>
        </g>
      </svg>
    </div>
  );
}

interface HoloProductionCardProps {
  href: string;
  title: string;
  badge: string;
  badgeAccent?: boolean;
  description: string;
  imageSrc: string;
  className?: string;
}

export function HoloProductionCard({
  href,
  title,
  badge,
  badgeAccent = false,
  description,
  imageSrc,
  className = "",
}: HoloProductionCardProps) {
  const handlePointerMove = (e: PointerEvent<HTMLAnchorElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100;
    const y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100;
    e.currentTarget.style.setProperty("--mx", `${x.toFixed(1)}%`);
    e.currentTarget.style.setProperty("--my", `${y.toFixed(1)}%`);
  };

  const handlePointerLeave = (e: PointerEvent<HTMLAnchorElement>) => {
    e.currentTarget.style.setProperty("--mx", "50%");
    e.currentTarget.style.setProperty("--my", "50%");
  };

  return (
    <Link
      href={href}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`holo-card group relative flex h-[340px] flex-col justify-between overflow-hidden rounded-3xl bg-[#0a0a0d] p-6 text-zinc-50 sm:h-[420px] sm:p-7 ${className}`}
    >
      {/* Full-bleed holographic 3D artwork */}
      <img
        src={imageSrc}
        alt={title}
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.06]"
      />

      {/* Soft top & bottom dark scrims for effortless typography contrast */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[#0a0a0d]/85 via-[#0a0a0d]/25 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#0a0a0d]/92 via-[#0a0a0d]/45 to-transparent"
      />

      {/* Pointer-tracked holographic foil sheen & subtle hover rim */}
      <div aria-hidden="true" className="holo-sheen" />
      <div aria-hidden="true" className="holo-rim" />

      <div className="relative z-10 flex items-center justify-between gap-2">
        <span className="text-2xl font-semibold tracking-tight text-white">{title}</span>
        <span
          className={`rounded-full px-2.5 py-1 font-mono text-[10px] font-medium backdrop-blur-md ${
            badgeAccent
              ? "bg-emerald-400/15 text-emerald-300"
              : "bg-white/10 text-zinc-200"
          }`}
        >
          {badge}
        </span>
      </div>

      <div className="relative z-10 space-y-2.5">
        <p className="text-xs leading-relaxed text-zinc-300 sm:text-[13px]">{description}</p>
        <div className="inline-flex items-center gap-1.5 text-xs font-medium text-white/80 transition group-hover:text-white">
          <span>Explore</span>
          <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
        </div>
      </div>
    </Link>
  );
}
