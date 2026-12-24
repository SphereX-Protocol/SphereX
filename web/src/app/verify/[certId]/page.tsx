import { VerifyCertificatePage } from "@/components/VerifyCertificatePage";

export default async function VerifyCertRoute({
  params,
}: {
  params: Promise<{ certId: string }>;
}) {
  const { certId } = await params;
  return <VerifyCertificatePage certId={certId} />;
}
