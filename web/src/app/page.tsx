import { LandingPage } from "@/components/LandingPage";
import { fetchTeizaDevnetStatus } from "@/lib/teiza";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const network = await fetchTeizaDevnetStatus().catch(() => null);
  return <LandingPage initialNetwork={network} />;
}
