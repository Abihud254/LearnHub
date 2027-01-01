"use client";

type Certificate = {
  code: string;
  issued_at: string;
  course_title: string;
  course_level: string;
  user_name: string | null;
  phone: string;
};

export default function PrintCertificate({
  certificate,
}: {
  certificate: Certificate;
}) {
  return (
    <div className="min-h-screen bg-white px-4 py-8 text-[#17221b]">
      <button
        type="button"
        onClick={() => window.print()}
        className="mb-5 rounded-lg bg-[#196c4b] px-5 py-3 font-semibold text-white print:hidden"
      >
        Print certificate
      </button>
      <section className="mx-auto max-w-4xl border-[12px] border-[#196c4b] p-8 text-center sm:p-12">
        <p className="text-sm font-bold uppercase tracking-[0.22em] text-[#196c4b]">
          LearnHub
        </p>
        <h1 className="mt-8 text-4xl font-bold">Certificate of Completion</h1>
        <p className="mt-8 text-[#65736b]">This certifies that</p>
        <p className="mt-3 text-3xl font-bold">
          {certificate.user_name ?? certificate.phone}
        </p>
        <p className="mt-6 text-[#65736b]">
          has successfully completed every lesson in
        </p>
        <h2 className="mt-3 text-2xl font-bold">{certificate.course_title}</h2>
        <p className="mt-2 text-sm font-semibold text-[#196c4b]">
          {certificate.course_level}
        </p>
        <p className="mt-10 text-sm text-[#65736b]">
          Issued {new Date(`${certificate.issued_at}Z`).toLocaleDateString()}
        </p>
        <p className="mt-6 font-mono text-sm font-bold tracking-[0.14em]">
          Verification code: {certificate.code}
        </p>
      </section>
    </div>
  );
}
