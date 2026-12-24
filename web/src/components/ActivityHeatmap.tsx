"use client";

import { useMemo, useState } from "react";

export function ActivityHeatmap({ days }: { days: number[] }) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const padded = useMemo(() => {
    const arr = days.slice(-112);
    while (arr.length < 112) arr.unshift(0);
    return arr;
  }, [days]);

  const activeDays = useMemo(() => padded.filter((v) => v > 0).length, [padded]);
  const totalActions = useMemo(() => padded.reduce((a, b) => a + b, 0), [padded]);

  // Organize into 16 columns x 7 rows
  const weeks = useMemo(() => {
    const out: number[][] = [];
    for (let w = 0; w < 16; w++) {
      out.push(padded.slice(w * 7, w * 7 + 7));
    }
    return out;
  }, [padded]);

  return (
    <div className="rounded-3xl bg-surface p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-fg">On-Chain Activity Heatmap</h2>
          <p className="text-xs text-fgMuted">
            {hoverIdx !== null
              ? `Day ${hoverIdx + 1}: ${padded[hoverIdx]} verified action${padded[hoverIdx] === 1 ? "" : "s"}`
              : `${activeDays} active days · ${totalActions} TEIZA actions in last 16 weeks`}
          </p>
        </div>
        <div className="flex items-center gap-1.5 text-[10px] text-fgMuted">
          <span>Less</span>
          {[0, 1, 2, 3, 4].map((lvl) => (
            <span
              key={lvl}
              className="h-2.5 w-2.5 rounded-[3px]"
              style={{
                backgroundColor:
                  lvl === 0
                    ? "var(--bg-inset)"
                    : lvl === 1
                      ? "rgba(74, 222, 128, 0.25)"
                      : lvl === 2
                        ? "rgba(74, 222, 128, 0.45)"
                        : lvl === 3
                          ? "rgba(74, 222, 128, 0.7)"
                          : "var(--success)",
              }}
            />
          ))}
          <span>More</span>
        </div>
      </div>

      <div className="mt-5 overflow-x-auto pb-1">
        <div className="inline-flex gap-1.5">
          {weeks.map((week, wIdx) => (
            <div key={wIdx} className="flex flex-col gap-1.5">
              {week.map((lvl, dIdx) => {
                const flatIdx = wIdx * 7 + dIdx;
                return (
                  <button
                    key={flatIdx}
                    type="button"
                    aria-label={`Day ${flatIdx + 1}: ${lvl} actions`}
                    onMouseEnter={() => setHoverIdx(flatIdx)}
                    onMouseLeave={() => setHoverIdx(null)}
                    className="h-3.5 w-3.5 rounded-[4px] transition-transform hover:scale-125 sm:h-4 sm:w-4"
                    style={{
                      backgroundColor:
                        lvl === 0
                          ? "var(--bg-inset)"
                          : lvl === 1
                            ? "rgba(74, 222, 128, 0.25)"
                            : lvl === 2
                              ? "rgba(74, 222, 128, 0.45)"
                              : lvl === 3
                                ? "rgba(74, 222, 128, 0.7)"
                                : "var(--success)",
                    }}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
