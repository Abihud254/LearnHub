import Link from "next/link";
import { getCurrentUser } from "@/lib/current-user";
import { getCertificatesForUser } from "@/lib/db";

export default async function CertificatesPage() {
  const user = await getCurrentUser();
  const certificates = await getCertificatesForUser(user.id);
  return (
    <div className="px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <h1 className="text-3xl font-bold">Certificates</h1>
        <p className="mt-2 text-[#65736b]">
          Certificates are issued when every lesson in a course is passed.
        </p>
        {certificates.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-[#bdc9c1] bg-white px-5 py-10 text-center text-[#65736b]">
            Complete every lesson in a course to earn your first certificate.
          </div>
        ) : (
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {certificates.map((certificate) => (
              <article
                key={certificate.id}
                className="rounded-2xl border border-[#dce6df] bg-white p-5 shadow-sm"
              >
                <p className="text-sm font-semibold text-[#111111]">
                  {certificate.course_level}
                </p>
                <h2 className="mt-2 text-xl font-bold">
                  {certificate.course_title}
                </h2>
                <p className="mt-2 text-sm text-[#65736b]">
                  Issued {new Date(`${certificate.issued_at}Z`).toLocaleDateString()}
                </p>
                <p className="mt-3 font-mono text-sm font-bold tracking-[0.12em]">
                  {certificate.code}
                </p>
                <div className="mt-5 flex gap-3">
                  <Link
                    href={`/certificates/${certificate.code}/print`}
                    className="rounded-lg bg-[#111111] px-4 py-2 text-sm font-semibold text-white"
                  >
                    Print
                  </Link>
                  <Link
                    href={`/verify/${certificate.code}`}
                    className="rounded-lg border border-[#111111] px-4 py-2 text-sm font-semibold text-[#111111]"
                  >
                    Verify
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
