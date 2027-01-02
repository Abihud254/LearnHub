import Link from "next/link";
import { getCurrentUser } from "@/lib/current-user";
import { getDashboardSummary } from "@/lib/db";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  const summary = await getDashboardSummary(user.id);
  const cards = [["Courses", summary.totalCourses], ["In progress", summary.inProgress], ["Lessons completed", summary.completedLessons], ["Quiz average", `${summary.average}%`], ["Certificates", summary.certificates], ["Quiz attempts", summary.attempts]];
  return (
    <div className="px-4 py-8 sm:px-6 lg:px-8"><div className="mx-auto max-w-6xl"><h1 className="text-3xl font-bold">Welcome back{user.name ? `, ${user.name}` : ""}</h1><p className="mt-2 text-[#65736b]">Here is your learning progress and next recommended step.</p><div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{cards.map(([label, value]) => <div key={label} className="rounded-2xl border border-[#dce6df] bg-white p-5 shadow-sm"><p className="text-sm font-semibold text-[#65736b]">{label}</p><p className="mt-2 text-3xl font-bold">{value}</p></div>)}</div><div className="mt-6 rounded-2xl border border-[#dce6df] bg-white p-6"><p className="text-sm font-semibold text-[#111111]">Continue learning</p><h2 className="mt-2 text-2xl font-bold">{summary.nextCourse?.title ?? "You have completed all available courses"}</h2><p className="mt-2 text-[#65736b]">{summary.nextCourse?.description ?? "Review your certificates or revisit a completed lesson."}</p><Link href={summary.nextCourse ? `/my-learning/lessons/${summary.nextCourse.slug}` : "/certificates"} className="mt-5 inline-flex rounded-xl bg-[#111111] px-5 py-3 font-semibold text-white transition hover:-translate-y-0.5 hover:bg-[#000000]">{summary.nextCourse ? "Continue course" : "View certificates"}</Link></div></div></div>
  );
}
