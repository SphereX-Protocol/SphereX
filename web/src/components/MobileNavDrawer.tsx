"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowRight,
  BookOpen,
  ExternalLink,
  GraduationCap,
  Home,
  Layers,
  Menu,
  Moon,
  Settings,
  Sun,
  Wallet,
  X,
} from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useSphereStore } from "@/lib/sphereStore";
import { TEIZA_DEVNET } from "@/lib/teiza";
import { shortAddr } from "@/lib/types";
import { BuilderAvatar } from "./BuilderAvatar";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { SphereXLogo } from "./SphereXLogo";
import { useTheme } from "./useTheme";
import { useWallet } from "./WalletContext";

interface MobileNavDrawerProps {
  activePath: "/" | "/app" | "/docs" | "/learn";
  networkOk?: boolean;
  blockNumber?: number;
  buttonClassName?: string;
}

export function MobileNavDrawer({
  activePath,
  networkOk,
  blockNumber,
  buttonClassName = "",
}: MobileNavDrawerProps) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const { address, email, isVerified, isWatchOnly, openModal } = useWallet();
  const { getProfileByAddress } = useSphereStore();
  const { theme, toggleTheme } = useTheme();
  const { t } = useI18n();
  const profile = getProfileByAddress(address);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const navItems: Array<{ href: "/" | "/app" | "/docs" | "/learn"; label: string; icon: typeof Home }> = [
    { href: "/", label: t("nav.overview"), icon: Home },
    { href: "/app", label: `${t("nav.earn")} & ${t("nav.portfolio")}`, icon: Layers },
    { href: "/learn", label: t("nav.learn"), icon: GraduationCap },
    { href: "/docs", label: t("nav.docs"), icon: BookOpen },
  ];

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open menu"
        className={`flex items-center justify-center rounded-xl bg-surface p-2 text-fgSecondary transition hover:bg-elevated hover:text-fg ${buttonClassName}`}
      >
        <Menu className="h-4 w-4" />
      </button>

      {open &&
        mounted &&
        createPortal(
          <div className="fixed inset-0 z-[100] flex justify-start" role="dialog" aria-modal="true">
            <button
              type="button"
              aria-label="Close menu backdrop"
              onClick={() => setOpen(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            />

            <div className="relative z-10 flex h-[100dvh] w-[84vw] max-w-[320px] flex-col overflow-y-auto bg-surface p-5 shadow-2xl">
              <div className="flex items-center justify-between">
                <Link href="/" onClick={() => setOpen(false)} className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cta text-ctaFg">
                    <SphereXLogo className="h-5 w-5" />
                  </div>
                  <span className="text-[15px] font-semibold tracking-tight text-fg">SphereX</span>
                </Link>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close menu"
                  className="rounded-xl bg-inset p-2 text-fgSecondary hover:bg-elevated hover:text-fg"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {address ? (
                <div className="mt-5 flex items-center gap-2 rounded-2xl bg-inset p-3">
                  <Link
                    href="/app?tab=portfolio"
                    onClick={() => setOpen(false)}
                    className="flex min-w-0 flex-1 items-center gap-3 rounded-xl p-1 transition hover:bg-elevated"
                  >
                    <BuilderAvatar
                      seed={profile?.handle || address}
                      avatarUri={profile?.avatarUri}
                      size="md"
                    />
                    <div className="min-w-0">
                      <div className="truncate text-xs font-medium text-fg">
                        {profile ? `${profile.handle}.teiza` : shortAddr(address)}
                      </div>
                      <div className="mt-0.5 text-[11px] text-fgMuted">
                        {email
                          ? `${t("wallet.emailSignIn")} · ${t("nav.portfolio")}`
                          : isVerified
                            ? `${t("wallet.verified")} · ${t("nav.portfolio")}`
                            : isWatchOnly
                              ? `${t("wallet.preview")} · ${t("nav.portfolio")}`
                              : t("nav.portfolio")}
                      </div>
                    </div>
                  </Link>
                  <button
                    type="button"
                    aria-label="Wallet and account settings"
                    title="Wallet & Account Settings"
                    onClick={() => {
                      setOpen(false);
                      openModal();
                    }}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface text-fgSecondary transition hover:bg-elevated hover:text-fg"
                  >
                    <Settings className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <Link
                  href="/signin"
                  onClick={() => setOpen(false)}
                  className="mt-5 flex w-full items-center justify-between rounded-2xl bg-inset px-4 py-3.5 text-left transition hover:bg-elevated"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-surface text-fg">
                      <Wallet className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="text-xs font-medium text-fg">{t("nav.signIn")}</div>
                      <div className="mt-0.5 text-[11px] text-fgMuted">{t("signin.tabEmail")} / {t("signin.tabWallet")}</div>
                    </div>
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 text-fgMuted" />
                </Link>
              )}

              <div className="mt-6 space-y-2">
                <div className="px-1 text-[10px] font-medium uppercase tracking-wider text-fgMuted">
                  Navigation
                </div>
                <nav className="space-y-1.5">
                  {navItems.map((item) => {
                    const Icon = item.icon;
                    const active = activePath === item.href;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setOpen(false)}
                        className={`flex items-center justify-between rounded-xl px-3.5 py-3 text-xs font-medium transition ${
                          active
                            ? "bg-cta text-ctaFg"
                            : "bg-inset text-fgSecondary hover:bg-elevated hover:text-fg"
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon className="h-4 w-4" />
                          {item.label}
                        </span>
                        {active && <span className="h-1.5 w-1.5 rounded-full bg-ctaFg" />}
                      </Link>
                    );
                  })}
                </nav>
              </div>

              <div className="mt-5 rounded-2xl bg-inset p-3.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-fgSecondary">
                    <span className={`h-1.5 w-1.5 rounded-full ${networkOk ? "bg-success" : "bg-fgMuted"}`} />
                    TEIZA Devnet
                  </span>
                  <span className="font-mono text-[11px] text-fg tabular-nums">
                    {blockNumber ? `#${blockNumber.toLocaleString()}` : "36854461"}
                  </span>
                </div>
              </div>

              <div className="mt-6 space-y-1.5">
                <div className="px-1 text-[10px] font-medium uppercase tracking-wider text-fgMuted">
                  Ecosystem
                </div>
                <a
                  href={TEIZA_DEVNET.docsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex w-full items-center justify-between rounded-xl bg-inset px-3.5 py-2.5 text-xs font-medium text-fgSecondary hover:bg-elevated hover:text-fg"
                >
                  <span>TEIZA GitBook</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
                <a
                  href={TEIZA_DEVNET.explorerUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex w-full items-center justify-between rounded-xl bg-inset px-3.5 py-2.5 text-xs font-medium text-fgSecondary hover:bg-elevated hover:text-fg"
                >
                  <span>Block Explorer</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>

              <div className="mt-5">
                <LanguageSwitcher compact />
              </div>

              <div className="mt-auto pt-5">
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="flex w-full items-center justify-between rounded-xl bg-inset px-3.5 py-3 text-xs font-medium text-fg hover:bg-elevated"
                >
                  <span className="flex items-center gap-2.5">
                    {theme === "dark" ? <Sun className="h-4 w-4 text-fgSecondary" /> : <Moon className="h-4 w-4 text-fgSecondary" />}
                    {theme === "dark" ? "Light Mode" : "Dark Mode"}
                  </span>
                  <span className="rounded-md bg-surface px-2 py-0.5 font-mono text-[10px] uppercase text-fgMuted">
                    {theme}
                  </span>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
