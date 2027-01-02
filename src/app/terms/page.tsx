import BackButton from "@/app/_components/back-button";

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[transparent] px-4 py-10"><div className="mx-auto max-w-3xl"><BackButton /></div><article className="mx-auto mt-4 max-w-3xl rounded-2xl border border-[#dce6df] bg-white p-6 sm:p-8"><h1 className="text-3xl font-bold">Terms of Use</h1><p className="mt-4 leading-7 text-[#65736b]">By using LearnHub, you agree to use the platform for lawful learning and professional development. You may not misuse accounts, copy protected course material for resale, interfere with quizzes, or attempt to access another learner's data.</p><h2 className="mt-6 text-xl font-bold">Learning and certificates</h2><p className="mt-2 leading-7 text-[#65736b]">Course progress and certificates are recorded for your LearnHub account. Certificates confirm completion within this platform and may be verified using the certificate code.</p><h2 className="mt-6 text-xl font-bold">Support</h2><p className="mt-2 leading-7 text-[#65736b]">Questions about access or account use can be directed to 0707160892.</p></article></div>
  );
}
