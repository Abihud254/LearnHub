import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createUser } from "@/lib/db";
import { SESSION_COOKIE, verifySession } from "@/lib/session";
import SignedInShell from "./signed-in-shell";

export const instant = false;

export default async function SignedInLayout({
  children,
}: {
  children: ReactNode;
}) {
  const cookieStore = await cookies();
  const session = await verifySession(cookieStore.get(SESSION_COOKIE)?.value);
  if (!session) redirect("/login");
  const user = await createUser(session.phone);
  if (!user) redirect("/login");

  return (
    <SignedInShell
      userLabel={user.name ?? user.phone}
      isAdmin={session.role === "admin"}
    >
      {children}
    </SignedInShell>
  );
}
