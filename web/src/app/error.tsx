"use client";

import Link from "next/link";
import { RotateCcw, Home } from "lucide-react";
import { SphereXLogo } from "@/components/SphereXLogo";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 text-center text-fg">
      <SphereXLogo className="h-12 w-12 text-fg" />
      <div className="mt-6 rounded-full bg-surface px-3 py-1 font-mono text-[11px] font-medium uppercase tracking-wider text-danger">
        Unexpected Error
      </div>
      <h1 className="mt-4 text-2xl font-semibold tracking-tight sm:text-3xl">
        Something went wrong
      </h1>
      <p className="mt-2 max-w-md text-xs leading-relaxed text-fgSecondary sm:text-sm">
        {error.message || "An unexpected client or network error occurred. Try reloading the view."}
      </p>
      {error.digest && (
        <div className="mt-3 font-mono text-[10px] text-fgMuted">Ref: {error.digest}</div>
      )}

      <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5">
        <button
          type="button"
          onClick={() => reset()}
          className="inline-flex items-center gap-2 rounded-full bg-cta px-5 py-2.5 text-xs font-semibold text-ctaFg transition hover:bg-ctaHover"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Try Again
        </button>
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-full bg-surface px-5 py-2.5 text-xs font-medium text-fg transition hover:bg-elevated"
        >
          <Home className="h-3.5 w-3.5" />
          Back Home
        </Link>
      </div>
    </div>
  );
}
