"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { useState } from "react";

const navigation = [
  { label: "Dashboard", href: "/dashboard", icon: "D" },
  { label: "My Learning", href: "/my-learning", icon: "M" },
  { label: "Opportunities", href: "/opportunities", icon: "O" },
  { label: "Certificates", href: "/certificates", icon: "C" },
  { label: "Digital Tools", href: "/digital-tools", icon: "T" },
  { label: "Webinars", href: "/webinars", icon: "W" },
];

const secondaryNavigation = [
  { label: "Settings", href: "/settings", icon: "S" },
  { label: "Support", href: "/support", icon: "?" },
  { label: "FAQ", href: "/faq", icon: "F" },
];

export default function SignedInShell({
  userLabel,
  isAdmin,
  children,
}: {
  userLabel: string;
  isAdmin: boolean;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  async function logOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const allNavigation = isAdmin
    ? [...navigation, { label: "Admin", href: "/admin", icon: "A" }]
    : navigation;
  const sidebar = (
    <div className="flex h-full flex-col bg-[#111111] text-white">
      <Link href="/dashboard" className="flex items-center gap-3 px-5 py-5">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#f4b942] text-sm font-bold text-[#111111]">
          LH
        </span>
        <span>
          <span className="block text-lg font-bold">LearnHub</span>
          <span className="block text-[10px] uppercase tracking-[0.16em] text-[#a9c6ba]">
            Learn. Practice. Grow.
          </span>
        </span>
      </Link>

      <nav className="flex-1 overflow-y-auto px-3 py-4">
        <div className="space-y-1">
          {allNavigation.map((item) => {
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition ${
                  active
                    ? "bg-white text-[#111111]"
                    : "text-[#d8e8e2] hover:bg-white/10"
                }`}
              >
                <span className="grid h-7 w-7 place-items-center rounded-md border border-current text-xs">
                  {item.icon}
                </span>
                {item.label}
              </Link>
            );
          })}
        </div>
        <div className="my-4 border-t border-white/15" />
        <div className="space-y-1">
          {secondaryNavigation.map((item) => {
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition ${
                  active
                    ? "bg-white text-[#111111]"
                    : "text-[#d8e8e2] hover:bg-white/10"
                }`}
              >
                <span className="grid h-7 w-7 place-items-center rounded-md border border-current text-xs">
                  {item.icon}
                </span>
                {item.label}
              </Link>
            );
          })}
          <button
            type="button"
            onClick={logOut}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold text-[#ffd3ce] transition hover:bg-white/10"
          >
            <span className="grid h-7 w-7 place-items-center rounded-md border border-current text-xs">
              X
            </span>
            Log out
          </button>
        </div>
      </nav>
    </div>
  );

  return (
    <div className="min-h-screen bg-[transparent] text-[#17221b]">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 md:block">
        {sidebar}
      </aside>
      {open ? (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-black/40"
          />
          <aside className="relative h-full w-72 max-w-[82vw] shadow-2xl">
            {sidebar}
          </aside>
        </div>
      ) : null}

      <div className="min-h-screen md:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-white/60 bg-white/80 px-4 backdrop-blur-xl sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Open menu"
              onClick={() => setOpen(true)}
              className="grid h-10 w-10 place-items-center rounded-lg border border-[#dce6df] text-lg md:hidden"
            >
              =
            </button>
            <div className="hidden items-center gap-4 text-sm font-semibold text-[#65736b] sm:flex">
              <Link href="/data-policy" className="hover:text-[#111111]">
                Data Policy
              </Link>
              <Link href="/terms" className="hover:text-[#111111]">
                Terms
              </Link>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-4">
            <button
              type="button"
              aria-label="Support"
              onClick={() => router.push("/support")}
              className="grid h-10 w-10 place-items-center rounded-lg border border-[#dce6df] text-sm"
            >
              !
            </button>
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold">{userLabel}</p>
              <p className="text-xs text-[#65736b]">Learner</p>
            </div>
            <span className="rounded-lg border border-[#dce6df] px-3 py-2 text-sm font-semibold">
              English
            </span>
          </div>
        </header>

        <main className="min-h-[calc(100vh-8rem)]">{children}</main>

        <footer className="border-t border-[#dce6df] bg-white px-4 py-6 text-sm text-[#65736b] sm:px-6">
          <div className="mx-auto flex max-w-6xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p>© {new Date().getFullYear()} LearnHub. Learn. Practice. Grow.</p>
            <div className="flex gap-4">
              <Link href="/data-policy" className="hover:text-[#111111]">
                Data Policy
              </Link>
              <Link href="/terms" className="hover:text-[#111111]">
                Terms
              </Link>
            </div>
          </div>
        </footer>
      </div>

      <button
        type="button"
        aria-label="Open support"
        onClick={() => router.push("/support")}
        className="fixed bottom-5 right-5 z-40 grid h-14 w-14 place-items-center rounded-full bg-[#111111] text-xl font-bold text-white shadow-xl transition hover:bg-[#000000]"
      >
        ?
      </button>
    </div>
  );
}
