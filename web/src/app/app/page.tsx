import { Suspense } from "react";
import { SphereXApp } from "@/components/SphereXApp";
import { fetchTeizaDevnetStatus } from "@/lib/teiza";

export const dynamic = "force-dynamic";

export default async function AppPage() {
  const network = await fetchTeizaDevnetStatus().catch(() => null);
  return (
    <Suspense fallback={<div className="min-h-screen bg-canvas" />}>
      <SphereXApp initialNetwork={network} />
    </Suspense>
  );
}
