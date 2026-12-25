"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  Award,
  BookOpen,
  Check,
  ChevronDown,
  Code2,
  Copy,
  ExternalLink,
  FileCheck2,
  GraduationCap,
  HelpCircle,
  Moon,
  Plus,
  Rocket,
  ShieldCheck,
  Sparkles,
  Sun,
  Users,
  Wallet,
} from "lucide-react";
import { useSphereStore } from "@/lib/sphereStore";
import { TEIZA_DEVNET } from "@/lib/teiza";
import { shortAddr } from "@/lib/types";
import { BuilderAvatar } from "./BuilderAvatar";
import { MobileNavDrawer } from "./MobileNavDrawer";
import { SphereXLogo } from "./SphereXLogo";
import { useTheme } from "./useTheme";
import { useWallet } from "./WalletContext";

interface DocSectionItem {
  id: string;
  label: string;
  group: "Beginner Guide" | "How SphereX Works" | "Developers & FAQ";
}

const DOC_SECTIONS: DocSectionItem[] = [
  { id: "start-here", label: "Start Here (5 Min)", group: "Beginner Guide" },
  { id: "wallet-setup", label: "Wallet & TEIZA Devnet", group: "Beginner Guide" },
  { id: "for-builders", label: "Builders, KOLs & Creators", group: "Beginner Guide" },
  { id: "portfolio-certs", label: "Portfolio & Certificates", group: "How SphereX Works" },
  { id: "identity-tiers", label: "Identity Tiers (SSDID)", group: "How SphereX Works" },
  { id: "jualah-escrow", label: "Zero-Yield Ju'alah", group: "How SphereX Works" },
  { id: "for-sponsors", label: "Sponsor & Hackathon Guide", group: "How SphereX Works" },
  { id: "developers", label: "Contracts & CLI", group: "Developers & FAQ" },
  { id: "faq", label: "Beginner FAQ", group: "Developers & FAQ" },
];

const DOC_GROUPS: DocSectionItem["group"][] = [
  "Beginner Guide",
  "How SphereX Works",
  "Developers & FAQ",
];

const BUILDER_ROLES = [
  {
    role: "Engineer",
    desc: "Smart contracts, zkEVM apps, SDKs, APIs, and frontend dashboards.",
  },
  {
    role: "Designer",
    desc: "Product UI/UX, brand kits, Figma prototypes, and hackathon pitch decks.",
  },
  {
    role: "Security",
    desc: "Foundry invariant reviews, bug hunting, and smart contract audits.",
  },
  {
    role: "KOL",
    desc: "Educational threads, videos, ecosystem explainers, and launch campaigns.",
  },
  {
    role: "Content & Research",
    desc: "Technical deep dives, market reports, tutorials, and documentation.",
  },
  {
    role: "Community & Growth",
    desc: "Campus workshops, regional meetups, Discord/Telegram moderation, and quests.",
  },
  {
    role: "Shariah & Legal",
    desc: "Ju'alah compliance memos, regulatory checklists, and policy reviews.",
  },
  {
    role: "BD & Ops",
    desc: "Partner onboarding, sponsor coordination, and corridor event logistics.",
  },
];

const FAQS = [
  {
    q: "Do I need to know how to code to use SphereX?",
    a: "Not at all. SphereX welcomes all 8 builder categories — including Designers, KOLs, Writers & Researchers, Community & Growth leads, Shariah & Legal reviewers, and BD & Ops contributors. Every open listing clearly tags the skills needed.",
  },
  {
    q: "Can I try SphereX without installing a crypto wallet or buying tokens?",
    a: "Yes. Click Connect in the top bar and pick Demo / Watch Mode to preview a real builder profile right away. When you are ready to submit work or claim a .teiza handle on-chain, switch to a browser wallet like MetaMask or Rabby on TEIZA Devnet.",
  },
  {
    q: "Do I have to upload my IC or passport onto the blockchain?",
    a: "No. Raw personal documents never touch the blockchain. Tier 0 listings are completely open with zero KYC. For Tier 1 or Tier 2 consortium opportunities, trusted issuers only record a keccak256 commitment hash (0 bytes of raw PII on-chain).",
  },
  {
    q: "Where is my portfolio and how do I open my account settings?",
    a: "Once connected, click your wallet / PFP pill in the top-right navbar to jump straight to your Portfolio. To switch wallets, sign in with SIWE, or disconnect, click the Settings gear icon on your user card inside Portfolio, Passport, or the mobile menu.",
  },
  {
    q: "What is an ERC-5192 Soulbound badge or certificate?",
    a: "It is a permanently locked on-chain credential tied to your .teiza identity. Nobody can buy, sell, or transfer it — so when a sponsor or employer checks your /verify/[certId] link, they know you genuinely earned it.",
  },
  {
    q: "What does Zero-Yield Ju'alah escrow mean?",
    a: "In Islamic commercial law, Ju'alah is a reward-for-deliverable promise — just like a bounty or hackathon prize. Locked sponsor funds sit in strict isolation with 0% DeFi yield or staking, making them compliant for Shariah-certified assets like MYRC and institutional teams.",
  },
  {
    q: "How do Malaysian TVET certificates (SKM / DKM / DLKM) work on SphereX?",
    a: "TVET graduates can add their JPK, MQA, or MTUN skills certification (SKM 1–3, DKM L4, or DLKM L5) from the Passport tab. Certificate serial numbers are hashed locally with keccak256 (0 bytes raw PII on-chain), pinned as a verifiable W3C credential to IPFS, displayed as a TVET badge on your profile and directory card, and earn a Reputation Score boost (+50 to +100). Accredited issuers can also mint verified TVET certificates directly from the Sponsor Console.",
  },
  {
    q: "Where are my avatar, project metadata, and submissions stored?",
    a: "Profile manifests, uploaded avatars, shipped project metadata, and endorsements are pinned to IPFS with content-addressed CIDv1 links, while your .teiza handle, tier commitment, Soulbound credentials, and payout receipts live on TEIZA.",
  },
];

