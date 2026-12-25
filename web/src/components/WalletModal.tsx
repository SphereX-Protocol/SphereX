"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Check,
  Copy,
  ExternalLink,
  Eye,
  KeyRound,
  LogOut,
  Mail,
  RefreshCw,
  ShieldCheck,
  Wallet,
  X,
} from "lucide-react";
import { IS_DEMO_MODE } from "@/lib/appConfig";
import { useI18n } from "@/lib/i18n";
import { TEIZA_DEVNET } from "@/lib/teiza";
import { useSphereStore } from "@/lib/sphereStore";
import { TIER_META, shortAddr } from "@/lib/types";
import { useWallet } from "./WalletContext";

const DEMO_PROFILES = [
  { label: "amira.teiza", sub: "Tier 2 SOVRA · Solidity", address: "0x71C9F3A2D418B0E6F2014c9A5B72E8d1F492A301" },
  { label: "nurul.teiza", sub: "TVET DKM (L4) · Designer", address: "0xD924E7a1B5c3F80261d4E9b7A3c5F1e8D2b4A680" },
  { label: "hakim.teiza", sub: "TVET DLKM (L5) · Security", address: "0xB301C82F4D9e7A6150b4C92E8f1D3a5B7c9E0246" },
  { label: "farrukh.teiza", sub: "Tier 1 SSDID · IT Park TJ", address: "0x48E2B91C67A0D3F5219e8B4C7D0a2F3E91827364" },
];

