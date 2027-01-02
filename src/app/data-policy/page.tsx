import BackButton from "@/app/_components/back-button";

export default function DataPolicyPage() {
  return (
    <div className="min-h-screen bg-[transparent] px-4 py-10"><div className="mx-auto max-w-3xl"><BackButton /></div><article className="mx-auto mt-4 max-w-3xl rounded-2xl border border-[#dce6df] bg-white p-6 sm:p-8"><h1 className="text-3xl font-bold">Data Policy</h1><p className="mt-4 leading-7 text-[#65736b]">LearnHub collects the phone number, profile name, learning progress, quiz attempts, and preferences needed to provide your student account. We use this information to authenticate you, save progress, issue certificates, and improve the learning experience.</p><h2 className="mt-6 text-xl font-bold">How we use your data</h2><p className="mt-2 leading-7 text-[#65736b]">Your data is used only for LearnHub learning services, account support, and essential security. We do not sell personal information. Access is limited to authorized systems and administrators who need it to operate the platform.</p><h2 className="mt-6 text-xl font-bold">Your choices</h2><p className="mt-2 leading-7 text-[#65736b]">You can update your name and learning preferences in Settings. For account deletion or privacy requests, contact 0707160892.</p></article></div>
  );
}