const FOUNDRY_SNIPPET = `cd contracts
forge test -vv
forge script script/DeploySphereX.s.sol:DeploySphereX \\
  --rpc-url https://rpc.devnet.teiza.com \\
  --broadcast`;

const LEARN_TRACKS = [
  {
    slug: "teiza-101",
    title: "Web3 & TEIZA 101",
    level: "Beginner · 15 min",
    desc: "Wallets, gas, L2 NEXA vs L3 SOVRA, and claiming your first .teiza identity.",
  },
  {
    slug: "solidity-zkevm",
    title: "Solidity & zkEVM Lab",
    level: "Intermediate · 35 min",
    desc: "Deploy & verify a Foundry contract on TEIZA Devnet (Chain 36854461).",
  },
  {
    slug: "shariah-jualah-myrc",
    title: "Shariah Ju'alah & MYRC",
    level: "All Levels · 20 min",
    desc: "Zero-yield escrow basics, selective disclosure, and institutional audits.",
  },
  {
    slug: "kol-growth",
    title: "Ecosystem KOL & Growth",
    level: "Beginner · 20 min",
    desc: "How to write winning bounty threads, research briefs, and community campaigns.",
  },
];

const API_ROUTES = [
  { method: "GET", path: "/api/network", desc: "Live TEIZA Devnet block height & RPC latency." },
  { method: "POST", path: "/api/account/verify", desc: "SIWE wallet signature verification." },
  { method: "POST", path: "/api/ipfs/pin", desc: "Pin JSON manifests & metadata to CIDv1 IPFS." },
  { method: "POST", path: "/api/ipfs/file", desc: "Upload PFP avatars & binary assets to IPFS." },
  { method: "GET", path: "/api/ipfs/[cid]", desc: "Resolve pinned IPFS content & manifests." },
];

type EthereumProvider = {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
};

