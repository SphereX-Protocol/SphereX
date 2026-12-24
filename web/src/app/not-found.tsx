import Link from "next/link";
import { ArrowRight, BookOpen, GraduationCap, Home } from "lucide-react";
import { SphereXLogo } from "@/components/SphereXLogo";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 text-center text-fg">
      <SphereXLogo className="h-14 w-14 text-fg" />
      <div className="mt-6 rounded-full bg-surface px-3 py-1 font-mono text-[11px] font-medium uppercase tracking-wider text-fgMuted">
        404 · Not Found
      </div>
      <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
        Page Not Found
      </h1>
      <p className="mt-2 max-w-md text-sm text-fgSecondary">
        The link may have moved, or this bounty, profile, or certificate code does not exist on
        SphereX.
      </p>

      <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-full bg-cta px-5 py-2.5 text-xs font-semibold text-ctaFg transition hover:bg-ctaHover"
        >
          <Home className="h-3.5 w-3.5" />
          Back Home
        </Link>
        <Link
          href="/app"
          className="inline-flex items-center gap-1.5 rounded-full bg-surface px-5 py-2.5 text-xs font-medium text-fg transition hover:bg-elevated"
        >
          Explore Earn
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
        <Link
          href="/learn"
          className="inline-flex items-center gap-1.5 rounded-full bg-surface px-4 py-2.5 text-xs font-medium text-fgSecondary transition hover:bg-elevated hover:text-fg"
        >
          <GraduationCap className="h-3.5 w-3.5" />
          Learn
        </Link>
        <Link
          href="/docs"
          className="inline-flex items-center gap-1.5 rounded-full bg-surface px-4 py-2.5 text-xs font-medium text-fgSecondary transition hover:bg-elevated hover:text-fg"
        >
          <BookOpen className="h-3.5 w-3.5" />
          Docs
        </Link>
      </div>
    </div>
  );
}
