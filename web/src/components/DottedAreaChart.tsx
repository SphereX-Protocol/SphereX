"use client";

import { useId, useMemo, useRef, useState } from "react";

export interface ChartPoint {
  timestamp: number;
  value: number;
  label?: string;
}

interface DottedAreaChartProps {
  points: ChartPoint[];
  tone?: "success" | "mono";
  heightClass?: string;
  formatValue: (v: number) => string;
  headerLabel: string;
}

interface XY {
  x: number;
  y: number;
}

function buildSmoothPath(pts: XY[]): string {
  const n = pts.length;
  if (n === 0) return "";
  if (n === 1) return `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  if (n === 2) {
    return `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)} L ${pts[1].x.toFixed(1)} ${pts[1].y.toFixed(1)}`;
  }

  const dx = new Array<number>(n - 1);
  const dy = new Array<number>(n - 1);
  const slopes = new Array<number>(n - 1);

  for (let i = 0; i < n - 1; i++) {
    dx[i] = pts[i + 1].x - pts[i].x || 1;
    dy[i] = pts[i + 1].y - pts[i].y;
    slopes[i] = dy[i] / dx[i];
  }

  const tangents = new Array<number>(n);
  tangents[0] = slopes[0];
  tangents[n - 1] = slopes[n - 2];

  for (let i = 1; i < n - 1; i++) {
    const m0 = slopes[i - 1];
    const m1 = slopes[i];
    tangents[i] = m0 * m1 <= 0 ? 0 : (m0 + m1) / 2;
  }

  for (let i = 0; i < n - 1; i++) {
    if (slopes[i] === 0) {
      tangents[i] = 0;
      tangents[i + 1] = 0;
    } else {
      const a = tangents[i] / slopes[i];
      const b = tangents[i + 1] / slopes[i];
      const s = a * a + b * b;
      if (s > 9) {
        const t = 3 / Math.sqrt(s);
        tangents[i] = t * a * slopes[i];
        tangents[i + 1] = t * b * slopes[i];
      }
    }
  }

  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < n - 1; i++) {
    const p0 = pts[i];
    const p1 = pts[i + 1];
    const h = dx[i] / 3;
    d += ` C ${(p0.x + h).toFixed(1)} ${(p0.y + tangents[i] * h).toFixed(1)}, ${(p1.x - h).toFixed(1)} ${(p1.y - tangents[i + 1] * h).toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }
  return d;
}

