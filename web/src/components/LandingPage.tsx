"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  Award,
  Clock,
  Moon,
  Sun,
  Trophy,
} from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { TEIZA_DEVNET, type TeizaNetworkStatus } from "@/lib/teiza";
import { useSphereStore } from "@/lib/sphereStore";
import {
  daysUntil,
  fmtCompactUsd,
  fmtNumber,
  shortAddr,
} from "@/lib/types";
import { BuilderAvatar } from "./BuilderAvatar";
import { DitherBackground } from "./DitherBackground";
import {
  CorridorWorldMap,
  HUBS,
  HoloProductionCard,
} from "./LandingVisuals";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { MobileNavDrawer } from "./MobileNavDrawer";
import { SphereXLogo } from "./SphereXLogo";
import { useTheme } from "./useTheme";
import { useWallet } from "./WalletContext";

interface Testimonial {
  quote: string;
  name: string;
  meta: string;
  handle?: string;
}

interface EcosystemPartner {
  name: string;
  href: string;
  darkSrc: string;
  lightSrc: string;
  heightClass: string;
  monoMode: "solid" | "grayscale";
}

const ECOSYSTEM_PARTNERS: EcosystemPartner[] = [
  {
    name: "TEIZA",
    href: "https://www.teiza.com",
    darkSrc: "/images/partners/teiza-white.svg",
    lightSrc: "/images/partners/teiza-white.svg",
    heightClass: "h-7 sm:h-8",
    monoMode: "solid",
  },
  {
    name: "BLOX",
    href: "https://www.blox.my",
    darkSrc: "/images/partners/blox.svg",
    lightSrc: "/images/partners/blox.svg",
    heightClass: "h-7 sm:h-8",
    monoMode: "solid",
  },
  {
    name: "MyDAC",
    href: "https://www.mydac.org.my",
    darkSrc: "/images/partners/mydac.svg",
    lightSrc: "/images/partners/mydac.svg",
    heightClass: "h-6 sm:h-7",
    monoMode: "solid",
  },
  {
    name: "TVET Malaysia",
    href: "https://www.tvet.gov.my",
    darkSrc: "/images/partners/tvet-my-dark.png",
    lightSrc: "/images/partners/tvet-my.png",
    heightClass: "h-10 sm:h-11",
    monoMode: "grayscale",
  },
];

const TESTIMONIALS_ROW_1: Testimonial[] = [
  {
    quote:
      "Claiming amira.teiza gave our team one verifiable Proof-of-Work link across every MYRC bounty and consortium audit, with zero raw KYC documents touching the chain.",
    name: "Amira Rahman",
    meta: "@amira · Engineer",
    handle: "amira",
  },
  {
    quote:
      "Zero-yield Ju'alah escrow finally makes Web3 bounties procurement-friendly for Shariah-governed institutions across Malaysia and the Gulf.",
    name: "Ustaz Tariq Mansor",
    meta: "@tariq · Shariah & Legal",
    handle: "tariq",
  },
  {
    quote:
      "We ran our Dushanbe to KL developer track on SphereX and exported clean AuditReceipt JSON files for finance minutes after judging closed.",
    name: "IT Park Dushanbe",
    meta: "Corridor Hackathon Sponsor",
  },
  {
    quote:
      "Every ERC-5192 badge and certificate I earn lands straight on my public resume. Clients verify my Solidity deployments in one click.",
    name: "Farrukh Karimov",
    meta: "@farrukh · Engineer",
    handle: "farrukh",
  },
  {
    quote:
      "Deterministic under-3-second payouts in MYRC plus Soulbound credentials cut our contributor onboarding time from weeks to an afternoon.",
    name: "BLOX Digital",
    meta: "MYRC Ecosystem Partner",
  },
  {
    quote:
      "SphereX actually treats KOLs, researchers, designers, and community leads as first-class sovereign builders alongside smart contract engineers.",
    name: "Zara Lim",
    meta: "@zara · Marketing & KOL",
    handle: "zara",
  },
];

