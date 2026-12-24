import { PublicProfilePage } from "@/components/PublicProfilePage";

export default async function UserProfileRoute({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  const { handle } = await params;
  return <PublicProfilePage handle={handle} />;
}
