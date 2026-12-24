"use client";

import Link from "next/link";
import { Check, Download, ExternalLink, Printer, ShieldCheck, X } from "lucide-react";
import { shortAddr, shortCid, type Certificate } from "@/lib/types";
import { SphereXLogo } from "./SphereXLogo";

interface CertificateModalProps {
  cert: Certificate;
  onClose: () => void;
}

function buildQrModules(seed: string): boolean[][] {
  const size = 15;
  const grid: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));
  // Fixed corner finder squares for crisp authentic QR appearance
  const drawFinder = (ox: number, oy: number) => {
    for (let y = 0; y < 5; y++) {
      for (let x = 0; x < 5; x++) {
        const edge = x === 0 || y === 0 || x === 4 || y === 4;
        const core = x === 2 && y === 2;
        grid[oy + y][ox + x] = edge || core;
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(size - 5, 0);
  drawFinder(0, size - 5);

  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const inFinder =
        (x < 6 && y < 6) || (x >= size - 6 && y < 6) || (x < 6 && y >= size - 6);
      if (inFinder) continue;
      h = (Math.imul(h, 1664525) + 1013904223) >>> 0;
      grid[y][x] = (h & 1) === 1;
    }
  }
  return grid;
}

export function CertificateCard({ cert }: { cert: Certificate }) {
  const qr = buildQrModules(`${cert.certCode}|${cert.proofHash}|${cert.ipfsCid}`);
  const issueDate = new Date(cert.issuedAt).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  return (
    <div className="relative overflow-hidden rounded-3xl bg-canvas p-6 text-fg shadow-xl sm:p-10">
      {/* Subtle geometric dot matrix corner accent */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage: "radial-gradient(var(--fg-muted) 1px, transparent 1px)",
          backgroundSize: "18px 18px",
          maskImage: "radial-gradient(ellipse at top right, black 0%, transparent 58%)",
          WebkitMaskImage: "radial-gradient(ellipse at top right, black 0%, transparent 58%)",
        }}
      />

      <div className="relative z-10 flex flex-col justify-between gap-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cta text-ctaFg">
              <SphereXLogo className="h-6 w-6" />
            </div>
            <div>
              <div className="text-xs font-semibold tracking-tight text-fg">SphereX Protocol</div>
              <div className="font-mono text-[10px] uppercase tracking-wider text-fgMuted">
                TEIZA Sovereign Credential
              </div>
            </div>
          </div>

          <div className="flex flex-col items-end gap-1">
            <span
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-medium text-success"
              style={{ backgroundColor: "var(--success-bg)" }}
            >
              <ShieldCheck className="h-3 w-3" />
              ERC-5192 Verified
            </span>
            <span className="font-mono text-[10px] text-fgMuted">{cert.certCode}</span>
          </div>
        </div>

        <div className="space-y-2 py-2">
          <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-fgMuted">
            Certificate of {cert.category}
          </div>
          <h3 className="text-2xl font-semibold leading-tight tracking-tight text-fg sm:text-3xl">
            {cert.title}
          </h3>
          <p className="pt-2 text-xs text-fgMuted">Awarded to</p>
          <div className="flex flex-wrap items-baseline gap-2.5">
            <span className="text-xl font-semibold text-fg">{cert.recipientName}</span>
            <span className="font-mono text-xs text-success">{cert.recipientHandle}.teiza</span>
          </div>
          <p className="max-w-xl pt-2 text-xs leading-relaxed text-fgSecondary">
            {cert.description}
          </p>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-6 rounded-2xl bg-surface p-4 sm:p-5">
          <div className="grid gap-3 text-[11px] sm:grid-cols-2 sm:gap-x-8">
            <div>
              <div className="text-[9px] uppercase tracking-wider text-fgMuted">Issued By</div>
              <div className="mt-0.5 inline-flex items-center gap-1 font-semibold text-fg">
                {cert.issuerName}
                {cert.issuerVerified && <Check className="h-3 w-3 text-success" />}
              </div>
            </div>
            <div>
              <div className="text-[9px] uppercase tracking-wider text-fgMuted">Date Issued</div>
              <div className="mt-0.5 font-mono text-fgSecondary">{issueDate}</div>
            </div>
            <div>
              <div className="text-[9px] uppercase tracking-wider text-fgMuted">IPFS CIDv1</div>
              <div className="mt-0.5 font-mono text-fgSecondary">{shortCid(cert.ipfsCid)}</div>
            </div>
            <div>
              <div className="text-[9px] uppercase tracking-wider text-fgMuted">Proof Hash · Token</div>
              <div className="mt-0.5 font-mono text-fgSecondary">
                {shortAddr(cert.proofHash)} · #{cert.tokenId}
              </div>
            </div>
          </div>

          <div className="flex flex-col items-center gap-1">
            <svg
              viewBox="0 0 15 15"
              className="h-14 w-14 rounded-lg bg-fg p-1.5"
              aria-label={`Verification QR for ${cert.certCode}`}
            >
              {qr.map((row, y) =>
                row.map((on, x) =>
                  on ? (
                    <rect
                      key={`${x}-${y}`}
                      x={x}
                      y={y}
                      width={0.95}
                      height={0.95}
                      fill="var(--bg-canvas)"
                    />
                  ) : null
                )
              )}
            </svg>
            <span className="font-mono text-[8px] uppercase tracking-wider text-fgMuted">
              Verify
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function downloadCertificateSvg(cert: Certificate) {
  const esc = (s: string) =>
    s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const dateStr = new Date(cert.issuedAt).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="720" viewBox="0 0 1200 720">
  <rect width="1200" height="720" rx="36" fill="#09090b"/>
  <rect x="44" y="44" width="1112" height="632" rx="24" fill="#111113"/>
  <text x="92" y="122" fill="#fafafa" font-family="Inter,system-ui,sans-serif" font-size="22" font-weight="700">SphereX · TEIZA Sovereign Credential</text>
  <text x="1108" y="122" text-anchor="end" fill="#4ade80" font-family="monospace" font-size="16">ERC-5192 VERIFIED · ${esc(cert.certCode)}</text>
  <text x="92" y="218" fill="#71717a" font-family="monospace" font-size="16" letter-spacing="3">CERTIFICATE OF ${esc(cert.category.toUpperCase())}</text>
  <text x="92" y="286" fill="#fafafa" font-family="Inter,system-ui,sans-serif" font-size="44" font-weight="600">${esc(cert.title)}</text>
  <text x="92" y="362" fill="#71717a" font-family="Inter,system-ui,sans-serif" font-size="18">Awarded to</text>
  <text x="92" y="410" fill="#fafafa" font-family="Inter,system-ui,sans-serif" font-size="34" font-weight="600">${esc(cert.recipientName)}  </text>
  <text x="92" y="446" fill="#4ade80" font-family="monospace" font-size="18">${esc(cert.recipientDid)} · ${esc(cert.recipientHandle)}.teiza</text>
  <rect x="92" y="510" width="1016" height="114" rx="18" fill="#18181b"/>
  <text x="128" y="550" fill="#71717a" font-family="Inter,system-ui,sans-serif" font-size="13">ISSUED BY</text>
  <text x="128" y="582" fill="#fafafa" font-family="Inter,system-ui,sans-serif" font-size="20" font-weight="600">${esc(cert.issuerName)}</text>
  <text x="450" y="550" fill="#71717a" font-family="Inter,system-ui,sans-serif" font-size="13">DATE ISSUED</text>
  <text x="450" y="582" fill="#fafafa" font-family="monospace" font-size="18">${esc(dateStr)}</text>
  <text x="720" y="550" fill="#71717a" font-family="Inter,system-ui,sans-serif" font-size="13">IPFS CIDv1 &amp; TOKEN</text>
  <text x="720" y="582" fill="#a1a1aa" font-family="monospace" font-size="15">${esc(shortCid(cert.ipfsCid))} · #${cert.tokenId}</text>
</svg>`;
  const blob = new Blob([svg], { type: "image/svg+xml" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${cert.certCode}.svg`;
  a.click();
  URL.revokeObjectURL(url);
}

export function CertificateModal({ cert, onClose }: CertificateModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="max-h-[92dvh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-surface p-4 shadow-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 print:hidden">
          <span className="font-mono text-xs text-fgMuted">{cert.certCode}</span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => downloadCertificateSvg(cert)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-inset px-3 py-2 text-xs font-medium text-fg hover:bg-elevated"
            >
              <Download className="h-3.5 w-3.5" />
              SVG
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-inset px-3 py-2 text-xs font-medium text-fg hover:bg-elevated"
            >
              <Printer className="h-3.5 w-3.5" />
              Print / PDF
            </button>
            <Link
              href={`/verify/${cert.certCode}`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-cta px-3.5 py-2 text-xs font-medium text-ctaFg hover:bg-ctaHover"
            >
              Verify Link
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close certificate"
              className="rounded-xl bg-inset p-2 text-fgSecondary hover:text-fg"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <CertificateCard cert={cert} />
      </div>
    </div>
  );
}
