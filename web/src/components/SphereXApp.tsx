"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Award, ShieldCheck, Trophy, Users } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import type { TeizaNetworkStatus } from "@/lib/teiza";
import { BuildersTab } from "./BuildersTab";
import { CommandPalette } from "./CommandPalette";
import { EarnTab } from "./EarnTab";
import { Header, type AppTabId } from "./Header";
import { PassportTab } from "./PassportTab";
import { PortfolioTab } from "./PortfolioTab";
import { SponsorTab } from "./SponsorTab";
import { ToastStack, type ToastItem } from "./ToastBanner";
import { useTheme } from "./useTheme";

export function SphereXApp({ initialNetwork }: { initialNetwork: TeizaNetworkStatus | null }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { theme, toggleTheme } = useTheme();
  const { t } = useI18n();

  const initialTabParam = searchParams.get("tab") as AppTabId | null;

  const [activeTab, setActiveTab] = useState<AppTabId>(
    initialTabParam && ["earn", "portfolio", "passport", "builders", "sponsor"].includes(initialTabParam)
      ? initialTabParam
      : "earn"
  );
  const [searchOpen, setSearchOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    const t = searchParams.get("tab") as AppTabId | null;
    if (t && ["earn", "portfolio", "passport", "builders", "sponsor"].includes(t)) {
      setActiveTab(t);
    }
  }, [searchParams]);

  const pushToast = useCallback((message: string, tone: ToastItem["tone"] = "info") => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const mobileTabs: Array<{ id: AppTabId; label: string; icon: typeof Trophy }> = [
    { id: "earn", label: t("nav.earn"), icon: Trophy },
    { id: "passport", label: t("nav.passport"), icon: ShieldCheck },
    { id: "builders", label: t("nav.builders"), icon: Users },
    { id: "sponsor", label: t("nav.sponsor"), icon: Award },
  ];

  return (
    <div className="min-h-screen bg-canvas text-fg pb-20 md:pb-12">
      <Header
        theme={theme}
        onToggleTheme={toggleTheme}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenSearch={() => setSearchOpen(true)}
        networkOk={Boolean(initialNetwork?.ok)}
        blockNumber={initialNetwork?.blockNumber || undefined}
      />

      <main className="mx-auto max-w-[1280px] px-4 pt-5 sm:px-6 sm:pt-7">
        {activeTab === "earn" && <EarnTab />}
        {activeTab === "portfolio" && (
          <PortfolioTab
            onGoToPassport={() => setActiveTab("passport")}
            onToast={pushToast}
          />
        )}
        {activeTab === "passport" && <PassportTab onToast={pushToast} />}
        {activeTab === "builders" && <BuildersTab />}
        {activeTab === "sponsor" && <SponsorTab onToast={pushToast} />}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around bg-surface/95 px-2 pt-2 pb-safe backdrop-blur-md md:hidden">
        {mobileTabs.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`flex flex-1 flex-col items-center gap-1 rounded-xl py-1.5 text-[10px] font-medium transition ${
                active ? "text-fg" : "text-fgMuted"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </nav>

      <CommandPalette
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onSelectOpportunity={(id) => {
          router.push(`/earn/${id}`);
        }}
        onSelectBuilder={(handle) => {
          router.push(`/u/${handle}`);
        }}
      />

      <ToastStack
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  );
}