function fmtShortDate(ts: number): string {
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function DottedAreaChart({
  points,
  tone = "success",
  heightClass = "h-44",
  formatValue,
  headerLabel,
}: DottedAreaChartProps) {
  const rawId = useId();
  const uid = rawId.replace(/:/g, "");
  const svgRef = useRef<SVGSVGElement>(null);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const w = 520;
  const h = 152;
  const padX = 8;
  const padTop = 14;
  const padBottom = 14;
  const plotH = h - padTop - padBottom;
  const baselineY = h - padBottom;

  const geometry = useMemo(() => {
    const vals = points.map((p) => p.value);
    const minVal = Math.min(0, ...vals);
    const maxVal = Math.max(100, ...vals);
    const range = maxVal - minVal || 1;

    const coords: XY[] = points.map((p, i) => ({
      x: padX + (i / Math.max(1, points.length - 1)) * (w - padX * 2),
      y: padTop + (1 - (p.value - minVal) / range) * plotH,
    }));

    const linePath = buildSmoothPath(coords);
    const first = coords[0];
    const last = coords[coords.length - 1];
    const areaPath = `${linePath} L ${last.x.toFixed(1)} ${baselineY.toFixed(1)} L ${first.x.toFixed(1)} ${baselineY.toFixed(1)} Z`;

    return {
      coords,
      linePath,
      areaPath,
      topY: Math.min(...coords.map((c) => c.y)),
      maxData: maxVal,
      lastVal: vals[vals.length - 1],
    };
  }, [points, plotH, baselineY]);

  if (points.length < 2) {
    return (
      <div className="flex h-44 items-center justify-center rounded-2xl bg-inset px-4 text-center text-xs text-fgMuted">
        Complete your first bounty or grant to plot your verified earnings curve.
      </div>
    );
  }

  const colorVar = tone === "success" ? "var(--success)" : "var(--fg-primary)";
  const valueToneClass = tone === "success" ? "text-success" : "text-fg";
  const activePoint = activeIndex !== null ? points[activeIndex] : null;
  const focusXY =
    activeIndex !== null
      ? geometry.coords[activeIndex]
      : geometry.coords[geometry.coords.length - 1];
  const midIdx = Math.floor((points.length - 1) / 2);

  function updateFromClientX(clientX: number) {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const relX = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    const idx = Math.round(relX * (points.length - 1));
    setActiveIndex(Math.max(0, Math.min(points.length - 1, idx)));
  }

  return (
    <div className="rounded-2xl bg-inset p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-fgMuted">
          {activePoint ? fmtShortDate(activePoint.timestamp) : headerLabel}
        </span>
        <span className={`font-mono text-sm font-semibold tabular-nums ${valueToneClass}`}>
          {formatValue(activePoint ? activePoint.value : geometry.lastVal)}
        </span>
      </div>

      <div className="relative">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${w} ${h}`}
          className={`${heightClass} w-full cursor-crosshair select-none touch-none overflow-visible`}
          onMouseMove={(e) => updateFromClientX(e.clientX)}
          onMouseLeave={() => setActiveIndex(null)}
          onTouchStart={(e) => e.touches[0] && updateFromClientX(e.touches[0].clientX)}
          onTouchMove={(e) => e.touches[0] && updateFromClientX(e.touches[0].clientX)}
          onTouchEnd={() => setActiveIndex(null)}
        >
          <defs>
            <linearGradient id={`${uid}-wash`} x1="0" y1={geometry.topY} x2="0" y2={baselineY} gradientUnits="userSpaceOnUse">
              <stop offset="0%" style={{ stopColor: colorVar, stopOpacity: 0.12 }} />
              <stop offset="100%" style={{ stopColor: colorVar, stopOpacity: 0 }} />
            </linearGradient>
            <pattern id={`${uid}-dots`} width="6" height="6" patternUnits="userSpaceOnUse">
              <circle cx="3" cy="3" r="1.15" style={{ fill: colorVar }} />
            </pattern>
            <linearGradient id={`${uid}-fade`} x1="0" y1={geometry.topY} x2="0" y2={baselineY} gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="white" stopOpacity="0.72" />
              <stop offset="50%" stopColor="white" stopOpacity="0.3" />
              <stop offset="100%" stopColor="white" stopOpacity="0" />
            </linearGradient>
            <mask id={`${uid}-mask`}>
              <rect x="0" y="0" width={w} height={h} fill={`url(#${uid}-fade)`} />
            </mask>
            <clipPath id={`${uid}-clip`}>
              <path d={geometry.areaPath} />
            </clipPath>
          </defs>

          <line
            x1={padX}
            y1={padTop + plotH * 0.5}
            x2={w - padX}
            y2={padTop + plotH * 0.5}
            strokeDasharray="2 4"
            style={{ stroke: "var(--bar-1)", opacity: 0.45 }}
            strokeWidth="1"
          />

          <path d={geometry.areaPath} fill={`url(#${uid}-wash)`} />
          <g clipPath={`url(#${uid}-clip)`} mask={`url(#${uid}-mask)`}>
            <rect x="0" y="0" width={w} height={h} fill={`url(#${uid}-dots)`} />
          </g>

          <path
            d={geometry.linePath}
            fill="none"
            style={{ stroke: colorVar }}
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {activeIndex !== null && (
            <line
              x1={focusXY.x}
              y1={padTop}
              x2={focusXY.x}
              y2={baselineY}
              strokeDasharray="2 3"
              style={{ stroke: "var(--fg-muted)", opacity: 0.55 }}
              strokeWidth="1"
            />
          )}

          <circle cx={focusXY.x} cy={focusXY.y} r="7" style={{ fill: colorVar, opacity: 0.22 }} />
          <circle cx={focusXY.x} cy={focusXY.y} r="3.2" style={{ fill: colorVar }} />
        </svg>
        <span className="pointer-events-none absolute right-0 top-0 font-mono text-[9px] text-fgMuted/80 tabular-nums">
          {formatValue(geometry.maxData)}
        </span>
      </div>

      <div className="mt-2 flex justify-between font-mono text-[10px] text-fgMuted tabular-nums">
        <span>{fmtShortDate(points[0].timestamp)}</span>
        <span>{fmtShortDate(points[midIdx].timestamp)}</span>
        <span>{fmtShortDate(points[points.length - 1].timestamp)}</span>
      </div>
    </div>
  );
}
