"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Mail,
  Moon,
  ShieldCheck,
  Sun,
  Wallet,
} from "lucide-react";
import { IS_DEMO_MODE } from "@/lib/appConfig";
import { useI18n } from "@/lib/i18n";
import { TEIZA_DEVNET } from "@/lib/teiza";
import { BuilderAvatar } from "./BuilderAvatar";
import { DitherBackground } from "./DitherBackground";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { SphereXLogo } from "./SphereXLogo";
import { useTheme } from "./useTheme";
import { useWallet } from "./WalletContext";

const DEMO_PROFILES = [
  {
    handle: "amira",
    label: "Amira Rahman",
    tag: "Tier 2 · Engineer",
    address: "0x71C9F3A2D418B0E6F2014c9A5B72E8d1F492A301",
  },
  {
    handle: "nurul",
    label: "Nurul Aisyah",
    tag: "TVET DKM L4 · Designer",
    address: "0xD924E7a1B5c3F80261d4E9b7A3c5F1e8D2b4A680",
  },
  {
    handle: "hakim",
    label: "Hakim Salleh",
    tag: "TVET DLKM L5 · Security",
    address: "0xB301C82F4D9e7A6150b4C92E8f1D3a5B7c9E0246",
  },
];

function sanitizeNext(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return "/app";
  return raw;
}