export function DocsPage() {
  const { theme, toggleTheme } = useTheme();
  const { address, isVerified, openModal } = useWallet();
  const { getProfileByAddress } = useSphereStore();
  const profile = getProfileByAddress(address);

  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [walletNotice, setWalletNotice] = useState<{
    tone: "success" | "info" | "error";
    text: string;
  } | null>(null);
  const [addingChain, setAddingChain] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [activeSection, setActiveSection] = useState<string>("start-here");

  const copyText = (key: string, value: string) => {
    if (typeof navigator === "undefined" || !navigator.clipboard) return;
    navigator.clipboard.writeText(value).catch(() => {});
    setCopiedKey(key);
    window.setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? null : prev));
    }, 1800);
  };

  const addTeizaToWallet = async () => {
    setWalletNotice(null);
    const eth = (window as unknown as { ethereum?: EthereumProvider }).ethereum;
    if (!eth) {
      setWalletNotice({
        tone: "info",
        text: "No browser wallet detected. Install MetaMask or Rabby, or use Demo / Watch Mode inside the Connect modal.",
      });
      return;
    }

    setAddingChain(true);
    try {
      await eth.request({
        method: "wallet_addEthereumChain",
        params: [
          {
            chainId: `0x${TEIZA_DEVNET.chainId.toString(16)}`,
            chainName: TEIZA_DEVNET.name,
            rpcUrls: [TEIZA_DEVNET.rpcUrl],
            nativeCurrency: {
              name: "TEIZA Test Token",
              symbol: "TTT",
              decimals: 18,
            },
            blockExplorerUrls: [TEIZA_DEVNET.explorerUrl],
          },
        ],
      });
      setWalletNotice({
        tone: "success",
        text: `TEIZA Devnet (${TEIZA_DEVNET.chainId}) has been added to your wallet.`,
      });
    } catch (err: unknown) {
      const msg =
        err && typeof err === "object" && "message" in err
          ? String((err as { message?: unknown }).message)
          : "Request was cancelled.";
      setWalletNotice({
        tone: "error",
        text: `Could not add network: ${msg}`,
      });
    } finally {
      setAddingChain(false);
    }
  };

  const jumpTo = (id: string) => {
    setActiveSection(id);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div className="min-h-screen overflow-x-clip bg-canvas text-fg">
      {/* Full-Width Sticky Top Navbar */}
      <header className="sticky top-0 z-30 w-full bg-canvas/85 backdrop-blur-md">
        <div className="flex h-16 w-full items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <MobileNavDrawer activePath="/docs" buttonClassName="md:hidden" />
            <Link href="/" className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cta text-ctaFg">
                <SphereXLogo className="h-5 w-5" />
              </div>
              <span className="text-[15px] font-semibold tracking-tight text-fg">SphereX</span>
            </Link>
            <span className="rounded-md bg-surface px-2 py-0.5 font-mono text-[10px] font-medium text-fgMuted">
              / Docs
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/app"
              className="hidden rounded-xl px-3 py-2 text-xs font-medium text-fgSecondary transition hover:bg-surface hover:text-fg sm:inline-flex"
            >
              Earn
            </Link>
            <Link
              href="/learn"
              className="hidden rounded-xl px-3 py-2 text-xs font-medium text-fgSecondary transition hover:bg-surface hover:text-fg sm:inline-flex"
            >
              Learn
            </Link>
            <Link
              href="/earn/opp-my-tj-hack"
              className="hidden rounded-xl px-3 py-2 text-xs font-medium text-fgSecondary transition hover:bg-surface hover:text-fg sm:inline-flex"
            >
              Hackathon
            </Link>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-surface text-fgSecondary transition hover:bg-elevated hover:text-fg"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {address ? (
              <Link
                href="/app?tab=portfolio"
                title="Open your Portfolio"
                className="hidden h-9 items-center gap-2 rounded-full bg-surface pl-1.5 pr-3 text-xs font-medium text-fg transition hover:bg-elevated sm:inline-flex"
              >
                <BuilderAvatar
                  seed={profile?.handle || address}
                  avatarUri={profile?.avatarUri}
                  size="sm"
                />
                <span>{profile ? `${profile.handle}.teiza` : shortAddr(address)}</span>
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isVerified ? "bg-success" : "bg-fgSecondary"
                  }`}
                />
              </Link>
            ) : (
              <button
                type="button"
                onClick={openModal}
                className="hidden h-9 items-center gap-1.5 rounded-full bg-surface px-3.5 text-xs font-medium text-fg transition hover:bg-elevated sm:inline-flex"
              >
                <Wallet className="h-3.5 w-3.5 text-fgMuted" />
                Connect
              </button>
            )}

            <Link
              href="/app"
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-cta px-4 text-xs font-semibold text-ctaFg transition hover:bg-ctaHover"
            >
              Open App
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Mobile Sticky Horizontal Chapter Bar */}
      <nav
        aria-label="Documentation chapters"
        className="sticky top-16 z-20 flex flex-nowrap items-center gap-1.5 overflow-x-auto no-scrollbar bg-canvas/90 px-4 py-2.5 backdrop-blur-md lg:hidden"
      >
        {DOC_SECTIONS.map((sec) => {
          const active = activeSection === sec.id;
          return (
            <button
              key={sec.id}
              type="button"
              onClick={() => jumpTo(sec.id)}
              className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-medium transition ${
                active
                  ? "bg-cta text-ctaFg"
                  : "bg-surface text-fgSecondary hover:bg-elevated hover:text-fg"
              }`}
            >
              {sec.label}
            </button>
          );
        })}
      </nav>

      <div className="mx-auto max-w-[1280px] px-4 pb-24 pt-6 sm:px-6 lg:grid lg:grid-cols-12 lg:gap-10 lg:px-8 lg:pt-10">
        {/* Desktop Sticky Sidebar TOC */}
        <aside className="hidden lg:col-span-3 lg:block">
          <div className="sticky top-24 space-y-6">
            <div className="rounded-2xl bg-surface p-4">
              {DOC_GROUPS.map((group, gIdx) => (
                <div key={group} className={gIdx > 0 ? "mt-5" : ""}>
                  <div className="px-2.5 text-[10px] font-semibold uppercase tracking-wider text-fgMuted">
                    {group}
                  </div>
                  <div className="mt-2 space-y-0.5">
                    {DOC_SECTIONS.filter((s) => s.group === group).map((sec) => {
                      const active = activeSection === sec.id;
                      return (
                        <button
                          key={sec.id}
                          type="button"
                          onClick={() => jumpTo(sec.id)}
                          className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs font-medium transition ${
                            active
                              ? "bg-inset text-fg"
                              : "text-fgSecondary hover:bg-inset/60 hover:text-fg"
                          }`}
                        >
                          <span>{sec.label}</span>
                          {active && <span className="h-1.5 w-1.5 rounded-full bg-success" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-2 rounded-2xl bg-surface p-4">
              <div className="text-xs font-semibold text-fg">Ready to try it?</div>
              <p className="text-[11px] leading-relaxed text-fgMuted">
                Browse open bounties or claim your free .teiza handle on TEIZA Devnet.
              </p>
              <Link
                href="/app"
                className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl bg-cta py-2.5 text-xs font-semibold text-ctaFg transition hover:bg-ctaHover"
              >
                Explore Bounties
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/app?tab=passport"
                className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-inset py-2.5 text-xs font-medium text-fg transition hover:bg-elevated"
              >
                Claim .teiza Passport
              </Link>
            </div>
          </div>
        </aside>

        {/* Main Documentation Content */}
        <main className="space-y-10 lg:col-span-9">
          {/* Intro Hero + Role Shortcuts */}
          <section className="space-y-6">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1 font-mono text-[10px] font-medium uppercase tracking-wider text-fgSecondary">
                <BookOpen className="h-3 w-3" />
                Beginner Guide &amp; Protocol Specs
              </span>
              <h1 className="mt-4 text-3xl font-semibold leading-tight tracking-[-0.03em] text-fg sm:text-5xl">
                SphereX Guide — From Zero to Verified on TEIZA
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-fgSecondary sm:text-base">
                New to Web3, bounties, or TEIZA? This guide walks you step by step in plain English
                — from setting up your wallet and claiming your{" "}
                <span className="font-medium text-fg">.teiza</span> passport to earning rewards and
                launching compliant hackathons.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <button
                type="button"
                onClick={() => jumpTo("start-here")}
                className="rounded-2xl bg-surface p-5 text-left transition hover:bg-elevated"
              >
                <Rocket className="h-5 w-5 text-fg" />
                <div className="mt-3 text-sm font-semibold text-fg">I&apos;m New / Builder</div>
                <p className="mt-1 text-xs leading-relaxed text-fgMuted">
                  5-minute quickstart: wallet, passport, first submission.
                </p>
              </button>
              <button
                type="button"
                onClick={() => jumpTo("for-builders")}
                className="rounded-2xl bg-surface p-5 text-left transition hover:bg-elevated"
              >
                <Users className="h-5 w-5 text-fg" />
                <div className="mt-3 text-sm font-semibold text-fg">KOL, Designer &amp; Reviewer</div>
                <p className="mt-1 text-xs leading-relaxed text-fgMuted">
                  All 8 non-dev &amp; technical tracks you can earn from.
                </p>
              </button>
              <button
                type="button"
                onClick={() => jumpTo("for-sponsors")}
                className="rounded-2xl bg-surface p-5 text-left transition hover:bg-elevated"
              >
                <Award className="h-5 w-5 text-fg" />
                <div className="mt-3 text-sm font-semibold text-fg">Sponsor / Organizer</div>
                <p className="mt-1 text-xs leading-relaxed text-fgMuted">
                  Fund zero-yield Ju&apos;alah pools &amp; export AuditReceipts.
                </p>
              </button>
            </div>
          </section>

          {/* 1. Start Here (5 Minutes) */}
          <section id="start-here" className="scroll-mt-28 rounded-3xl bg-surface p-6 sm:p-8">
            <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-fgMuted">
              <span>Beginner Guide</span>
              <span>·</span>
              <span>~5 Minutes</span>
            </div>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-fg">
              Start Here in 5 Minutes
            </h2>
            <p className="mt-1.5 text-sm text-fgSecondary">
              Follow these four steps to go from first visit to a verified on-chain builder profile.
            </p>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {[
                {
                  num: "01",
                  title: "Connect or Preview a Wallet",
                  desc: "Click Connect in the top bar. Don't have a wallet yet? Pick Demo / Watch Mode to explore everything risk-free.",
                  cta: "Open Wallet Menu",
                  action: "wallet" as const,
                },
                {
                  num: "02",
                  title: "Claim Your .teiza Passport",
                  desc: "Pick a clean handle mapped to did:teiza:<name>. Add a bio, skills, category, and optional IPFS avatar.",
                  cta: "Go to Passport",
                  href: "/app?tab=passport",
                },
                {
                  num: "03",
                  title: "Pick an Opportunity & Submit",
                  desc: "Filter open bounties, hackathons, or grants by role, asset (MYRC/TEIZA/USDC), and tier. Submit your link + proof.",
                  cta: "Browse Earn Feed",
                  href: "/app",
                },
                {
                  num: "04",
                  title: "Get Paid & Grow Your Resume",
                  desc: "Winners receive escrowed funds plus a locked ERC-5192 badge and verifiable certificate on their public /u/[handle] page.",
                  cta: "See Top Builders",
                  href: "/app?tab=builders",
                },
              ].map((step) => (
                <div
                  key={step.num}
                  className="flex flex-col justify-between rounded-2xl bg-inset p-5"
                >
                  <div>
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-surface font-mono text-[11px] font-semibold text-fg">
                      {step.num}
                    </span>
                    <h3 className="mt-3.5 text-sm font-semibold text-fg">{step.title}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-fgSecondary">{step.desc}</p>
                  </div>
                  <div className="mt-4">
                    {step.action === "wallet" ? (
                      <button
                        type="button"
                        onClick={openModal}
                        className="inline-flex items-center gap-1 text-xs font-medium text-fg transition hover:text-success"
                      >
                        {step.cta}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    ) : (
                      <Link
                        href={step.href!}
                        className="inline-flex items-center gap-1 text-xs font-medium text-fg transition hover:text-success"
                      >
                        {step.cta}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* 2. Wallet & TEIZA Devnet Setup */}
          <section id="wallet-setup" className="scroll-mt-28 rounded-3xl bg-surface p-6 sm:p-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
              <div>
                <h2 className="text-2xl font-semibold tracking-tight text-fg">
                  Wallet &amp; TEIZA Devnet Setup
                </h2>
                <p className="mt-1.5 max-w-xl text-sm text-fgSecondary">
                  Add TEIZA Devnet to MetaMask or Rabby in one click, or copy the RPC details below.
                  No wallet installed? Use <strong className="text-fg">Demo / Watch Mode</strong>{" "}
                  inside the Connect modal.
                </p>
              </div>
              <button
                type="button"
                onClick={addTeizaToWallet}
                disabled={addingChain}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-cta px-5 py-2.5 text-xs font-semibold text-ctaFg transition hover:bg-ctaHover disabled:opacity-60"
              >
                <Plus className="h-3.5 w-3.5" />
                {addingChain ? "Adding..." : "Add TEIZA Devnet to Wallet"}
              </button>
            </div>

            {walletNotice && (
              <div
                className={`mt-4 rounded-2xl px-4 py-3 text-xs font-medium ${
                  walletNotice.tone === "success"
                    ? "text-success"
                    : walletNotice.tone === "error"
                      ? "text-danger"
                      : "bg-inset text-fgSecondary"
                }`}
                style={
                  walletNotice.tone === "success"
                    ? { backgroundColor: "var(--success-bg)" }
                    : walletNotice.tone === "error"
                      ? { backgroundColor: "var(--danger-bg)" }
                      : undefined
                }
              >
                {walletNotice.text}
              </div>
            )}

            <div className="mt-5 grid gap-3 font-mono text-xs sm:grid-cols-2 lg:grid-cols-3">
              {[
                { key: "chainId", label: "Chain ID", value: String(TEIZA_DEVNET.chainId) },
                { key: "currency", label: "Native Currency", value: "TTT" },
                { key: "rpc", label: "RPC Endpoint", value: TEIZA_DEVNET.rpcUrl },
              ].map((item) => (
                <div
                  key={item.key}
                  className="flex items-center justify-between gap-2 rounded-xl bg-inset p-4"
                >
                  <div className="min-w-0">
                    <div className="font-sans text-[10px] uppercase tracking-wider text-fgMuted">
                      {item.label}
                    </div>
                    <div className="mt-1 truncate text-sm font-semibold text-fg">{item.value}</div>
                  </div>
                  <button
                    type="button"
                    aria-label={`Copy ${item.label}`}
                    onClick={() => copyText(item.key, item.value)}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface text-fgSecondary transition hover:bg-elevated hover:text-fg"
                  >
                    {copiedKey === item.key ? (
                      <Check className="h-3.5 w-3.5 text-success" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              ))}
            </div>

            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <a
                href={TEIZA_DEVNET.explorerUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between rounded-xl bg-inset p-4 text-xs transition hover:bg-elevated"
              >
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-fgMuted">
                    Block Explorer (Blockscout)
                  </div>
                  <div className="mt-1 font-mono text-sm text-fg">explorer.devnet.teiza.com</div>
                </div>
                <ExternalLink className="h-4 w-4 text-fgMuted" />
              </a>
              <a
                href={TEIZA_DEVNET.docsUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between rounded-xl bg-inset p-4 text-xs transition hover:bg-elevated"
              >
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-fgMuted">
                    Official TEIZA GitBook
                  </div>
                  <div className="mt-1 font-mono text-sm text-fg">teiza.gitbook.io/teiza</div>
                </div>
                <ExternalLink className="h-4 w-4 text-fgMuted" />
              </a>
            </div>
          </section>

          {/* 3. Builders, KOLs & Creators */}
          <section id="for-builders" className="scroll-mt-28 rounded-3xl bg-surface p-6 sm:p-8">
            <h2 className="text-2xl font-semibold tracking-tight text-fg">
              Guide for Builders, KOLs &amp; Creators
            </h2>
            <p className="mt-1.5 text-sm text-fgSecondary">
              SphereX is not only for developers. Every role across the TEIZA corridor can build a
              verifiable track record and earn from escrowed pools.
            </p>

            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {BUILDER_ROLES.map((r) => (
                <div key={r.role} className="rounded-2xl bg-inset p-4">
                  <div className="text-xs font-semibold text-fg">{r.role}</div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-fgMuted">{r.desc}</p>
                </div>
              ))}
            </div>

            <div className="mt-6 rounded-2xl bg-inset p-5">
              <div className="text-xs font-semibold text-fg">
                4-Point Checklist for a Winning Submission
              </div>
              <ul className="mt-3 grid gap-2.5 text-xs text-fgSecondary sm:grid-cols-2">
                {[
                  "Include a live demo link, Figma file, thread URL, or GitHub repo.",
                  "Attach a short summary explaining what problem your work solves.",
                  "Match the exact hackathon track or bounty deliverables before submitting.",
                  "Claim your .teiza handle first so your Proof-of-Work badge lands cleanly.",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* 4. Portfolio, Achievements & Certificates */}
          <section id="portfolio-certs" className="scroll-mt-28 rounded-3xl bg-surface p-6 sm:p-8">
            <h2 className="text-2xl font-semibold tracking-tight text-fg">
              Portfolio, Achievements &amp; Verifiable Certificates
            </h2>
            <p className="mt-1.5 text-sm text-fgSecondary">
              Click your connected wallet / PFP pill in the top bar anytime to open your Portfolio.
              Need to manage your wallet, sign SIWE, or disconnect? Tap the Settings gear icon on
              your user card.
            </p>

            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl bg-inset p-5">
                <Sparkles className="h-4 w-4 text-fg" />
                <h3 className="mt-3 text-sm font-semibold text-fg">Reputation Score (0–1000)</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-fgMuted">
                  Calculated from completed bounties, verified tier, shipped projects, certificates,
                  and auto-unlocking achievements.
                </p>
              </div>
              <div className="rounded-2xl bg-inset p-5">
                <FileCheck2 className="h-4 w-4 text-fg" />
                <h3 className="mt-3 text-sm font-semibold text-fg">Shareable Certificates</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-fgMuted">
                  Download crisp SVG/PDF certificates and share public{" "}
                  <code className="text-fg">/verify/[certId]</code> verification links with
                  employers.
                </p>
              </div>
              <div className="rounded-2xl bg-inset p-5">
                <ShieldCheck className="h-4 w-4 text-fg" />
                <h3 className="mt-3 text-sm font-semibold text-fg">IPFS + Hire Me</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-fgMuted">
                  Pin your PFP, projects, and endorsements to CIDv1 IPFS, and accept direct private
                  Ju&apos;alah requests from sponsors.
                </p>
              </div>
            </div>
          </section>

          {/* 5. Identity Tiers (SSDID) */}
          <section id="identity-tiers" className="scroll-mt-28 rounded-3xl bg-surface p-6 sm:p-8">
            <h2 className="text-2xl font-semibold tracking-tight text-fg">
              Identity Tiers (SSDID Selective Disclosure)
            </h2>
            <p className="mt-1.5 text-sm text-fgSecondary">
              Start open with zero friction, then unlock regulated consortium opportunities only if
              you need them. Raw identity documents are <strong className="text-fg">never</strong>{" "}
              stored on-chain.
            </p>

            <div className="mt-5 grid gap-3 md:grid-cols-3">
              {[
                {
                  tier: "Tier 0 · Open",
                  net: "TEIZA NEXA (L2)",
                  pii: "0 bytes on-chain",
                  desc: "Anyone with a wallet or .teiza handle. Join open bounties, KOL quests, and public hackathons immediately.",
                },
                {
                  tier: "Tier 1 · Verified",
                  net: "SSDID Attested",
                  pii: "bytes32 hash only",
                  desc: "Attested by an ecosystem partner (e.g., IT Park Dushanbe or university chapter) for trusted builder pools.",
                  accent: true,
                },
                {
                  tier: "Tier 2 · SOVRA Ready",
                  net: "TEIZA SOVRA (L3)",
                  pii: "bytes32 hash only",
                  desc: "Consortium-level selective disclosure for banks, MYRC/MyDAC enterprise pilots, and regulated RFPs.",
                },
              ].map((t) => (
                <div key={t.tier} className="rounded-2xl bg-inset p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-fg">{t.tier}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 font-mono text-[9px] font-medium ${
                        t.accent ? "text-success" : "bg-surface text-fgMuted"
                      }`}
                      style={t.accent ? { backgroundColor: "var(--success-bg)" } : undefined}
                    >
                      {t.net}
                    </span>
                  </div>
                  <div className="mt-3 font-mono text-[11px] text-success">PII: {t.pii}</div>
                  <p className="mt-2 text-xs leading-relaxed text-fgSecondary">{t.desc}</p>
                </div>
              ))}
            </div>
          </section>

          {/* 6. Zero-Yield Ju'alah Escrow */}
          <section id="jualah-escrow" className="scroll-mt-28 rounded-3xl bg-surface p-6 sm:p-8">
            <h2 className="text-2xl font-semibold tracking-tight text-fg">
              How Zero-Yield Ju&apos;alah Escrow Works
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-fgSecondary">
              In Islamic commercial jurisprudence, <strong className="text-fg">Ju&apos;alah</strong>{" "}
              is a reward-for-deliverable promise — a natural match for bounties and hackathons.
              Locked pools earn strictly zero speculative yield, fitting Shariah-certified assets
              like <strong className="text-fg">MYRC</strong>, <strong className="text-fg">MyDAC</strong>,
              and institutional procurement rules.
            </p>

            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { step: "1", title: "Sponsor Locks Pool", desc: "Funds enter SphereXBountyEscrow in MYRC, TEIZA, or USDC." },
                { step: "2", title: "0% Yield Isolation", desc: "Strictly segregated balance — no staking or DeFi lending." },
                { step: "3", title: "Deliverable Verified", desc: "Sponsor reviews submitted links & IPFS proofs." },
                { step: "4", title: "Atomic Settlement", desc: "Payout + Soulbound badge + AuditReceipt in one tx." },
              ].map((s) => (
                <div key={s.step} className="rounded-2xl bg-inset p-4">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-surface font-mono text-[10px] font-semibold text-fg">
                      {s.step}
                    </span>
                    <span className="text-xs font-semibold text-fg">{s.title}</span>
                  </div>
                  <p className="mt-2 text-[11px] leading-relaxed text-fgMuted">{s.desc}</p>
                </div>
              ))}
            </div>
          </section>

          {/* 7. Sponsor & Hackathon Guide */}
          <section id="for-sponsors" className="scroll-mt-28 rounded-3xl bg-surface p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-semibold tracking-tight text-fg">
                  Sponsor &amp; Hackathon Organizer Guide
                </h2>
                <p className="mt-1.5 text-sm text-fgSecondary">
                  Launch a bounty, grant, or multi-track hackathon directly from the Sponsor tab in
                  under two minutes.
                </p>
              </div>
              <Link
                href="/app?tab=sponsor"
                className="inline-flex items-center gap-1.5 rounded-full bg-cta px-5 py-2.5 text-xs font-semibold text-ctaFg transition hover:bg-ctaHover"
              >
                Open Sponsor Console
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <ol className="mt-5 grid gap-3 text-xs sm:grid-cols-2">
              {[
                {
                  title: "Configure Pool & Asset",
                  desc: "Choose Bounty, Hackathon, or Grant, set MYRC, TEIZA, or USDC budget, and define 1st / 2nd / 3rd prize splits.",
                },
                {
                  title: "Choose Access Tier",
                  desc: "Pick Tier 0 for open global talent, or Tier 1 / Tier 2 to restrict submissions to SSDID-attested builders.",
                },
                {
                  title: "Award Winners Atomically",
                  desc: "Review submissions, select winners, and settle rewards + mint ERC-5192 credentials in one transaction.",
                },
                {
                  title: "Export Audit Receipts",
                  desc: "Download structured CSV or JSON AuditReceipt logs for finance, legal, and Shariah compliance teams.",
                },
              ].map((item, idx) => (
                <li key={item.title} className="rounded-2xl bg-inset p-4">
                  <div className="font-semibold text-fg">
                    {idx + 1}. {item.title}
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-fgMuted">{item.desc}</p>
                </li>
              ))}
            </ol>
          </section>

          {/* 8. Developers: Contracts, APIs & CLI */}
          <section id="developers" className="scroll-mt-28 space-y-5">
            <div className="flex items-center gap-2">
              <Code2 className="h-5 w-5 text-fg" />
              <h2 className="text-2xl font-semibold tracking-tight text-fg">
                Smart Contracts, APIs &amp; Foundry CLI
              </h2>
            </div>

            <div className="grid gap-3 md:grid-cols-3">
              <div className="rounded-2xl bg-surface p-5">
                <div className="font-mono text-xs font-semibold text-fg">SphereXIdentity.sol</div>
                <p className="mt-2 text-xs leading-relaxed text-fgSecondary">
                  Registers unique <code className="text-fg">.teiza</code> handles mapped to{" "}
                  <code className="text-fg">did:teiza:&lt;handle&gt;</code>, anchors IPFS PFPs via{" "}
                  <code className="text-fg">setAvatar()</code> and projects via{" "}
                  <code className="text-fg">addProject()</code>, and records{" "}
                  <code className="text-fg">bytes32</code> SSDID commitments.
                </p>
              </div>
              <div className="rounded-2xl bg-surface p-5">
                <div className="font-mono text-xs font-semibold text-fg">SphereXCredentials.sol</div>
                <p className="mt-2 text-xs leading-relaxed text-fgSecondary">
                  ERC-5192 (<code className="text-fg">0xb45a3c0e</code>) Soulbound credentials for
                  bounties, hackathons, grants, achievements, and certificates. Transfers revert
                  with <code className="text-fg">SoulboundTransferDisabled()</code>.
                </p>
              </div>
              <div className="rounded-2xl bg-surface p-5">
                <div className="font-mono text-xs font-semibold text-fg">SphereXBountyEscrow.sol</div>
                <p className="mt-2 text-xs leading-relaxed text-fgSecondary">
                  Strictly zero-yield (<code className="text-fg">isZeroYield = true</code>) Ju&apos;alah
                  escrow supporting native TEIZA and ERC-20 MYRC/USDC with atomic payouts and{" "}
                  <code className="text-fg">AuditReceipt</code> events.
                </p>
              </div>
            </div>

            <div className="rounded-3xl bg-surface p-6 sm:p-7">
              <h3 className="text-sm font-semibold text-fg">Key Web App API Routes</h3>
              <div className="mt-3 space-y-2">
                {API_ROUTES.map((r) => (
                  <div
                    key={r.path}
                    className="flex flex-col gap-1 rounded-xl bg-inset px-4 py-2.5 text-xs sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                  >
                    <div className="flex items-center gap-2 font-mono">
                      <span className="rounded bg-surface px-1.5 py-0.5 text-[10px] font-semibold text-success">
                        {r.method}
                      </span>
                      <span className="text-fg">{r.path}</span>
                    </div>
                    <span className="text-[11px] text-fgMuted">{r.desc}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-3xl bg-surface p-6 sm:p-7">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-fg">Test &amp; Deploy with Foundry</h3>
                <button
                  type="button"
                  onClick={() => copyText("foundry", FOUNDRY_SNIPPET)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-inset px-3 py-1.5 text-[11px] font-medium text-fgSecondary transition hover:bg-elevated hover:text-fg"
                >
                  {copiedKey === "foundry" ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-success" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy
                    </>
                  )}
                </button>
              </div>
              <pre className="mt-3 overflow-x-auto rounded-2xl bg-code p-4 text-xs text-fgSecondary">
                <code>{FOUNDRY_SNIPPET}</code>
              </pre>
            </div>
          </section>

          {/* 9. Interactive Beginner FAQ Accordion */}
          <section id="faq" className="scroll-mt-28 rounded-3xl bg-surface p-6 sm:p-8">
            <div className="flex items-center gap-2">
              <HelpCircle className="h-5 w-5 text-fg" />
              <h2 className="text-2xl font-semibold tracking-tight text-fg">Beginner FAQ</h2>
            </div>

            <div className="mt-5 space-y-2.5">
              {FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q} className="overflow-hidden rounded-2xl bg-inset">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-xs font-semibold text-fg transition hover:bg-elevated sm:text-sm"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-fgMuted transition-transform duration-200 ${
                          isOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-4 text-xs leading-relaxed text-fgSecondary">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* SphereX Learn Live Card */}
          <section className="rounded-3xl bg-surface p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-inset text-fg">
                  <GraduationCap className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-fg">SphereX Learn</h2>
                  <p className="text-xs text-fgMuted">
                    Guided interactive tracks awarding Soulbound completion certificates.
                  </p>
                </div>
              </div>
              <Link
                href="/learn"
                className="inline-flex items-center gap-1.5 rounded-full bg-cta px-4 py-2 text-xs font-semibold text-ctaFg transition hover:bg-ctaHover"
              >
                Open SphereX Learn
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {LEARN_TRACKS.map((track) => (
                <Link
                  key={track.slug}
                  href={`/learn/${track.slug}`}
                  className="rounded-2xl bg-inset p-4 transition hover:bg-elevated"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-success" />
                    <span className="font-mono text-[10px] text-fgMuted">{track.level}</span>
                  </div>
                  <div className="mt-2.5 text-xs font-semibold text-fg">{track.title}</div>
                  <p className="mt-1 text-[11px] leading-relaxed text-fgMuted">{track.desc}</p>
                </Link>
              ))}
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
