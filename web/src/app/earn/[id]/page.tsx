import { OpportunityDetailPage } from "@/components/OpportunityDetailPage";
import { fetchTeizaDevnetStatus } from "@/lib/teiza";

export const dynamic = "force-dynamic";

export default async function EarnDetailRoute({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const network = await fetchTeizaDevnetStatus().catch(() => null);
  return <OpportunityDetailPage id={id} initialNetwork={network} />;
}
