"use client";

import Link from "next/link";
import { ArrowLeft, CheckCircle2, Download, ExternalLink, Moon, Printer, Sun } from "lucide-react";
import { useSphereStore } from "@/lib/sphereStore";
import { TEIZA_DEVNET } from "@/lib/teiza";
import { CertificateCard, downloadCertificateSvg } from "./CertificateModal";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { SphereXLogo } from "./SphereXLogo";
import { useTheme } from "./useTheme";

export function VerifyCertificatePage({ certId }: { certId: string }) {
  const { theme, toggleTheme } = useTheme();
  const { getCertificateById } = useSphereStore();
  const cert = getCertificateById(certId);

  return (
    <div className="min-h-screen bg-canvas text-fg">
      <header className="sticky top-0 z-30 w-full bg-canvas/85 backdrop-blur-md print:hidden">
        <div className="flex h-16 w-full items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cta text-ctaFg">
              <SphereXLogo className="h-5 w-5" />
            </div>
            <span className="text-[15px] font-semibold tracking-tight text-fg">SphereX</span>
          </Link>
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <Link
              href="/app?tab=portfolio"
              className="inline-flex items-center gap-1.5 rounded-xl bg-surface px-3 py-2 text-xs font-medium text-fgSecondary hover:bg-elevated hover:text-fg"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Portfolio
            </Link>
            <button
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="rounded-xl bg-surface p-2 text-fgSecondary hover:bg-elevated hover:text-fg"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[980px] space-y-6 px-4 pb-20 pt-8 sm:px-6">
        {!cert ? (
          <div className="rounded-3xl bg-surface p-16 text-center">
            <h1 className="text-xl font-semibold text-fg">Certificate Not Found</h1>
            <p className="mt-2 font-mono text-xs text-fgMuted">{certId}</p>
            <p className="mt-3 text-xs text-fgSecondary">
              No verified SphereX certificate matches this code on TEIZA Devnet.
            </p>
            <Link
              href="/app?tab=builders"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-cta px-5 py-2.5 text-xs font-medium text-ctaFg hover:bg-ctaHover"
            >
              Browse Verified Builders
            </Link>
          </div>
        ) : (
          <>
            {/* Verification Status Banner */}
            <section className="flex flex-col justify-between gap-4 rounded-3xl bg-surface p-5 sm:flex-row sm:items-center sm:p-6 print:hidden">
              <div className="flex items-center gap-3.5">
                <div
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-success"
                  style={{ backgroundColor: "var(--success-bg)" }}
                >
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <div>
                  <h1 className="text-base font-semibold text-fg">
                    Cryptographically Verified Credential
                  </h1>
                  <p className="mt-0.5 font-mono text-[11px] text-fgMuted">
                    {cert.certCode} · ERC-5192 Token #{cert.tokenId} · Permanently Locked
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => downloadCertificateSvg(cert)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-inset px-3.5 py-2 text-xs font-medium text-fg hover:bg-elevated"
                >
                  <Download className="h-3.5 w-3.5" />
                  SVG
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-cta px-4 py-2 text-xs font-medium text-ctaFg hover:bg-ctaHover"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Print / PDF
                </button>
              </div>
            </section>

            {/* Visual Printable Certificate */}
            <CertificateCard cert={cert} />

            {/* Cryptographic Audit Metadata */}
            <section className="rounded-3xl bg-surface p-6 print:hidden">
              <h2 className="text-sm font-semibold text-fg">Audit &amp; Provenance Metadata</h2>
              <div className="mt-4 grid gap-3 font-mono text-xs sm:grid-cols-2">
                <div className="rounded-xl bg-inset p-3.5">
                  <div className="font-sans text-[10px] uppercase text-fgMuted">Recipient</div>
                  <Link
                    href={`/u/${cert.recipientHandle}`}
                    className="mt-1 inline-flex items-center gap-1 font-sans text-xs font-semibold text-success hover:underline"
                  >
                    {cert.recipientName} ({cert.recipientHandle}.teiza)
                    <ExternalLink className="h-3 w-3" />
                  </Link>
                </div>
                <div className="rounded-xl bg-inset p-3.5">
                  <div className="font-sans text-[10px] uppercase text-fgMuted">Issuer Seal</div>
                  <div className="mt-1 font-sans text-xs font-semibold text-fg">
                    {cert.issuerName}
                  </div>
                </div>
                <div className="rounded-xl bg-inset p-3.5 sm:col-span-2">
                  <div className="font-sans text-[10px] uppercase text-fgMuted">IPFS Content Identifier</div>
                  <div className="mt-1 break-all text-[11px] text-fgSecondary">
                    ipfs://{cert.ipfsCid}
                  </div>
                </div>
                <div className="rounded-xl bg-inset p-3.5 sm:col-span-2">
                  <div className="font-sans text-[10px] uppercase text-fgMuted">Keccak256 Proof Hash</div>
                  <div className="mt-1 break-all text-[11px] text-fgSecondary">{cert.proofHash}</div>
                </div>
              </div>
              <div className="mt-4 text-right">
                <a
                  href={`${TEIZA_DEVNET.explorerUrl}/address/${cert.recipientAddress}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-fgSecondary hover:text-fg"
                >
                  Inspect Recipient on TEIZA Explorer
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
