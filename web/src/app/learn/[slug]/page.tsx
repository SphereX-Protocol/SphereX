import { LearnTrackPage } from "@/components/LearnTrackPage";

export default async function LearnTrackRoute({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ step?: string }>;
}) {
  const { slug } = await params;
  const { step } = await searchParams;
  const initialStep =
    step === "quiz" || step === "certificate" ? step : undefined;
  return <LearnTrackPage slug={slug} initialStep={initialStep} />;
}
