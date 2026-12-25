import { Suspense } from "react";
import { SignInPage } from "@/components/SignInPage";

export default function SignInRoute() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-canvas text-xs text-fgMuted">
          Loading sign in...
        </div>
      }
    >
      <SignInPage />
    </Suspense>
  );
}
