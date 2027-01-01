import Link from "next/link";

export default function AdminPage() {
  return (
    <div>
      <h1 className="text-3xl font-bold">Course Builder</h1>
      <p className="mt-2 text-[#65736b]">Create one course, add its lessons, then add quizzes for those lessons before moving to the next course.</p>
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <Link href="/admin/courses" className="rounded-2xl border border-[#dce6df] bg-white p-5 transition hover:-translate-y-1 hover:shadow-lg"><span className="text-sm font-bold text-[#196c4b]">Step 1</span><h2 className="mt-2 text-xl font-bold">Create course</h2><p className="mt-2 text-sm text-[#65736b]">Set the title, level, description, and course order.</p></Link>
        <Link href="/admin/lessons" className="rounded-2xl border border-[#dce6df] bg-white p-5 transition hover:-translate-y-1 hover:shadow-lg"><span className="text-sm font-bold text-[#196c4b]">Step 2</span><h2 className="mt-2 text-xl font-bold">Add lessons</h2><p className="mt-2 text-sm text-[#65736b]">Add every lesson under the course you just created.</p></Link>
        <Link href="/admin/quizzes" className="rounded-2xl border border-[#dce6df] bg-white p-5 transition hover:-translate-y-1 hover:shadow-lg"><span className="text-sm font-bold text-[#196c4b]">Step 3</span><h2 className="mt-2 text-xl font-bold">Add quizzes</h2><p className="mt-2 text-sm text-[#65736b]">Create a quiz for each lesson, then start the next course.</p></Link>
      </div>
    </div>
  );
}
