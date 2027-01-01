import { cookies } from "next/headers";
import { createUser } from "@/lib/db";
import { SESSION_COOKIE, verifySession } from "@/lib/session";

export async function getApiUser() {
  const cookieStore = await cookies();
  const session = await verifySession(cookieStore.get(SESSION_COOKIE)?.value);
  if (!session) return null;
  const user = await createUser(session.phone);
  if (!user) return null;
  return { ...user, role: session.role };
}
