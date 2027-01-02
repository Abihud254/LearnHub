import { notFound } from "next/navigation";
import { getCertificateByCode } from "@/lib/db";

export const instant = false;

export default async function VerifyCertificatePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const certificate = await getCertificateByCode(code);
  if (!certificate) notFound();
  return (
    <main className="min-h-screen bg-[transparent] px-4 py-10 text-[#17221b]">
      <section className="mx-auto max-w-2xl rounded-2xl border border-[#d6d6d6] bg-white p-6 text-center shadow-sm sm:p-8">
        <p className="text-sm font-semibold text-[#111111]">LearnHub verification</p>
        <h1 className="mt-2 text-3xl font-bold">Certificate verified</h1>
        <p className="mt-4 text-[#65736b]">
          This code belongs to a completed LearnHub course certificate.
        </p>
        <div className="mt-6 rounded-xl bg-[transparent] p-5">
          <p className="text-sm text-[#65736b]">Learner</p>
          <p className="mt-1 text-xl font-bold">
            {certificate.user_name ?? certificate.phone}
          </p>
          <p className="mt-4 text-sm text-[#65736b]">Course</p>
          <p className="mt-1 text-xl font-bold">{certificate.course_title}</p>
          <p className="mt-4 font-mono text-sm font-bold tracking-[0.12em]">
            {certificate.code}
          </p>
          <p className="mt-3 text-sm text-[#65736b]">
            Issued {new Date(`${certificate.issued_at}Z`).toLocaleDateString()}
          </p>
        </div>
      </section>
    </main>
  );
}
