import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createUser } from "@/lib/db";
import { createSession, SESSION_COOKIE } from "@/lib/session";

const schema = z.object({
  phone: z.string().regex(/^[71]\d{8}$/),
});

export async function POST(request: Request) {
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json({ error: "Not available." }, { status: 404 });
  }
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Enter 9 digits starting with 7 or 1." },
      { status: 400 },
    );
  }
  const user = await createUser(`+254${parsed.data.phone}`);
  if (!user) {
    return NextResponse.json(
      { error: "Unable to create development user." },
      { status: 500 },
    );
  }
  const session = await createSession({
    userId: user.id,
    phone: user.phone,
    role: user.role === "admin" ? "admin" : "learner",
  });
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, session, {
    httpOnly: true,
    secure: false,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return NextResponse.json({ ok: true });
}