const TESTIMONIALS_ROW_2: Testimonial[] = [
  {
    quote:
      "Our consortium only opens Tier 2 RFPs to builders with verified SSDID commitments. SphereX gives us compliance without exposing personal files.",
    name: "TEIZA Consortium",
    meta: "SOVRA Governance Partner",
  },
  {
    quote:
      "Submitted our cross-border invoice settlement UI on Friday, received MYRC and my locked Soulbound credential in a single atomic transaction.",
    name: "Nurul Aisyah",
    meta: "@nurul · Designer",
    handle: "nurul",
  },
  {
    quote:
      "Having Malaysia, Tajikistan, Singapore, and Dubai builders coordinating on the same open bounty feed is the real unlock for the corridor.",
    name: "Dilshod Rahmon",
    meta: "@dilshod · Community & Growth",
    handle: "dilshod",
  },
  {
    quote:
      "The selective-disclosure tier model lets anyone start permissionlessly on NEXA and upgrade into regulated SOVRA enterprise work when ready.",
    name: "Hakim Salleh",
    meta: "@hakim · Security",
    handle: "hakim",
  },
  {
    quote:
      "Public verification links for every certificate make hiring vetted TEIZA engineers effortless. No more guessing whether a GitHub fork is real.",
    name: "Meridian ZK Lab",
    meta: "@devstudio · Engineer",
    handle: "devstudio",
  },
  {
    quote:
      "From hackathons to full grants, SphereX captures the entire reputation graph of sovereign finance builders in one clean monochrome layer.",
    name: "Rustam Alimov",
    meta: "@rustam · Content & Research",
    handle: "rustam",
  },
];

function TestimonialCard({ item }: { item: Testimonial }) {
  const inner = (
    <>
      <p className="text-[13px] leading-relaxed text-fgSecondary">&ldquo;{item.quote}&rdquo;</p>
      <div className="mt-5 flex items-center gap-3">
        <BuilderAvatar seed={item.handle || item.name} size="sm" />
        <div className="min-w-0">
          <div className="truncate text-xs font-semibold text-fg">{item.name}</div>
          <div className="truncate font-mono text-[10px] text-fgMuted">{item.meta}</div>
        </div>
      </div>
    </>
  );

  if (item.handle) {
    return (
      <Link
        href={`/u/${item.handle}`}
        className="flex w-[276px] shrink-0 flex-col justify-between rounded-2xl bg-surface p-5 transition hover:bg-elevated sm:w-[350px]"
      >
        {inner}
      </Link>
    );
  }

  return (
    <div className="flex w-[276px] shrink-0 flex-col justify-between rounded-2xl bg-surface p-5 transition hover:bg-elevated sm:w-[350px]">
      {inner}
    </div>
  );
}

