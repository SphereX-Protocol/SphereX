"use client";

import Link from "next/link";
import { Moon, Search, Sun, Wallet } from "lucide-react";
import { isAuthorizedAdmin } from "@/lib/appConfig";
import { useI18n } from "@/lib/i18n";
import { useSphereStore } from "@/lib/sphereStore";
import { shortAddr } from "@/lib/types";
import { BuilderAvatar } from "./BuilderAvatar";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { MobileNavDrawer } from "./MobileNavDrawer";
import { SphereXLogo } from "./SphereXLogo";
import { useWallet } from "./WalletContext";

export type AppTabId = "earn" | "portfolio" | "passport" | "builders" | "sponsor";

interface HeaderProps {
  theme: "dark" | "light";
  onToggleTheme: () => void;
  activeTab: AppTabId;
  onSelectTab: (tab: AppTabId) => void;
  onOpenSearch: () => void;
  networkOk?: boolean;
  blockNumber?: number;
}

export function Header({
  theme,
  onToggleTheme,
  activeTab,
  onSelectTab,
  onOpenSearch,
  networkOk,
  blockNumber,
}: HeaderProps) {
  const { address } = useWallet();
  const { t } = useI18n();
  const { opportunities, verificationClaims, getProfileByAddress } = useSphereStore();
  const profile = getProfileByAddress(address);
  const openCount = opportunities.filter((o) => o.status === "open").length;
  const pendingClaimsCount = isAuthorizedAdmin(address)
    ? verificationClaims.filter((c) => c.status === "pending").length
    : 0;

  const navItems: Array<{ id: AppTabId; label: string; badge?: number }> = [
    { id: "earn", label: t("nav.earn"), badge: openCount },
    { id: "passport", label: t("nav.passport") },
    { id: "builders", label: t("nav.builders") },
    { id: "sponsor", label: t("nav.sponsor"), badge: pendingClaimsCount > 0 ? pendingClaimsCount : undefined },
  ];

  return (
    <header className="sticky top-0 z-30 w-full bg-canvas/90 backdrop-blur-md">
      <div className="flex h-16 w-full items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-2 md:gap-6">
          <MobileNavDrawer
            activePath="/app"
            networkOk={networkOk}
            blockNumber={blockNumber}
            buttonClassName="md:hidden"
          />
          <Link href="/" className="flex shrink-0 items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cta text-ctaFg">
              <SphereXLogo className="h-5 w-5" />
            </div>
            <span className="text-[15px] font-semibold tracking-tight text-fg">SphereX</span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Primary navigation">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-[13px] font-medium transition ${
                    active ? "bg-surface text-fg" : "text-fgSecondary hover:text-fg"
                  }`}
                >
                  <span>{item.label}</span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="rounded-full bg-elevated px-1.5 py-0.5 font-mono text-[10px] leading-none text-fg">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
            <Link
              href="/learn"
              className="inline-flex h-9 items-center rounded-lg px-3.5 text-[13px] font-medium text-fgSecondary transition hover:text-fg"
            >
              {t("nav.learn")}
            </Link>
            <Link
              href="/docs"
              className="inline-flex h-9 items-center rounded-lg px-3.5 text-[13px] font-medium text-fgSecondary transition hover:text-fg"
            >
              {t("nav.docs")}
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <LanguageSwitcher className="hidden sm:block" />

          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="Search bounties and builders"
            title="Search (⌘K)"
            className="flex h-9 w-9 items-center justify-center rounded-lg bg-surface text-fgSecondary transition hover:bg-elevated hover:text-fg"
          >
            <Search className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            className="flex h-9 w-9 items-center justify-center rounded-lg bg-surface text-fgSecondary transition hover:bg-elevated hover:text-fg"
          >
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {address ? (
            <button
              type="button"
              onClick={() => onSelectTab("portfolio")}
              title="View your Portfolio"
              className={`inline-flex h-9 items-center gap-2 rounded-lg pl-1.5 pr-3 text-xs font-medium transition ${
                activeTab === "portfolio"
                  ? "bg-elevated text-fg"
                  : "bg-surface text-fg hover:bg-elevated"
              }`}
            >
              <BuilderAvatar
                seed={profile?.handle || address}
                avatarUri={profile?.avatarUri}
                size="sm"
              />
              <span className="hidden sm:inline">
                {profile ? `${profile.handle}.teiza` : shortAddr(address)}
              </span>
            </button>
          ) : (
            <Link
              href={`/signin?next=${encodeURIComponent(activeTab === "earn" ? "/app" : `/app?tab=${activeTab}`)}`}
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-cta px-4 text-xs font-semibold text-ctaFg transition hover:bg-ctaHover"
            >
              <Wallet className="h-3.5 w-3.5" />
              <span>{t("nav.signIn")}</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