export function SignInPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = sanitizeNext(searchParams.get("next"));

  const { theme, toggleTheme } = useTheme();
  const { t } = useI18n();
  const {
    wallets,
    address,
    busy,
    error,
    connectWallet,
    signInWithEmail,
    watchAddress,
  } = useWallet();

  const [mode, setMode] = useState<"email" | "wallet">("email");
  const [emailInput, setEmailInput] = useState("");
  const [challenge, setChallenge] = useState<string | null>(null);
  const [demoCode, setDemoCode] = useState<string | null>(null);
  const [codeInput, setCodeInput] = useState("");
  const [emailBusy, setEmailBusy] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);

  // If already signed in, jump smoothly straight into /app (or requested ?next=)
  useEffect(() => {
    if (address) {
      router.replace(nextPath);
    }
  }, [address, nextPath, router]);

  async function handleSendCode(e: React.FormEvent) {
    e.preventDefault();
    setEmailError(null);
    setEmailBusy(true);
    try {
      const res = await fetch("/api/auth/email", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "send-code", email: emailInput.trim() }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        challenge?: string;
        demoCode?: string;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.challenge) {
        setEmailError(json.error || "Could not send verification code.");
        return;
      }
      setChallenge(json.challenge);
      setDemoCode(json.demoCode ?? null);
      if (IS_DEMO_MODE && json.demoCode) setCodeInput(json.demoCode);
    } catch {
      setEmailError("Network error while sending code.");
    } finally {
      setEmailBusy(false);
    }
  }

  async function handleVerifyCode(e: React.FormEvent) {
    e.preventDefault();
    if (!challenge) return;
    setEmailError(null);
    setEmailBusy(true);
    try {
      const res = await fetch("/api/auth/email", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: "verify-code",
          email: emailInput.trim(),
          code: codeInput.trim(),
          challenge,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        address?: string;
        email?: string;
        verifiedAt?: string;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.address || !json.email) {
        setEmailError(json.error || "Invalid code. Please try again.");
        return;
      }
      signInWithEmail(json.address, json.email, json.verifiedAt || new Date().toISOString());
      router.replace(nextPath);
    } catch {
      setEmailError("Network error while verifying code.");
    } finally {
      setEmailBusy(false);
    }
  }

  async function handleWalletConnect(wallet?: (typeof wallets)[number]) {
    const ok = await connectWallet(wallet);
    if (ok) {
      router.replace(nextPath);
    }
  }

  function handleDemo(addr: string) {
    watchAddress(addr);
    router.replace(nextPath);
  }

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-clip bg-canvas text-fg">
      {/* Subtle monochrome Bayer dither backdrop */}
      <div className="pointer-events-none fixed inset-0 opacity-40">
        <DitherBackground variant="band" />
      </div>

      {/* Minimal full-width top bar */}
      <header className="relative z-20 flex h-16 w-full items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cta text-ctaFg">
            <SphereXLogo className="h-5 w-5" />
          </div>
          <span className="text-[15px] font-semibold tracking-tight text-fg">SphereX</span>
        </Link>

        <div className="flex items-center gap-2">
          <LanguageSwitcher />
          <Link
            href="/"
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-surface/85 px-3.5 text-xs font-medium text-fgSecondary backdrop-blur-sm transition hover:bg-elevated hover:text-fg"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {t("signin.backHome")}
          </Link>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-surface/85 text-fgSecondary backdrop-blur-sm transition hover:bg-elevated hover:text-fg"
          >
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* Centered Sign In Card */}
      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-10 sm:py-16">
        <div className="w-full max-w-[440px] rounded-3xl bg-surface/95 p-6 backdrop-blur-md sm:p-8">
          <div className="text-center">
            <SphereXLogo className="mx-auto h-10 w-10 text-fg" />
            <h1 className="mt-4 text-2xl font-semibold tracking-tight text-fg">
              {t("signin.title")}
            </h1>
            <p className="mt-1.5 text-xs leading-relaxed text-fgSecondary">
              {t("signin.subtitle")}
            </p>
          </div>

          {/* Method Switcher */}
          <div className="mt-6 grid grid-cols-2 gap-1.5 rounded-2xl bg-inset p-1">
            <button
              type="button"
              onClick={() => {
                setMode("email");
                setEmailError(null);
              }}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-medium transition ${
                mode === "email"
                  ? "bg-cta text-ctaFg"
                  : "text-fgSecondary hover:text-fg"
              }`}
            >
              <Mail className="h-3.5 w-3.5" />
              {t("signin.tabEmail")}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("wallet");
                setEmailError(null);
              }}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-medium transition ${
                mode === "wallet"
                  ? "bg-cta text-ctaFg"
                  : "text-fgSecondary hover:text-fg"
              }`}
            >
              <Wallet className="h-3.5 w-3.5" />
              {t("signin.tabWallet")}
            </button>
          </div>

          {/* EMAIL FLOW */}
          {mode === "email" && (
            <div className="mt-6">
              {!challenge ? (
                <form onSubmit={handleSendCode} className="space-y-3.5">
                  <div>
                    <label
                      htmlFor="sx-email"
                      className="mb-1.5 block text-[11px] font-medium text-fgSecondary"
                    >
                      {t("signin.emailLabel")}
                    </label>
                    <input
                      id="sx-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      placeholder="you@domain.com"
                      className="w-full rounded-xl bg-inset px-4 py-3 text-xs text-fg outline-none placeholder:text-fgMuted"
                    />
                  </div>

                  {emailError && (
                    <div
                      className="rounded-xl px-3.5 py-2.5 text-xs text-danger"
                      style={{ backgroundColor: "var(--danger-bg)" }}
                    >
                      {emailError}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={emailBusy}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-cta py-3 text-xs font-semibold text-ctaFg transition hover:bg-ctaHover disabled:opacity-50"
                  >
                    {emailBusy ? t("common.loading") : t("signin.sendCode")}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>

                  <p className="pt-1 text-center text-[11px] leading-relaxed text-fgMuted">
                    No crypto wallet required. You can link MetaMask or Rabby anytime inside
                    Account Settings.
                  </p>
                </form>
              ) : (
                <form onSubmit={handleVerifyCode} className="space-y-3.5">
                  <div className="rounded-2xl bg-inset p-3.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-medium text-fg">{emailInput}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setChallenge(null);
                          setCodeInput("");
                          setDemoCode(null);
                          setEmailError(null);
                        }}
                        className="shrink-0 text-[11px] text-fgSecondary underline hover:text-fg"
                      >
                        Change
                      </button>
                    </div>
                    {IS_DEMO_MODE && demoCode && (
                      <div className="mt-2 flex items-center justify-between gap-2 rounded-lg bg-surface px-3 py-2 text-[11px]">
                        <span className="text-fgMuted">Pilot preview code</span>
                        <span className="font-mono font-semibold tracking-widest text-success">
                          {demoCode}
                        </span>
                      </div>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="sx-otp"
                      className="mb-1.5 block text-[11px] font-medium text-fgSecondary"
                    >
                      6-digit verification code
                    </label>
                    <input
                      id="sx-otp"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      value={codeInput}
                      onChange={(e) => setCodeInput(e.target.value.replace(/\D/g, ""))}
                      placeholder="123456"
                      className="w-full rounded-xl bg-inset px-4 py-3 text-center font-mono text-base font-semibold tracking-[0.3em] text-fg outline-none placeholder:text-fgMuted"
                    />
                  </div>

                  {emailError && (
                    <div
                      className="rounded-xl px-3.5 py-2.5 text-xs text-danger"
                      style={{ backgroundColor: "var(--danger-bg)" }}
                    >
                      {emailError}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={emailBusy || codeInput.length !== 6}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-cta py-3 text-xs font-semibold text-ctaFg transition hover:bg-ctaHover disabled:opacity-50"
                  >
                    <Check className="h-3.5 w-3.5" />
                    {emailBusy ? t("common.loading") : t("signin.verifySignIn")}
                  </button>
                </form>
              )}
            </div>
          )}

          {/* WALLET FLOW */}
          {mode === "wallet" && (
            <div className="mt-6 space-y-2.5">
              {wallets.length > 0 ? (
                wallets.map((w) => (
                  <button
                    key={w.uuid}
                    type="button"
                    disabled={busy === "connect"}
                    onClick={() => handleWalletConnect(w)}
                    className="flex w-full items-center justify-between rounded-xl bg-inset px-4 py-3 text-xs font-medium text-fg transition hover:bg-elevated disabled:opacity-50"
                  >
                    <span className="flex items-center gap-3">
                      {w.icon ? (
                        <img src={w.icon} alt="" className="h-5 w-5 rounded-md" />
                      ) : (
                        <Wallet className="h-4 w-4 text-fgSecondary" />
                      )}
                      {w.name}
                    </span>
                    <span className="font-mono text-[10px] text-fgMuted">Detected</span>
                  </button>
                ))
              ) : (
                <button
                  type="button"
                  disabled={busy === "connect"}
                  onClick={() => handleWalletConnect()}
                  className="flex w-full items-center justify-between rounded-xl bg-cta px-4 py-3 text-xs font-semibold text-ctaFg transition hover:bg-ctaHover disabled:opacity-50"
                >
                  <span className="flex items-center gap-2.5">
                    <Wallet className="h-4 w-4" />
                    Connect Browser Wallet
                  </span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}

              {error && (
                <div
                  className="rounded-xl px-3.5 py-2.5 text-xs text-danger"
                  style={{ backgroundColor: "var(--danger-bg)" }}
                >
                  {error}
                </div>
              )}

              {IS_DEMO_MODE && (
              <div className="pt-3">
                <div className="mb-2 text-[10px] font-medium uppercase tracking-wider text-fgMuted">
                  {t("signin.demoTitle")}
                </div>
                <div className="space-y-1.5">
                  {DEMO_PROFILES.map((p) => (
                    <button
                      key={p.handle}
                      type="button"
                      onClick={() => handleDemo(p.address)}
                      className="flex w-full items-center justify-between rounded-xl bg-inset px-3.5 py-2.5 text-left transition hover:bg-elevated"
                    >
                      <span className="flex items-center gap-2.5">
                        <BuilderAvatar seed={p.handle} size="sm" />
                        <span>
                          <span className="block text-xs font-medium text-fg">
                            {p.handle}.teiza
                          </span>
                          <span className="block text-[10px] text-fgMuted">{p.tag}</span>
                        </span>
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 text-fgMuted" />
                    </button>
                  ))}
                </div>
              </div>
              )}
            </div>
          )}

          {/* Privacy Guarantee */}
          <div className="mt-6 flex items-center justify-center gap-1.5 text-[10px] text-fgMuted">
            <ShieldCheck className="h-3.5 w-3.5 text-success" />
            <span>Zero raw PII on-chain · TEIZA Devnet ({TEIZA_DEVNET.chainId})</span>
          </div>
        </div>
      </main>
    </div>
  );
}
