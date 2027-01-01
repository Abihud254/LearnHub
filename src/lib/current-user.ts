import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createUser } from "@/lib/db";
import { SESSION_COOKIE, verifySession } from "@/lib/session";

export async function getCurrentUser() {
  const cookieStore = await cookies();
  const session = await verifySession(cookieStore.get(SESSION_COOKIE)?.value);
  if (!session) redirect("/login");
  const user = await createUser(session.phone);
  if (!user) redirect("/login");
  return { ...user, role: session.role };
}