export function WalletModal() {
  const {
    wallets,
    address,
    email,
    chainId,
    walletName,
    isWatchOnly,
    isVerified,
    account,
    accountLoading,
    error,
    busy,
    modalOpen,
    closeModal,
    connectWallet,
    watchAddress,
    disconnect,
    switchToTeiza,
    refreshAccount,
    verifySession,
  } = useWallet();
  const { getProfileByAddress } = useSphereStore();
  const { t } = useI18n();

  const [watchInput, setWatchInput] = useState("");
  const [copied, setCopied] = useState(false);

  if (!modalOpen) return null;

  const profile = getProfileByAddress(address);
  const onTeiza = chainId === TEIZA_DEVNET.chainId;
  const isEmailAccount = Boolean(email);

  function copyAddress() {
    if (!address) return;
    navigator.clipboard?.writeText(address).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm md:items-center md:p-4"
      onClick={closeModal}
    >
      <div
        className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-surface p-5 shadow-2xl pb-safe sm:p-6 md:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-fg">
              {address ? t("wallet.accountTitle") : t("wallet.connectTitle")}
            </h2>
            <p className="text-[11px] text-fgMuted">
              {address
                ? isEmailAccount
                  ? `${email} · Embedded TEIZA Account`
                  : `${walletName ?? "Wallet"} · TEIZA Devnet (36854461)`
                : "Sign in with email, browser wallet, or preview a builder"}
            </p>
          </div>
          <button
            onClick={closeModal}
            aria-label="Close account modal"
            className="rounded-xl bg-inset p-2 text-fgSecondary transition hover:bg-elevated hover:text-fg"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {error && (
          <div
            className="mb-4 rounded-xl px-3.5 py-2.5 text-xs text-danger"
            style={{ backgroundColor: "var(--danger-bg)" }}
          >
            {error}
          </div>
        )}

        {!address ? (
          <div className="space-y-5">
            <Link
              href="/signin"
              onClick={closeModal}
              className="flex w-full items-center justify-between rounded-2xl bg-cta px-4 py-3.5 text-sm font-medium text-ctaFg transition hover:bg-ctaHover"
            >
              <span className="flex items-center gap-2.5">
                <Mail className="h-4 w-4" />
                {t("wallet.signInEmail")}
              </span>
              <span className="font-mono text-[10px] opacity-80">{t("wallet.noWalletNeeded")}</span>
            </Link>

            <div className="space-y-2">
              {wallets.length > 0 ? (
                wallets.map((w) => (
                  <button
                    key={w.uuid}
                    onClick={() => connectWallet(w)}
                    disabled={busy === "connect"}
                    className="flex w-full items-center justify-between rounded-2xl bg-inset px-4 py-3.5 text-left transition hover:bg-elevated disabled:opacity-50"
                  >
                    <div className="flex items-center gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={w.icon} alt={w.name} className="h-7 w-7 rounded-lg object-contain" />
                      <span className="text-sm font-medium text-fg">{w.name}</span>
                    </div>
                    <span className="rounded-full bg-surface px-2.5 py-0.5 font-mono text-[10px] text-fgSecondary">
                      Detected
                    </span>
                  </button>
                ))
              ) : (
                <button
                  onClick={() => connectWallet()}
                  disabled={busy === "connect"}
                  className="flex w-full items-center justify-between rounded-2xl bg-inset px-4 py-3.5 text-sm font-medium text-fg transition hover:bg-elevated disabled:opacity-50"
                >
                  <span className="flex items-center gap-2.5">
                    <Wallet className="h-4 w-4 text-fgMuted" />
                    {t("wallet.browserWallet")}
                  </span>
                  <span className="font-mono text-[10px] text-fgMuted">Connect</span>
                </button>
              )}
            </div>

            <div className="space-y-3 rounded-2xl bg-inset p-4">
              <div className="flex items-center gap-2 text-xs font-medium text-fg">
                <Eye className="h-3.5 w-3.5 text-fgMuted" />
                {t("wallet.inspectTitle")}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="0x..."
                  value={watchInput}
                  onChange={(e) => setWatchInput(e.target.value)}
                  className="min-w-0 flex-1 rounded-xl bg-surface px-3 py-2.5 font-mono text-xs text-fg outline-none placeholder:text-fgMuted"
                />
                <button
                  onClick={() => watchAddress(watchInput)}
                  className="rounded-xl bg-cta px-4 py-2.5 text-xs font-medium text-ctaFg transition hover:bg-ctaHover"
                >
                  {t("wallet.inspectBtn")}
                </button>
              </div>
              {IS_DEMO_MODE && (
              <div className="grid grid-cols-2 gap-2 pt-1">
                {DEMO_PROFILES.map((d) => (
                  <button
                    key={d.label}
                    onClick={() => watchAddress(d.address)}
                    className="rounded-xl bg-surface px-3 py-2 text-left transition hover:bg-elevated"
                  >
                    <div className="text-xs font-medium text-fg">{d.label}</div>
                    <div className="text-[10px] text-fgMuted">{d.sub}</div>
                  </button>
                ))}
              </div>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3 rounded-2xl bg-inset p-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-fg">
                    {profile ? `${profile.handle}.teiza` : shortAddr(address)}
                  </span>
                  <button
                    onClick={copyAddress}
                    className="text-fgMuted transition hover:text-fg"
                    aria-label="Copy address"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
                  </button>
                  <a
                    href={`${TEIZA_DEVNET.explorerUrl}/address/${address}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-fgMuted transition hover:text-fg"
                    aria-label="View on TEIZA Explorer"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                  <span className="font-mono text-[10px] text-fgMuted">{shortAddr(address)}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono text-[9px] font-medium uppercase tracking-wider ${
                      isVerified || isEmailAccount ? "text-success" : "bg-elevated text-fgSecondary"
                    }`}
                    style={
                      isVerified || isEmailAccount
                        ? { backgroundColor: "var(--success-bg)" }
                        : undefined
                    }
                  >
                    {isWatchOnly
                      ? t("wallet.preview")
                      : isEmailAccount
                        ? `${t("wallet.emailSignIn")} · ${t("wallet.verified")}`
                        : isVerified
                          ? t("wallet.verified")
                          : t("wallet.connected")}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => refreshAccount()}
                  disabled={accountLoading}
                  aria-label="Refresh balances"
                  className="rounded-xl bg-surface p-2 text-fgSecondary transition hover:bg-elevated hover:text-fg disabled:opacity-40"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${accountLoading ? "animate-spin" : ""}`} />
                </button>
                <button
                  onClick={() => {
                    disconnect();
                    closeModal();
                  }}
                  aria-label="Sign out"
                  title="Sign Out"
                  className="rounded-xl bg-surface p-2 text-fgSecondary transition hover:bg-elevated hover:text-danger"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {!isWatchOnly && !isEmailAccount && (
              <button
                onClick={switchToTeiza}
                disabled={busy === "network" || onTeiza}
                className={`flex w-full items-center justify-between rounded-xl px-4 py-2.5 text-xs font-medium transition ${
                  onTeiza
                    ? "bg-inset text-success"
                    : "bg-cta text-ctaFg hover:bg-ctaHover disabled:opacity-50"
                }`}
              >
                <span>{onTeiza ? t("wallet.connectedTeiza") : t("wallet.switchTeiza")}</span>
                <span className="font-mono text-[10px] opacity-80">
                  {busy === "network" ? "Switching…" : "36854461"}
                </span>
              </button>
            )}

            <div className="space-y-2.5 rounded-2xl bg-inset p-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium uppercase tracking-wider text-fgMuted">
                  {t("wallet.devnetState")}
                </span>
                <span className="font-mono text-[10px] text-fgMuted">
                  {accountLoading ? "Syncing…" : account?.ok ? "Live RPC" : "Offline"}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 font-mono text-xs tabular-nums">
                <div className="rounded-xl bg-surface p-3">
                  <div className="font-sans text-[10px] text-fgMuted">TTT Balance</div>
                  <div className="mt-1 font-medium text-fg">
                    {account ? `${account.balanceFormatted} TTT` : "—"}
                  </div>
                </div>
                <div className="rounded-xl bg-surface p-3">
                  <div className="font-sans text-[10px] text-fgMuted">Devnet Txs</div>
                  <div className="mt-1 font-medium text-fg">
                    {account ? account.recentTxCount : "—"}
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-2 rounded-2xl bg-inset p-4">
              <div className="text-[11px] font-medium uppercase tracking-wider text-fgMuted">
                {t("wallet.readinessTitle")}
              </div>

              <div className="flex items-center justify-between gap-2 rounded-xl bg-surface px-3.5 py-2.5 text-xs">
                {isEmailAccount ? (
                  <>
                    <div className="flex min-w-0 items-center gap-2">
                      <Mail className="h-3.5 w-3.5 shrink-0 text-success" />
                      <span className="truncate text-fg">{t("wallet.emailSignIn")} ({email})</span>
                    </div>
                    <span className="shrink-0 font-mono text-[10px] font-medium text-success">
                      {t("wallet.verified")}
                    </span>
                  </>
                ) : (
                  <>
                    <div className="flex items-center gap-2">
                      <KeyRound className={`h-3.5 w-3.5 ${isVerified ? "text-success" : "text-fgMuted"}`} />
                      <span className="text-fg">{t("wallet.walletSiwe")}</span>
                    </div>
                    {isVerified ? (
                      <span className="font-mono text-[10px] font-medium text-success">{t("wallet.verified")}</span>
                    ) : !isWatchOnly ? (
                      <button
                        onClick={verifySession}
                        disabled={busy === "siwe"}
                        className="rounded-lg bg-cta px-2.5 py-1 text-[10px] font-medium text-ctaFg transition hover:bg-ctaHover disabled:opacity-50"
                      >
                        {busy === "siwe" ? t("common.loading") : t("nav.signIn")}
                      </button>
                    ) : (
                      <span className="font-mono text-[10px] text-fgMuted">{t("wallet.preview")}</span>
                    )}
                  </>
                )}
              </div>

              <div className="flex items-center justify-between gap-2 rounded-xl bg-surface px-3.5 py-2.5 text-xs">
                <div className="flex items-center gap-2">
                  <ShieldCheck className={`h-3.5 w-3.5 ${profile && profile.tier > 0 ? "text-success" : "text-fgMuted"}`} />
                  <span className="text-fg">{t("wallet.ssdidTier")}</span>
                </div>
                <span className={`font-mono text-[10px] font-medium ${profile && profile.tier > 0 ? "text-success" : "text-fgSecondary"}`}>
                  {profile ? TIER_META[profile.tier].short : "Unregistered"}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
