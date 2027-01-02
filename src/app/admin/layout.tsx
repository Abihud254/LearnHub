import type { ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/current-user";

export const instant = false;

export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await getCurrentUser();
  if (user.role !== "admin") redirect("/dashboard");
  return (
    <div className="min-h-screen bg-[transparent] text-[#17221b]">
      <header className="border-b border-white/40 bg-white/80 px-5 py-4 text-[#111111] backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <Link href="/admin" className="text-xl font-bold">LearnHub Admin</Link>
          <nav className="flex gap-4 text-sm font-semibold">
            <Link href="/admin/courses">Course Builder</Link>
            <Link href="/admin/lessons">Lessons</Link>
            <Link href="/admin/quizzes">Quizzes</Link>
            <Link href="/admin/content">Portal Content</Link>
            <Link href="/dashboard">Back to site</Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
    </div>
  );
}