export function LandingPage({ initialNetwork }: { initialNetwork: TeizaNetworkStatus | null }) {
  const { theme, toggleTheme } = useTheme();
  const { t } = useI18n();
  const { address } = useWallet();
  const { opportunities, builders, getProfileByAddress } = useSphereStore();
  const profile = getProfileByAddress(address);

  const [activeHubId, setActiveHubId] = useState<string>("my");
  const activeHub = useMemo(
    () => HUBS.find((h) => h.id === activeHubId) ?? HUBS[0],
    [activeHubId]
  );

  const openOpps = useMemo(() => opportunities.filter((o) => o.status === "open"), [opportunities]);
  const totalEscrowedUsd = useMemo(
    () => openOpps.reduce((sum, o) => sum + o.usdEquivalent, 0),
    [openOpps]
  );
  const featuredOpps = useMemo(() => openOpps.slice(0, 3), [openOpps]);

  return (
    <div className="min-h-screen overflow-x-clip bg-canvas text-fg">
      {/* Full-Width Sticky Transparent Top Navbar */}
      <header className="sticky top-0 z-30 w-full bg-canvas/75 backdrop-blur-md">
        <div className="flex h-16 w-full items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <MobileNavDrawer
              activePath="/"
              networkOk={Boolean(initialNetwork?.ok)}
              blockNumber={initialNetwork?.blockNumber || undefined}
              buttonClassName="md:hidden"
            />
            <Link href="/" className="flex items-center gap-1.5">
              <SphereXLogo className="h-6 w-6 text-fg" />
              <span className="text-[15px] font-semibold tracking-tight text-fg">
                SphereX
              </span>
            </Link>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            <nav
              aria-label="Primary landing navigation"
              className="me-2 hidden items-center gap-6 md:inline-flex"
            >
              <Link
                href="/earn/opp-my-tj-hack"
                className="text-[13px] font-medium text-fgSecondary transition hover:text-fg"
              >
                {t("nav.hackathon")}
              </Link>
              <Link
                href="/app?tab=builders"
                className="text-[13px] font-medium text-fgSecondary transition hover:text-fg"
              >
                {t("nav.builders")}
              </Link>
              <Link
                href="/learn"
                className="text-[13px] font-medium text-fgSecondary transition hover:text-fg"
              >
                {t("nav.learn")}
              </Link>
              <Link
                href="/docs"
                className="text-[13px] font-medium text-fgSecondary transition hover:text-fg"
              >
                {t("nav.docs")}
              </Link>
            </nav>

            <LanguageSwitcher className="hidden sm:block" />

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-surface/80 text-fgSecondary transition hover:bg-elevated hover:text-fg"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {address && (
              <Link
                href="/app?tab=portfolio"
                title={t("nav.portfolio")}
                className="hidden items-center gap-2 rounded-full bg-surface/85 py-1.5 ps-1.5 pe-3 text-xs font-medium text-fg backdrop-blur-sm transition hover:bg-elevated sm:inline-flex"
              >
                <BuilderAvatar
                  seed={profile?.handle || address}
                  avatarUri={profile?.avatarUri}
                  size="sm"
                />
                <span>{profile ? `${profile.handle}.teiza` : shortAddr(address)}</span>
              </Link>
            )}

            <Link
              href="/app"
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-cta px-4 text-xs font-semibold text-ctaFg transition hover:bg-ctaHover sm:px-5"
            >
              {t("nav.launchApp")}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Section 1: Pure Dither Hero Stage */}
      <section className="relative flex min-h-[70vh] items-center overflow-hidden py-14 sm:min-h-[88vh] sm:py-28">
        <DitherBackground variant="hero" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 48% 44% at 50% 48%, color-mix(in srgb, var(--bg-canvas) 78%, transparent) 0%, transparent 100%)",
          }}
        />

        <div className="relative z-10 mx-auto max-w-4xl px-5 text-center">
          <SphereXLogo className="mx-auto h-10 w-10 text-fg" />

          <h1 className="mt-6 text-4xl font-semibold leading-[1.04] tracking-[-0.04em] text-fg sm:text-6xl lg:text-[72px]">
            <span className="text-gradient-silver block pb-1">{t("landing.heroTitle")}</span>
          </h1>

          <p className="mx-auto mt-6 max-w-xl text-sm leading-relaxed text-fgSecondary sm:text-base">
            {t("landing.heroSubtitle")}
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/app"
              className="inline-flex items-center gap-2 rounded-full bg-cta px-6 py-3 text-xs font-semibold text-ctaFg transition hover:bg-ctaHover sm:px-7 sm:py-3.5 sm:text-sm"
            >
              {t("landing.exploreBounties")}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/app?tab=passport"
              className="inline-flex items-center gap-2 rounded-full bg-surface/85 px-6 py-3 text-xs font-medium text-fg backdrop-blur-sm transition hover:bg-elevated sm:px-7 sm:py-3.5 sm:text-sm"
            >
              {t("landing.claimPassport")}
            </Link>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 font-mono text-[11px] text-fgMuted">
            <span className="text-success">{fmtCompactUsd(totalEscrowedUsd)} Escrowed</span>
            <span aria-hidden="true">·</span>
            <span>{openOpps.length} Active Opportunities</span>
            <span aria-hidden="true">·</span>
            <span>{builders.length} Verified Builders</span>
            <span aria-hidden="true">·</span>
            <span>
              {initialNetwork?.blockNumber
                ? `TEIZA Devnet #${initialNetwork.blockNumber.toLocaleString()}`
                : "TEIZA Devnet · 36854461"}
            </span>
          </div>
        </div>
      </section>

      {/* Ecosystem Partners Strip */}
      <section className="bg-surface/40 py-8 sm:py-10">
        <div className="mx-auto max-w-[1120px] px-4 text-center sm:px-6">
          <p className="font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-fgMuted">
            {t("landing.ecosystemLabel")}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-x-10 gap-y-6 sm:gap-x-14">
            {ECOSYSTEM_PARTNERS.map((partner) => {
              const filterClass =
                partner.monoMode === "solid"
                  ? theme === "dark"
                    ? "brightness-0 invert"
                    : "brightness-0"
                  : theme === "dark"
                    ? "grayscale contrast-125 brightness-110"
                    : "grayscale contrast-125";
              return (
                <a
                  key={partner.name}
                  href={partner.href}
                  target="_blank"
                  rel="noreferrer"
                  title={partner.name}
                  aria-label={partner.name}
                  className="inline-flex items-center justify-center opacity-70 transition duration-200 hover:scale-[1.03] hover:opacity-100"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={theme === "dark" ? partner.darkSrc : partner.lightSrc}
                    alt={partner.name}
                    className={`${partner.heightClass} w-auto object-contain ${filterClass}`}
                  />
                </a>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 2: Regional Hubs & Dot-Matrix World Map */}
      <section className="mx-auto max-w-[1120px] px-4 py-20 sm:px-6 sm:py-28">
        <div className="text-center">
          <p className="font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-fgMuted">
            {t("landing.hubsEyebrow")}
          </p>
          <h2 className="text-gradient-silver mt-2 pb-1 text-3xl font-semibold tracking-[-0.035em] sm:text-5xl">
            {t("landing.hubsTitle")}
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-fgSecondary">
            {t("landing.hubsSubtitle")}
          </p>
        </div>

        <div className="mx-auto mt-10 flex max-w-4xl flex-nowrap items-center gap-2 overflow-x-auto no-scrollbar pb-1 sm:flex-wrap sm:justify-center sm:gap-3 sm:overflow-visible sm:pb-0">
          {HUBS.map((hub) => {
            const active = hub.id === activeHubId;
            return (
              <button
                key={hub.id}
                type="button"
                onClick={() => setActiveHubId(hub.id)}
                className={`inline-flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium transition sm:text-[13px] ${
                  active
                    ? "bg-cta text-ctaFg"
                    : "bg-surface text-fgSecondary hover:bg-elevated hover:text-fg"
                }`}
              >
                <span
                  className={`inline-flex h-6 w-6 items-center justify-center rounded-md font-mono text-[10px] font-bold ${
                    active ? "bg-ctaFg/15 text-ctaFg" : "bg-inset text-fg"
                  }`}
                >
                  {hub.code}
                </span>
                <span>{hub.name}</span>
              </button>
            );
          })}
        </div>

        <div className="mx-auto mt-8 mb-5 flex max-w-[1000px] flex-wrap items-center justify-between gap-3 rounded-2xl bg-surface px-5 py-3.5 text-xs">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="inline-flex items-center gap-1.5 font-semibold text-fg">
              <span className="h-2 w-2 rounded-full bg-success" />
              {activeHub.city}, {activeHub.name}
            </span>
            <span className="text-fgMuted">·</span>
            <span className="text-fgSecondary">{activeHub.highlight}</span>
            <span className="text-fgMuted">·</span>
            <span className="font-mono text-success">{activeHub.buildersCount} Builders</span>
          </div>
          <Link
            href="/app?tab=builders"
            className="inline-flex items-center gap-1 font-medium text-fgSecondary transition hover:text-fg"
          >
            Browse Hub Builders
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <CorridorWorldMap activeHubId={activeHubId} onSelectHub={setActiveHubId} />
      </section>

      {/* Section 3: Holographic Product Showcase ("spherex / productions") */}
      <section className="mx-auto max-w-[1120px] px-4 py-20 sm:px-6 sm:py-28">
        <div className="text-center">
          <div className="font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-fgMuted">
            {t("landing.productsEyebrow")}
          </div>
          <h2 className="mt-2 text-4xl font-semibold tracking-[-0.04em] text-fg sm:text-5xl">
            {t("landing.productsTitle")}
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-fgSecondary">
            {t("landing.productsSubtitle")}
          </p>
        </div>

        {/* V-shaped Staggered 3-Card Holographic Grid */}
        <div className="mx-auto mt-14 grid max-w-[1040px] items-start gap-6 md:grid-cols-3 lg:gap-8">
          <HoloProductionCard
            href="/app"
            title="Earn"
            badge={`${openOpps.length} live pools`}
            badgeAccent
            description="Zero-yield Ju'alah bounties & grants in MYRC, TEIZA, and USDC."
            imageSrc="/images/prod-earn.jpg"
          />

          <HoloProductionCard
            href="/app?tab=passport"
            title="Passport"
            badge=".teiza DID"
            description="Selective-disclosure SSDID tiers & locked ERC-5192 PoW badges."
            imageSrc="/images/prod-passport.jpg"
            className="md:mt-16"
          />

          <HoloProductionCard
            href="/earn/opp-my-tj-hack"
            title="Hackathons"
            badge="2026 Corridor"
            description="Malaysia to Tajikistan & ASEAN sovereign buildathons with audit receipts."
            imageSrc="/images/prod-hackathons.jpg"
          />
        </div>

        {/* Upgraded Live Opportunities Strip */}
        <div className="mx-auto mt-16 max-w-[1040px]">
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-fgMuted">
                {t("landing.featuredEyebrow")}
              </p>
              <h3 className="mt-1 text-lg font-semibold tracking-tight text-fg sm:text-xl">
                {t("landing.featuredTitle")}
              </h3>
            </div>
            <Link
              href="/app"
              className="text-xs font-medium text-fgSecondary transition hover:text-fg"
            >
              {t("landing.viewAllListings")} →
            </Link>
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            {featuredOpps.map((o) => (
              <Link
                key={o.id}
                href={`/earn/${o.id}`}
                className="flex flex-col justify-between rounded-2xl bg-surface p-5 transition hover:bg-elevated"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 rounded-full bg-inset px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase text-fgSecondary">
                        {o.kind === "hackathon" ? (
                          <Trophy className="h-3 w-3" />
                        ) : (
                          <Award className="h-3 w-3" />
                        )}
                        {o.kind}
                      </span>
                      <span className="rounded-full bg-inset px-2 py-0.5 font-mono text-[10px] text-fgMuted">
                        {o.category}
                      </span>
                    </div>
                    <span
                      className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-medium ${
                        o.minTier === 2
                          ? "bg-elevated text-fg"
                          : o.minTier === 1
                            ? "text-success"
                            : "bg-inset text-fgMuted"
                      }`}
                      style={o.minTier === 1 ? { backgroundColor: "var(--success-bg)" } : undefined}
                    >
                      {o.minTier === 0 ? "Open" : o.minTier === 1 ? "Tier 1+" : "Tier 2"}
                    </span>
                  </div>

                  <h4 className="mt-3.5 text-sm font-semibold leading-snug text-fg">{o.title}</h4>

                  <div className="mt-2.5 flex items-center gap-2">
                    <BuilderAvatar seed={o.sponsorName} size="sm" />
                    <span className="truncate text-xs text-fgMuted">{o.sponsorName}</span>
                  </div>
                </div>

                <div className="mt-5 flex items-end justify-between gap-2">
                  <div>
                    <div className="font-mono text-base font-semibold leading-none text-success tabular-nums">
                      {fmtNumber(o.totalBudget)} {o.assetSymbol}
                    </div>
                    <div className="mt-1 font-mono text-[10px] text-fgMuted tabular-nums">
                      {fmtCompactUsd(o.usdEquivalent)} eq.
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 font-mono text-[10px] text-fgMuted">
                    <Clock className="h-3 w-3" />
                    {daysUntil(o.deadline)}d left
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Section 4: Full-Bleed Testimonials Marquee ("Love and Respect") */}
      <section className="py-20 sm:py-28">
        <div className="mx-auto max-w-[1120px] px-4 text-center sm:px-6">
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-fgMuted">
            {t("landing.testimonialsEyebrow")}
          </p>
          <h2 className="text-gradient-silver mt-2 pb-1 text-3xl font-semibold tracking-[-0.035em] sm:text-5xl">
            {t("landing.testimonialsTitle")}
          </h2>
        </div>

        <div className="relative mt-12 w-full space-y-4 overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 z-10 w-6 bg-gradient-to-r from-canvas to-transparent sm:w-28"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 z-10 w-6 bg-gradient-to-l from-canvas to-transparent sm:w-28"
          />

          <div className="marquee-track animate-marquee-left flex w-max gap-4">
            {[...TESTIMONIALS_ROW_1, ...TESTIMONIALS_ROW_1].map((item, i) => (
              <TestimonialCard key={`r1-${i}`} item={item} />
            ))}
          </div>

          <div className="marquee-track animate-marquee-right flex w-max gap-4">
            {[...TESTIMONIALS_ROW_2, ...TESTIMONIALS_ROW_2].map((item, i) => (
              <TestimonialCard key={`r2-${i}`} item={item} />
            ))}
          </div>
        </div>
      </section>

      {/* Section 5: Pure Dither Pre-Footer CTA ("be a part of history") */}
      <section className="relative overflow-hidden py-24 text-center sm:py-32">
        <DitherBackground variant="band" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 46% 52% at 50% 48%, color-mix(in srgb, var(--bg-canvas) 72%, transparent) 0%, transparent 100%)",
          }}
        />

        <div className="relative z-10 mx-auto max-w-xl px-5">
          <h2 className="text-4xl font-semibold lowercase leading-[1.04] tracking-[-0.04em] text-fg sm:text-5xl">
            {t("landing.prefooterLine1")}
            <span className="block">{t("landing.prefooterLine2")}</span>
          </h2>
          <Link
            href="/app?tab=sponsor"
            className="mt-7 inline-flex items-center gap-2 rounded-full bg-cta px-7 py-3 text-sm font-semibold text-ctaFg transition hover:bg-ctaHover"
          >
            {t("landing.collabCta")}
          </Link>
          <Link
            href="/app"
            className="mt-4 block text-xs font-medium text-fgSecondary transition hover:text-fg"
          >
            {t("landing.orLaunchApp")}
          </Link>
        </div>
      </section>

      {/* Section 6: Wide Footer Band with Balanced Side Margins */}
      <footer className="mx-auto w-full max-w-[1480px] px-4 sm:px-6 lg:px-10">
        <div className="relative w-full overflow-hidden rounded-t-[32px] bg-surface">
          {/* Subtle top specular hairline */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-fg/15 to-transparent"
          />

          {/* Oversized embossed watermark */}
          <SphereXLogo
            aria-hidden="true"
            className="pointer-events-none absolute -left-6 -top-8 h-64 w-64 text-fg opacity-[0.04] sm:h-80 sm:w-80"
          />

          <div className="relative z-10 flex min-h-[260px] w-full flex-col justify-between gap-10 px-6 py-12 sm:min-h-[320px] sm:px-10 sm:py-16 md:flex-row lg:px-14">
            <div className="flex flex-col justify-between gap-10">
              <SphereXLogo className="h-9 w-9 text-fg" />
              <div>
                <div className="text-2xl font-bold lowercase tracking-tight text-fg sm:text-3xl">
                  spherex
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2 font-mono text-[11px] text-fgMuted">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      initialNetwork?.ok ? "bg-success" : "bg-fgMuted"
                    }`}
                  />
                  <span>
                    {initialNetwork?.ok && initialNetwork.blockNumber
                      ? `TEIZA Devnet #${initialNetwork.blockNumber.toLocaleString()} · Chain ${TEIZA_DEVNET.chainId}`
                      : `TEIZA Devnet · Chain ${TEIZA_DEVNET.chainId}`}
                  </span>
                </div>
              </div>
            </div>

            <nav
              aria-label="Footer navigation"
              className="flex flex-col items-start justify-end gap-4 text-sm font-medium text-fgSecondary md:items-end"
            >
              <Link href="/app" className="transition hover:text-fg">
                {t("nav.earn")}
              </Link>
              <Link href="/app?tab=passport" className="transition hover:text-fg">
                {t("landing.claimPassport")}
              </Link>
              <Link href="/earn/opp-my-tj-hack" className="transition hover:text-fg">
                {t("nav.hackathon")}
              </Link>
              <Link href="/learn" className="transition hover:text-fg">
                {t("nav.learn")}
              </Link>
              <Link href="/docs" className="transition hover:text-fg">
                {t("nav.docs")}
              </Link>
              <a
                href={TEIZA_DEVNET.explorerUrl}
                target="_blank"
                rel="noreferrer"
                className="transition hover:text-fg"
              >
                TEIZA Explorer
              </a>
            </nav>
          </div>
        </div>
      </footer>
    </div>
  );
}
