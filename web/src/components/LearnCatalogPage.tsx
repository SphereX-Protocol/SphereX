"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  GraduationCap,
  Moon,
  Sparkles,
  Sun,
  Wallet,
} from "lucide-react";
import {
  LEARN_CATEGORIES,
  LEARN_TRACKS,
  type LearnCategory,
} from "@/lib/learnData";
import { useSphereStore } from "@/lib/sphereStore";
import { shortAddr } from "@/lib/types";
import { BuilderAvatar } from "./BuilderAvatar";
import { MobileNavDrawer } from "./MobileNavDrawer";
import { SphereXLogo } from "./SphereXLogo";
import { useTheme } from "./useTheme";
import { useWallet } from "./WalletContext";

export function LearnCatalogPage() {
  const { theme, toggleTheme } = useTheme();
  const { address, isVerified, openModal } = useWallet();
  const { learnProgress, getProfileByAddress } = useSphereStore();
  const profile = getProfileByAddress(address);

  const [categoryFilter, setCategoryFilter] = useState<"all" | LearnCategory>("all");

  const stats = useMemo(() => {
    const totalLessons = LEARN_TRACKS.reduce((sum, t) => sum + t.lessons.length, 0);
    let completedLessons = 0;
    let certifiedTracks = 0;
    let xpEarned = 0;

    for (const track of LEARN_TRACKS) {
      const prog = learnProgress[track.slug];
      if (!prog) continue;
      completedLessons += Math.min(track.lessons.length, prog.completedLessonIds.length);
      if (prog.certCode) {
        certifiedTracks += 1;
        xpEarned += track.xp;
      } else if (prog.quizPassed) {
        xpEarned += Math.round(track.xp * 0.7);
      } else if (prog.completedLessonIds.length > 0) {
        xpEarned += Math.round(
          (prog.completedLessonIds.length / track.lessons.length) * track.xp * 0.5
        );
      }
    }

    const nextTrack =
      LEARN_TRACKS.find((t) => !learnProgress[t.slug]?.certCode) ?? LEARN_TRACKS[0];

    return { totalLessons, completedLessons, certifiedTracks, xpEarned, nextTrack };
  }, [learnProgress]);

  const filteredTracks = useMemo(() => {
    if (categoryFilter === "all") return LEARN_TRACKS;
    return LEARN_TRACKS.filter((t) => t.category === categoryFilter);
  }, [categoryFilter]);

  return (
    <div className="min-h-screen overflow-x-clip bg-canvas text-fg">
      {/* Full-Width Sticky Top Navbar */}
      <header className="sticky top-0 z-30 w-full bg-canvas/85 backdrop-blur-md">
        <div className="flex h-16 w-full items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <MobileNavDrawer activePath="/learn" buttonClassName="md:hidden" />
            <Link href="/" className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cta text-ctaFg">
                <SphereXLogo className="h-5 w-5" />
              </div>
              <span className="text-[15px] font-semibold tracking-tight text-fg">SphereX</span>
            </Link>
            <span className="rounded-md bg-surface px-2 py-0.5 font-mono text-[10px] font-medium text-fgMuted">
              / Learn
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
              href="/docs"
              className="hidden rounded-xl px-3 py-2 text-xs font-medium text-fgSecondary transition hover:bg-surface hover:text-fg sm:inline-flex"
            >
              Docs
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

      <main className="mx-auto max-w-[1200px] space-y-10 px-4 pb-24 pt-8 sm:px-6 lg:px-8">
        {/* Hero + Live Progress Dashboard */}
        <section className="grid gap-6 rounded-3xl bg-surface p-6 sm:p-8 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-inset px-3 py-1 font-mono text-[10px] font-medium uppercase tracking-wider text-fgSecondary">
              <GraduationCap className="h-3.5 w-3.5" />
              SphereX Learn Academy
            </span>
            <h1 className="mt-4 text-3xl font-semibold leading-tight tracking-[-0.03em] text-fg sm:text-5xl">
              Learn TEIZA.
              <span className="block text-fgMuted">Mint Verifiable Proof.</span>
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-fgSecondary sm:text-base">
              Short, plain-English tracks built for developers, KOLs, designers, and Shariah
              reviewers. Pass each quiz and mint a Soulbound certificate straight onto your{" "}
              <span className="font-medium text-fg">.teiza</span> portfolio.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <Link
                href={`/learn/${stats.nextTrack.slug}`}
                className="inline-flex items-center gap-2 rounded-full bg-cta px-6 py-2.5 text-xs font-semibold text-ctaFg transition hover:bg-ctaHover sm:text-sm"
              >
                {stats.completedLessons > 0 ? "Resume Learning" : "Start TEIZA 101"}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/docs"
                className="inline-flex items-center gap-2 rounded-full bg-inset px-5 py-2.5 text-xs font-medium text-fg transition hover:bg-elevated sm:text-sm"
              >
                <BookOpen className="h-4 w-4 text-fgMuted" />
                Read Docs
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 lg:col-span-5">
            <div className="rounded-2xl bg-inset p-4">
              <div className="font-mono text-[10px] uppercase tracking-wider text-fgMuted">
                Certified
              </div>
              <div className="mt-2 font-mono text-2xl font-semibold text-success tabular-nums">
                {stats.certifiedTracks}/{LEARN_TRACKS.length}
              </div>
              <div className="mt-0.5 text-[11px] text-fgMuted">tracks</div>
            </div>
            <div className="rounded-2xl bg-inset p-4">
              <div className="font-mono text-[10px] uppercase tracking-wider text-fgMuted">
                Lessons
              </div>
              <div className="mt-2 font-mono text-2xl font-semibold text-fg tabular-nums">
                {stats.completedLessons}/{stats.totalLessons}
              </div>
              <div className="mt-0.5 text-[11px] text-fgMuted">completed</div>
            </div>
            <div className="rounded-2xl bg-inset p-4">
              <div className="font-mono text-[10px] uppercase tracking-wider text-fgMuted">
                XP Earned
              </div>
              <div className="mt-2 font-mono text-2xl font-semibold text-fg tabular-nums">
                {stats.xpEarned}
              </div>
              <div className="mt-0.5 text-[11px] text-fgMuted">scholar XP</div>
            </div>
            <div className="col-span-3 flex items-center justify-between gap-3 rounded-2xl bg-inset px-4 py-3 text-xs">
              <span className="truncate text-fgSecondary">
                Next up: <strong className="text-fg">{stats.nextTrack.title}</strong>
              </span>
              <Link
                href={`/learn/${stats.nextTrack.slug}`}
                className="shrink-0 font-mono text-[11px] font-medium text-success hover:underline"
              >
                Open →
              </Link>
            </div>
          </div>
        </section>

        {/* Category Filter Strip */}
        <section className="space-y-5">
          <div className="flex flex-nowrap items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 sm:flex-wrap sm:overflow-visible sm:pb-0">
            <button
              type="button"
              onClick={() => setCategoryFilter("all")}
              className={`shrink-0 rounded-full px-4 py-2 text-xs font-medium transition ${
                categoryFilter === "all"
                  ? "bg-cta text-ctaFg"
                  : "bg-surface text-fgSecondary hover:bg-elevated hover:text-fg"
              }`}
            >
              All Tracks ({LEARN_TRACKS.length})
            </button>
            {LEARN_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`shrink-0 rounded-full px-4 py-2 text-xs font-medium transition ${
                  categoryFilter === cat
                    ? "bg-cta text-ctaFg"
                    : "bg-surface text-fgSecondary hover:bg-elevated hover:text-fg"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* 2-Column Interactive Track Grid */}
          <div className="grid gap-4 md:grid-cols-2">
            {filteredTracks.map((track) => {
              const prog = learnProgress[track.slug];
              const doneCount = prog
                ? Math.min(track.lessons.length, prog.completedLessonIds.length)
                : 0;
              const totalSteps = track.lessons.length + 2; // lessons + quiz + cert
              const completedSteps =
                doneCount + (prog?.quizPassed ? 1 : 0) + (prog?.certCode ? 1 : 0);
              const pct = Math.round((completedSteps / totalSteps) * 100);
              const isCertified = Boolean(prog?.certCode);

              return (
                <div
                  key={track.slug}
                  className="flex flex-col justify-between rounded-3xl bg-surface p-6 transition hover:bg-elevated/80"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-full bg-inset px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase text-fgSecondary">
                          {track.category}
                        </span>
                        <span className="rounded-full bg-inset px-2.5 py-0.5 font-mono text-[10px] text-fgMuted">
                          {track.level}
                        </span>
                        {(track.level === "Beginner" || track.level === "All Levels") && (
                          <span className="rounded-full bg-inset px-2.5 py-0.5 font-mono text-[10px] text-fgSecondary">
                            TVET Upskilling
                          </span>
                        )}
                      </div>

                      {isCertified ? (
                        <span
                          className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-medium text-success"
                          style={{ backgroundColor: "var(--success-bg)" }}
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          Certified
                        </span>
                      ) : (
                        <span className="font-mono text-[11px] font-medium text-fgMuted">
                          +{track.xp} XP
                        </span>
                      )}
                    </div>

                    <Link href={`/learn/${track.slug}`} className="group block">
                      <h2 className="mt-4 text-xl font-semibold tracking-tight text-fg transition group-hover:text-success">
                        {track.title}
                      </h2>
                    </Link>
                    <p className="mt-1.5 text-xs leading-relaxed text-fgSecondary sm:text-[13px]">
                      {track.subtitle}
                    </p>

                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {track.roles.map((r) => (
                        <span
                          key={r}
                          className="rounded-md bg-inset px-2 py-0.5 text-[10px] text-fgMuted"
                        >
                          {r}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-6 space-y-3.5">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="inline-flex items-center gap-1.5 font-mono text-fgMuted">
                          <Clock className="h-3 w-3" />
                          {track.durationMin} min · {track.lessons.length} lessons · {track.quiz.length}Q quiz
                        </span>
                        <span className="font-mono font-medium text-fg tabular-nums">{pct}%</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-inset">
                        <div
                          className="h-full rounded-full bg-success transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium">
                      <span className="truncate text-fgMuted">Issuer: {track.issuerName}</span>
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/learn/${track.slug}?step=quiz`}
                          className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-medium transition ${
                            prog?.quizPassed
                              ? "text-success"
                              : "bg-inset text-fgSecondary hover:bg-surface hover:text-fg"
                          }`}
                          style={
                            prog?.quizPassed ? { backgroundColor: "var(--success-bg)" } : undefined
                          }
                        >
                          {prog?.quizPassed
                            ? `Quiz Passed · ${prog.quizBestScore}%`
                            : "Take Quiz"}
                        </Link>
                        <Link
                          href={`/learn/${track.slug}`}
                          className="inline-flex shrink-0 items-center gap-1 rounded-full bg-cta px-3.5 py-1.5 text-[11px] font-semibold text-ctaFg transition hover:bg-ctaHover"
                        >
                          {isCertified
                            ? "View Certificate"
                            : completedSteps > 0
                              ? "Continue"
                              : "Start Track"}
                          <ArrowRight className="h-3 w-3" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* How Learn Connects to Earn */}
        <section className="grid gap-3 sm:grid-cols-3">
          {[
            {
              icon: BookOpen,
              title: "1. Bite-Sized Lessons",
              desc: "Read practical TEIZA concepts with zero fluff, copyable Foundry snippets, and clear key takeaways.",
            },
            {
              icon: Award,
              title: "2. Quiz & Certificate",
              desc: "Score 75%+ on the 4-question knowledge check and mint an ERC-5192 verifiable certificate pinned to IPFS.",
            },
            {
              icon: Sparkles,
              title: "3. Unlock Earn & Reputation",
              desc: "Your certificate unlocks the SphereX Scholar achievement, boosts your Reputation Score, and shows on /u/[handle].",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="rounded-2xl bg-surface p-5">
                <Icon className="h-4 w-4 text-fg" />
                <h3 className="mt-3 text-sm font-semibold text-fg">{item.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-fgMuted">{item.desc}</p>
              </div>
            );
          })}
        </section>
      </main>
    </div>
  );
}
