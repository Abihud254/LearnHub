import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/current-user";
import { getCertificateByCodeForUser } from "@/lib/db";
import PrintCertificate from "./print-certificate";

export default async function PrintCertificatePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const user = await getCurrentUser();
  const certificate = await getCertificateByCodeForUser(user.id, code);
  if (!certificate) notFound();
  return <PrintCertificate certificate={certificate} />;
}
