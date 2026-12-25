"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  GraduationCap,
  Moon,
  RotateCcw,
  ShieldCheck,
  Sun,
  Wallet,
  XCircle,
} from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { getLearnTrackBySlug } from "@/lib/learnData";
import { useSphereStore } from "@/lib/sphereStore";
import { shortAddr, shortCid, type Certificate } from "@/lib/types";
import { BuilderAvatar } from "./BuilderAvatar";
import { CertificateModal } from "./CertificateModal";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { SphereXLogo } from "./SphereXLogo";
import { useTheme } from "./useTheme";
import { useWallet } from "./WalletContext";

type StepId =
  | { kind: "lesson"; index: number }
  | { kind: "quiz" }
  | { kind: "certificate" };

export function LearnTrackPage({
  slug,
  initialStep,
}: {
  slug: string;
  initialStep?: "quiz" | "certificate";
}) {
  const track = useMemo(() => getLearnTrackBySlug(slug), [slug]);
  const { theme, toggleTheme } = useTheme();
  const { t } = useI18n();
  const { address, getProvider } = useWallet();
  const {
    learnProgress,
    getProfileByAddress,
    getCertificateById,
    getOpportunityById,
    markLessonComplete,
    recordQuizResult,
    issueCertificate,
  } = useSphereStore();

  const profile = getProfileByAddress(address);
  const progress = track ? learnProgress[track.slug] : undefined;
  const completedLessons = progress?.completedLessonIds ?? [];
  const quizPassed = Boolean(progress?.quizPassed);
  const certCode = progress?.certCode;
  const existingCert = certCode ? getCertificateById(certCode) : undefined;
  const nextOpp = track ? getOpportunityById(track.nextOpportunityId) : undefined;

  const [step, setStep] = useState<StepId>(
    initialStep === "quiz"
      ? { kind: "quiz" }
      : initialStep === "certificate"
        ? { kind: "certificate" }
        : { kind: "lesson", index: 0 }
  );
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Quiz local state
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [lastScore, setLastScore] = useState<number | null>(null);

  // Certificate claim state
  const [proofNote, setProofNote] = useState(progress?.proofNote ?? "");
  const [minting, setMinting] = useState(false);
  const [mintError, setMintError] = useState<string | null>(null);
  const [previewCert, setPreviewCert] = useState<Certificate | null>(null);
  const [verifyingContract, setVerifyingContract] = useState(false);
  const [contractCheck, setContractCheck] = useState<{
    ok: boolean;
    isContract?: boolean;
    bytecodeBytes?: number;
    explorerUrl?: string;
    message: string;
  } | null>(null);

  useEffect(() => {
    if (progress?.proofNote && !proofNote) {
      setProofNote(progress.proofNote);
    }
  }, [progress?.proofNote, proofNote]);

  // Keep user nicely scrolled to top when switching steps
  const goToStep = (next: StepId) => {
    setStep(next);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  if (!track) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 text-center text-fg">
        <GraduationCap className="h-10 w-10 text-fgMuted" />
        <h1 className="mt-4 text-xl font-semibold">Track Not Found</h1>
        <p className="mt-1.5 text-xs text-fgSecondary">
          This learning track does not exist or may have moved.
        </p>
        <Link
          href="/learn"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-cta px-5 py-2.5 text-xs font-semibold text-ctaFg hover:bg-ctaHover"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Learn Catalog
        </Link>
      </div>
    );
  }

  const totalSteps = track.lessons.length + 2;
  const doneCount = Math.min(track.lessons.length, completedLessons.length);
  const completedSteps = doneCount + (quizPassed ? 1 : 0) + (certCode ? 1 : 0);
  const progressPct = Math.round((completedSteps / totalSteps) * 100);
  const allLessonsDone = doneCount === track.lessons.length;

  const copySnippet = (key: string, text: string) => {
    if (typeof navigator === "undefined" || !navigator.clipboard) return;
    navigator.clipboard.writeText(text).catch(() => {});
    setCopiedCode(key);
    window.setTimeout(() => {
      setCopiedCode((prev) => (prev === key ? null : prev));
    }, 1800);
  };

  const handleCompleteLesson = (lessonIndex: number) => {
    const lesson = track.lessons[lessonIndex];
    if (!lesson) return;
    markLessonComplete(track.slug, lesson.id);
    if (lessonIndex + 1 < track.lessons.length) {
      goToStep({ kind: "lesson", index: lessonIndex + 1 });
    } else {
      goToStep({ kind: "quiz" });
    }
  };

  const handleGradeQuiz = () => {
    let correct = 0;
    for (const q of track.quiz) {
      if (answers[q.id] === q.correctIndex) correct += 1;
    }
    const pct = Math.round((correct / track.quiz.length) * 100);
    const passed = pct >= 75;
    setLastScore(pct);
    setQuizSubmitted(true);
    recordQuizResult(track.slug, pct, passed, proofNote.trim() || undefined);
  };

  const handleRetryQuiz = () => {
    setAnswers({});
    setQuizSubmitted(false);
    setLastScore(null);
  };

  const handleMintCertificate = async () => {
    if (!profile) return;
    setMintError(null);
    setMinting(true);
    try {
      const verifiedSuffix =
        contractCheck?.isContract && contractCheck.bytecodeBytes
          ? ` Verified contract (${contractCheck.bytecodeBytes} bytes on TEIZA Devnet).`
          : "";
      const desc = proofNote.trim()
        ? `${track.certificateDescription} Proof note: ${proofNote.trim()}${verifiedSuffix}`
        : `${track.certificateDescription}${verifiedSuffix}`;

      const res = await issueCertificate({
        recipientHandle: profile.handle,
        title: track.certificateTitle,
        category: track.certificateCategory,
        issuerName: track.issuerName,
        description: desc,
        sponsorAddress: profile.address,
        learnTrackSlug: track.slug,
        provider: getProvider(),
      });

      if (!res.ok || !res.certificate) {
        setMintError(res.error || "Could not mint certificate. Please try again.");
      } else {
        setPreviewCert(res.certificate);
      }
    } catch {
      setMintError("Unexpected error while issuing certificate.");
    } finally {
      setMinting(false);
    }
  };

  const currentLesson = step.kind === "lesson" ? track.lessons[step.index] : undefined;
  const allQuestionsAnswered = track.quiz.every((q) => answers[q.id] !== undefined);
  const effectiveQuizPassed = quizPassed || (quizSubmitted && (lastScore ?? 0) >= 75);

  return (
    <div className="min-h-screen overflow-x-clip bg-canvas text-fg">
      {/* Full-Width Sticky Top Navbar */}
      <header className="sticky top-0 z-30 w-full bg-canvas/90 backdrop-blur-md">
        <div className="flex h-16 w-full items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link href="/" className="flex shrink-0 items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cta text-ctaFg">
                <SphereXLogo className="h-5 w-5" />
              </div>
            </Link>
            <Link
              href="/learn"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-surface px-3 py-1.5 text-xs font-medium text-fgSecondary transition hover:bg-elevated hover:text-fg"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t("nav.allTracks")}</span>
              <span className="sm:hidden">{t("nav.learn")}</span>
            </Link>
            <span className="hidden truncate text-xs font-semibold text-fg md:inline">
              {track.title}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span className="rounded-full bg-surface px-2.5 py-1 font-mono text-[11px] font-medium text-success tabular-nums">
              {progressPct}%
            </span>

            <LanguageSwitcher className="hidden sm:block" />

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
                className="inline-flex h-9 items-center gap-2 rounded-full bg-surface pl-1.5 pr-3 text-xs font-medium text-fg transition hover:bg-elevated"
              >
                <BuilderAvatar
                  seed={profile?.handle || address}
                  avatarUri={profile?.avatarUri}
                  size="sm"
                />
                <span className="hidden sm:inline">
                  {profile ? `${profile.handle}.teiza` : shortAddr(address)}
                </span>
              </Link>
            ) : (
              <Link
                href={`/signin?next=${encodeURIComponent(`/learn/${slug}`)}`}
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-cta px-4 text-xs font-semibold text-ctaFg transition hover:bg-ctaHover"
              >
                <Wallet className="h-3.5 w-3.5" />
                {t("nav.signIn")}
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Horizontal Stepper */}
      <nav
        aria-label="Track steps"
        className="sticky top-16 z-20 flex flex-nowrap items-center gap-1.5 overflow-x-auto no-scrollbar bg-canvas/90 px-4 py-2.5 backdrop-blur-md lg:hidden"
      >
        {track.lessons.map((l, idx) => {
          const active = step.kind === "lesson" && step.index === idx;
          const done = completedLessons.includes(l.id);
          return (
            <button
              key={l.id}
              type="button"
              onClick={() => goToStep({ kind: "lesson", index: idx })}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-medium transition ${
                active ? "bg-cta text-ctaFg" : "bg-surface text-fgSecondary"
              }`}
            >
              {done && <CheckCircle2 className={`h-3 w-3 ${active ? "text-ctaFg" : "text-success"}`} />}
              <span>L{idx + 1}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => goToStep({ kind: "quiz" })}
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-medium transition ${
            step.kind === "quiz" ? "bg-cta text-ctaFg" : "bg-surface text-fgSecondary"
          }`}
        >
          {quizPassed && (
            <CheckCircle2 className={`h-3 w-3 ${step.kind === "quiz" ? "text-ctaFg" : "text-success"}`} />
          )}
          Quiz
        </button>
        <button
          type="button"
          onClick={() => goToStep({ kind: "certificate" })}
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-medium transition ${
            step.kind === "certificate" ? "bg-cta text-ctaFg" : "bg-surface text-fgSecondary"
          }`}
        >
          {certCode && (
            <CheckCircle2
              className={`h-3 w-3 ${step.kind === "certificate" ? "text-ctaFg" : "text-success"}`}
            />
          )}
          Certificate
        </button>
      </nav>

      <main className="mx-auto max-w-[1200px] px-4 pb-24 pt-6 sm:px-6 lg:grid lg:grid-cols-12 lg:gap-8 lg:px-8 lg:pt-8">
        {/* Desktop Sticky Curriculum Sidebar */}
        <aside className="hidden lg:col-span-4 lg:block">
          <div className="sticky top-24 space-y-4">
            <div className="rounded-3xl bg-surface p-5">
              <div className="flex items-center justify-between gap-2 text-[10px] font-mono uppercase tracking-wider text-fgMuted">
                <span>{track.category}</span>
                <span>+{track.xp} XP</span>
              </div>
              <h1 className="mt-2 text-lg font-semibold leading-snug text-fg">{track.title}</h1>
              <p className="mt-1 text-xs text-fgMuted">
                {track.durationMin} min · Issued by {track.issuerName}
              </p>

              <div className="mt-4 space-y-1.5">
                <div className="flex justify-between font-mono text-[11px]">
                  <span className="text-fgMuted">Progress</span>
                  <span className="font-semibold text-fg tabular-nums">{progressPct}%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-inset">
                  <div
                    className="h-full rounded-full bg-success transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>

              <div className="mt-5 space-y-1.5">
                {track.lessons.map((l, idx) => {
                  const active = step.kind === "lesson" && step.index === idx;
                  const done = completedLessons.includes(l.id);
                  return (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => goToStep({ kind: "lesson", index: idx })}
                      className={`flex w-full items-start gap-3 rounded-2xl px-3.5 py-3 text-left transition ${
                        active ? "bg-inset text-fg" : "text-fgSecondary hover:bg-inset/60 hover:text-fg"
                      }`}
                    >
                      <span className="mt-0.5 shrink-0">
                        {done ? (
                          <CheckCircle2 className="h-4 w-4 text-success" />
                        ) : (
                          <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-elevated font-mono text-[9px] text-fgMuted">
                            {idx + 1}
                          </span>
                        )}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-medium leading-snug">{l.title}</div>
                        <div className="mt-0.5 font-mono text-[10px] text-fgMuted">
                          {l.readTimeMin} min read
                        </div>
                      </div>
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => goToStep({ kind: "quiz" })}
                  className={`flex w-full items-start gap-3 rounded-2xl px-3.5 py-3 text-left transition ${
                    step.kind === "quiz"
                      ? "bg-inset text-fg"
                      : "text-fgSecondary hover:bg-inset/60 hover:text-fg"
                  }`}
                >
                  <span className="mt-0.5 shrink-0">
                    {quizPassed ? (
                      <CheckCircle2 className="h-4 w-4 text-success" />
                    ) : (
                      <BookOpen className="h-4 w-4 text-fgMuted" />
                    )}
                  </span>
                  <div>
                    <div className="text-xs font-medium">Knowledge Check Quiz</div>
                    <div className="mt-0.5 font-mono text-[10px] text-fgMuted">
                      {quizPassed
                        ? `Passed · Best ${progress?.quizBestScore ?? 100}%`
                        : `${track.quiz.length} questions · 75% to pass`}
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => goToStep({ kind: "certificate" })}
                  className={`flex w-full items-start gap-3 rounded-2xl px-3.5 py-3 text-left transition ${
                    step.kind === "certificate"
                      ? "bg-inset text-fg"
                      : "text-fgSecondary hover:bg-inset/60 hover:text-fg"
                  }`}
                >
                  <span className="mt-0.5 shrink-0">
                    {certCode ? (
                      <CheckCircle2 className="h-4 w-4 text-success" />
                    ) : (
                      <Award className="h-4 w-4 text-fgMuted" />
                    )}
                  </span>
                  <div>
                    <div className="text-xs font-medium">Claim Certificate</div>
                    <div className="mt-0.5 font-mono text-[10px] text-fgMuted">
                      {certCode ? certCode : "ERC-5192 Soulbound"}
                    </div>
                  </div>
                </button>
              </div>
            </div>
          </div>
        </aside>

        {/* Main Interactive Stage */}
        <div className="space-y-5 lg:col-span-8">
          {/* LESSON VIEW */}
          {step.kind === "lesson" && currentLesson && (
            <article className="rounded-3xl bg-surface p-5 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-full bg-inset px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-wider text-fgSecondary">
                  Lesson {step.index + 1} of {track.lessons.length}
                </span>
                <span className="inline-flex items-center gap-1 font-mono text-[11px] text-fgMuted">
                  <Clock className="h-3.5 w-3.5" />
                  {currentLesson.readTimeMin} min read
                </span>
              </div>

              <h2 className="mt-4 text-2xl font-semibold tracking-tight text-fg sm:text-3xl">
                {currentLesson.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-fgSecondary">
                {currentLesson.summary}
              </p>

              <div className="mt-7 space-y-6">
                {currentLesson.sections.map((sec) => (
                  <div key={sec.heading} className="space-y-2.5">
                    <h3 className="text-base font-semibold text-fg">{sec.heading}</h3>
                    <p className="text-sm leading-relaxed text-fgSecondary">{sec.body}</p>

                    {sec.code && (
                      <div className="mt-3 overflow-hidden rounded-2xl bg-code">
                        <div className="flex items-center justify-between px-4 py-2 text-[11px] text-fgMuted">
                          <span className="font-mono">{sec.code.label}</span>
                          <button
                            type="button"
                            onClick={() => copySnippet(sec.code!.label, sec.code!.snippet)}
                            className="inline-flex items-center gap-1 rounded-md bg-surface px-2 py-1 text-[10px] font-medium text-fgSecondary transition hover:text-fg"
                          >
                            {copiedCode === sec.code.label ? (
                              <>
                                <Check className="h-3 w-3 text-success" />
                                Copied
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" />
                                Copy
                              </>
                            )}
                          </button>
                        </div>
                        <pre className="overflow-x-auto px-4 pb-4 text-xs leading-relaxed text-fg">
                          <code>{sec.code.snippet}</code>
                        </pre>
                      </div>
                    )}

                    {sec.tip && (
                      <div className="mt-3 rounded-2xl bg-inset px-4 py-3 text-xs leading-relaxed text-fgSecondary">
                        <span className="font-semibold text-fg">Pro tip: </span>
                        {sec.tip}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Key Takeaways */}
              <div className="mt-8 rounded-2xl bg-inset p-5">
                <div className="text-xs font-semibold uppercase tracking-wider text-fgMuted">
                  Key Takeaways
                </div>
                <ul className="mt-3 space-y-2 text-xs text-fgSecondary sm:text-[13px]">
                  {currentLesson.takeaways.map((t) => (
                    <li key={t} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" />
                      <span>{t}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Bottom Navigation Bar */}
              <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  disabled={step.index === 0}
                  onClick={() => goToStep({ kind: "lesson", index: Math.max(0, step.index - 1) })}
                  className="inline-flex items-center gap-1.5 rounded-full bg-inset px-4 py-2.5 text-xs font-medium text-fg transition hover:bg-elevated disabled:opacity-40"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Previous
                </button>
                <button
                  type="button"
                  onClick={() => handleCompleteLesson(step.index)}
                  className="inline-flex items-center gap-2 rounded-full bg-cta px-6 py-2.5 text-xs font-semibold text-ctaFg transition hover:bg-ctaHover"
                >
                  {step.index + 1 < track.lessons.length
                    ? t("learn.markComplete")
                    : t("learn.takeQuiz")}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </article>
          )}

          {/* QUIZ VIEW */}
          {step.kind === "quiz" && (
            <section className="rounded-3xl bg-surface p-5 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-full bg-inset px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-wider text-fgSecondary">
                  Knowledge Check
                </span>
                <span className="font-mono text-[11px] text-fgMuted">
                  Pass score: 75% ({Math.ceil(track.quiz.length * 0.75)}/{track.quiz.length})
                </span>
              </div>

              <h2 className="mt-4 text-2xl font-semibold tracking-tight text-fg">
                {track.title} — Quiz
              </h2>
              <p className="mt-1.5 text-sm text-fgSecondary">
                Answer all {track.quiz.length} questions below. Instant explanations appear after
                grading, and you can retry anytime.
              </p>

              {(quizSubmitted && lastScore !== null) && (
                <div
                  className={`mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3.5 text-xs ${
                    lastScore >= 75 ? "text-success" : "text-danger"
                  }`}
                  style={{
                    backgroundColor: lastScore >= 75 ? "var(--success-bg)" : "var(--danger-bg)",
                  }}
                >
                  <div className="flex items-center gap-2 font-semibold">
                    {lastScore >= 75 ? (
                      <CheckCircle2 className="h-4 w-4" />
                    ) : (
                      <XCircle className="h-4 w-4" />
                    )}
                    <span>
                      Score: {lastScore}% —{" "}
                      {lastScore >= 75
                        ? "Passed! Your certificate step is unlocked."
                        : "Almost there — review the explanations and try again."}
                    </span>
                  </div>
                  {lastScore < 75 && (
                    <button
                      type="button"
                      onClick={handleRetryQuiz}
                      className="inline-flex items-center gap-1 rounded-full bg-surface px-3 py-1 text-[11px] font-medium text-fg"
                    >
                      <RotateCcw className="h-3 w-3" />
                      {t("learn.retryQuiz")}
                    </button>
                  )}
                </div>
              )}

              <div className="mt-6 space-y-5">
                {track.quiz.map((q, qIdx) => {
                  const selected = answers[q.id];
                  const isCorrect = quizSubmitted && selected === q.correctIndex;
                  const isWrong = quizSubmitted && selected !== q.correctIndex;
                  return (
                    <div key={q.id} className="rounded-2xl bg-inset p-5">
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="text-sm font-semibold leading-snug text-fg">
                          <span className="mr-2 font-mono text-xs text-fgMuted">
                            {String(qIdx + 1).padStart(2, "0")}.
                          </span>
                          {q.prompt}
                        </h3>
                        {isCorrect && <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />}
                        {isWrong && <XCircle className="h-4 w-4 shrink-0 text-danger" />}
                      </div>

                      <div className="mt-3.5 space-y-2">
                        {q.options.map((opt, oIdx) => {
                          const isPicked = selected === oIdx;
                          const showAsCorrect = quizSubmitted && oIdx === q.correctIndex;
                          const showAsWrong = quizSubmitted && isPicked && oIdx !== q.correctIndex;
                          return (
                            <button
                              key={opt}
                              type="button"
                              disabled={quizSubmitted}
                              onClick={() =>
                                setAnswers((prev) => ({
                                  ...prev,
                                  [q.id]: oIdx,
                                }))
                              }
                              className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-xs transition sm:text-[13px] ${
                                showAsCorrect
                                  ? "bg-success/15 text-fg font-medium"
                                  : showAsWrong
                                    ? "bg-danger/15 text-fg"
                                    : isPicked
                                      ? "bg-cta text-ctaFg font-medium"
                                      : "bg-surface text-fgSecondary hover:bg-elevated hover:text-fg"
                              }`}
                            >
                              <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-canvas/20 font-mono text-[10px]">
                                {String.fromCharCode(65 + oIdx)}
                              </span>
                              <span>{opt}</span>
                            </button>
                          );
                        })}
                      </div>

                      {quizSubmitted && (
                        <div className="mt-3 rounded-xl bg-surface px-4 py-3 text-xs leading-relaxed text-fgSecondary">
                          <span className="font-semibold text-fg">Explanation: </span>
                          {q.explanation}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() =>
                    goToStep({ kind: "lesson", index: Math.max(0, track.lessons.length - 1) })
                  }
                  className="inline-flex items-center gap-1.5 rounded-full bg-inset px-4 py-2.5 text-xs font-medium text-fg hover:bg-elevated"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back to Lessons
                </button>

                <div className="flex flex-wrap items-center gap-2">
                  {quizSubmitted && !effectiveQuizPassed && (
                    <button
                      type="button"
                      onClick={handleRetryQuiz}
                      className="inline-flex items-center gap-1.5 rounded-full bg-inset px-5 py-2.5 text-xs font-medium text-fg hover:bg-elevated"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      {t("learn.retryQuiz")}
                    </button>
                  )}

                  {!quizSubmitted ? (
                    <button
                      type="button"
                      disabled={!allQuestionsAnswered}
                      onClick={handleGradeQuiz}
                      className="inline-flex items-center gap-2 rounded-full bg-cta px-6 py-2.5 text-xs font-semibold text-ctaFg transition hover:bg-ctaHover disabled:opacity-40"
                    >
                      {t("learn.submitQuiz")}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  ) : effectiveQuizPassed ? (
                    <button
                      type="button"
                      onClick={() => goToStep({ kind: "certificate" })}
                      className="inline-flex items-center gap-2 rounded-full bg-cta px-6 py-2.5 text-xs font-semibold text-ctaFg transition hover:bg-ctaHover"
                    >
                      Continue to Certificate
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  ) : null}
                </div>
              </div>
            </section>
          )}

          {/* CERTIFICATE CLAIM VIEW */}
          {step.kind === "certificate" && (
            <section className="space-y-5">
              <div className="rounded-3xl bg-surface p-5 sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full bg-inset px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-wider text-fgSecondary">
                    ERC-5192 Verifiable Credential
                  </span>
                  <span className="font-mono text-[11px] text-fgMuted">
                    {track.certificateCategory} · +{track.xp} XP
                  </span>
                </div>

                <h2 className="mt-4 text-2xl font-semibold tracking-tight text-fg">
                  {track.certificateTitle}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-fgSecondary">
                  Issued by <strong className="text-fg">{track.issuerName}</strong> and pinned to
                  CIDv1 IPFS. Once claimed, it appears on your Portfolio, unlocks the{" "}
                  <strong className="text-fg">SphereX Scholar</strong> achievement, and gets a
                  public verification link.
                </p>

                {/* Readiness Checklist */}
                <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
                  <div className="flex items-center justify-between rounded-2xl bg-inset px-4 py-3 text-xs">
                    <span className="text-fgSecondary">
                      Lessons Completed ({doneCount}/{track.lessons.length})
                    </span>
                    {allLessonsDone ? (
                      <CheckCircle2 className="h-4 w-4 text-success" />
                    ) : (
                      <button
                        type="button"
                        onClick={() => goToStep({ kind: "lesson", index: 0 })}
                        className="font-medium text-fg underline"
                      >
                        Finish
                      </button>
                    )}
                  </div>
                  <div className="flex items-center justify-between rounded-2xl bg-inset px-4 py-3 text-xs">
                    <span className="text-fgSecondary">
                      Knowledge Check Quiz ({progress?.quizBestScore ?? 0}%)
                    </span>
                    {quizPassed ? (
                      <CheckCircle2 className="h-4 w-4 text-success" />
                    ) : (
                      <button
                        type="button"
                        onClick={() => goToStep({ kind: "quiz" })}
                        className="font-medium text-fg underline"
                      >
                        Take Quiz
                      </button>
                    )}
                  </div>
                </div>

                {certCode ? (
                  <div className="mt-6 space-y-4 rounded-2xl bg-inset p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-sm font-semibold text-success">
                        <ShieldCheck className="h-5 w-5" />
                        Certificate Minted to Your Portfolio
                      </div>
                      <span className="rounded-md bg-surface px-2.5 py-1 font-mono text-[11px] font-medium text-fg">
                        {certCode}
                      </span>
                    </div>

                    {existingCert && (
                      <div className="font-mono text-[11px] text-fgMuted">
                        IPFS: {shortCid(existingCert.ipfsCid)} · Recipient:{" "}
                        {existingCert.recipientHandle}.teiza
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2.5 pt-1">
                      {existingCert && (
                        <button
                          type="button"
                          onClick={() => setPreviewCert(existingCert)}
                          className="inline-flex items-center gap-1.5 rounded-full bg-cta px-5 py-2.5 text-xs font-semibold text-ctaFg hover:bg-ctaHover"
                        >
                          <Award className="h-3.5 w-3.5" />
                          Preview &amp; Download
                        </button>
                      )}
                      <Link
                        href={`/verify/${certCode}`}
                        className="inline-flex items-center gap-1.5 rounded-full bg-surface px-4 py-2.5 text-xs font-medium text-fg hover:bg-elevated"
                      >
                        Verify Link
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Link>
                      <Link
                        href="/app?tab=portfolio"
                        className="inline-flex items-center gap-1.5 rounded-full bg-surface px-4 py-2.5 text-xs font-medium text-fg hover:bg-elevated"
                      >
                        View in Portfolio
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                ) : (
                  <div className="mt-6 space-y-4">
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-fgSecondary">
                        {track.proofPrompt}
                      </label>
                      <div className="flex flex-col gap-2 sm:flex-row">
                        <input
                          type="text"
                          value={proofNote}
                          onChange={(e) => {
                            setProofNote(e.target.value);
                            setContractCheck(null);
                          }}
                          placeholder="0x... contract address, https://... or short note (optional)"
                          className="w-full rounded-xl bg-inset px-4 py-3 text-xs text-fg outline-none placeholder:text-fgMuted"
                        />
                        {/^0x[a-fA-F0-9]{40}$/.test(proofNote.trim()) && (
                          <button
                            type="button"
                            disabled={verifyingContract}
                            onClick={async () => {
                              setVerifyingContract(true);
                              setContractCheck(null);
                              try {
                                const res = await fetch("/api/verify-contract", {
                                  method: "POST",
                                  headers: { "content-type": "application/json" },
                                  body: JSON.stringify({ address: proofNote.trim() }),
                                });
                                const json = (await res.json()) as {
                                  ok?: boolean;
                                  isContract?: boolean;
                                  bytecodeBytes?: number;
                                  explorerUrl?: string;
                                  error?: string;
                                };
                                if (!res.ok || !json.ok) {
                                  setContractCheck({
                                    ok: false,
                                    message: json.error || "Could not verify address on TEIZA Devnet.",
                                  });
                                } else if (json.isContract) {
                                  setContractCheck({
                                    ok: true,
                                    isContract: true,
                                    bytecodeBytes: json.bytecodeBytes,
                                    explorerUrl: json.explorerUrl,
                                    message: `Verified deployed contract (${json.bytecodeBytes} bytes) on TEIZA Devnet.`,
                                  });
                                } else {
                                  setContractCheck({
                                    ok: false,
                                    isContract: false,
                                    explorerUrl: json.explorerUrl,
                                    message: "No contract bytecode found at this address on TEIZA Devnet.",
                                  });
                                }
                              } catch {
                                setContractCheck({
                                  ok: false,
                                  message: "Network error while checking TEIZA Devnet RPC.",
                                });
                              } finally {
                                setVerifyingContract(false);
                              }
                            }}
                            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-inset px-4 py-3 text-xs font-medium text-fg transition hover:bg-elevated disabled:opacity-50"
                          >
                            <ShieldCheck className="h-3.5 w-3.5" />
                            {verifyingContract ? "Checking..." : "Verify on TEIZA"}
                          </button>
                        )}
                      </div>
                      {contractCheck && (
                        <div
                          className={`mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-xs ${
                            contractCheck.ok && contractCheck.isContract
                              ? "text-success"
                              : "bg-inset text-fgSecondary"
                          }`}
                          style={
                            contractCheck.ok && contractCheck.isContract
                              ? { backgroundColor: "var(--success-bg)" }
                              : undefined
                          }
                        >
                          <span>{contractCheck.message}</span>
                          {contractCheck.explorerUrl && (
                            <a
                              href={contractCheck.explorerUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 font-mono text-[10px] underline"
                            >
                              Blockscout
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </div>
                      )}
                    </div>

                    {mintError && (
                      <div
                        className="rounded-xl px-4 py-3 text-xs text-danger"
                        style={{ backgroundColor: "var(--danger-bg)" }}
                      >
                        {mintError}
                      </div>
                    )}

                    {!address ? (
                      <Link
                        href={`/signin?next=${encodeURIComponent(`/learn/${slug}?step=certificate`)}`}
                        className="inline-flex items-center gap-2 rounded-full bg-cta px-6 py-3 text-xs font-semibold text-ctaFg hover:bg-ctaHover"
                      >
                        <Wallet className="h-4 w-4" />
                        Sign In to Claim Certificate
                      </Link>
                    ) : !profile ? (
                      <Link
                        href="/app?tab=passport"
                        className="inline-flex items-center gap-2 rounded-full bg-cta px-6 py-3 text-xs font-semibold text-ctaFg hover:bg-ctaHover"
                      >
                        Claim .teiza Passport First
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    ) : (
                      <button
                        type="button"
                        disabled={!quizPassed || minting}
                        onClick={handleMintCertificate}
                        className="inline-flex items-center gap-2 rounded-full bg-cta px-6 py-3 text-xs font-semibold text-ctaFg transition hover:bg-ctaHover disabled:opacity-40"
                      >
                        <Award className="h-4 w-4" />
                        {minting
                          ? "Pinning to IPFS & Minting..."
                          : quizPassed
                            ? "Mint Verifiable Certificate to Portfolio"
                            : "Pass the Quiz to Unlock Certificate"}
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Recommended Next Opportunity */}
              {nextOpp && (
                <Link
                  href={`/earn/${nextOpp.id}`}
                  className="flex flex-col justify-between gap-3 rounded-3xl bg-surface p-6 transition hover:bg-elevated sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-wider text-success">
                      Recommended Next Opportunity
                    </div>
                    <h3 className="mt-1.5 text-base font-semibold text-fg">{nextOpp.title}</h3>
                    <p className="mt-0.5 text-xs text-fgMuted">
                      Put your new certificate to work with {nextOpp.sponsorName}
                    </p>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-inset px-4 py-2 text-xs font-medium text-fg">
                    Open Listing
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </Link>
              )}
            </section>
          )}
        </div>
      </main>

      {previewCert && (
        <CertificateModal cert={previewCert} onClose={() => setPreviewCert(null)} />
      )}
    </div>
  );
}
