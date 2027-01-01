import { createHash } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { verifyOtpCode } from "@/lib/db";
import { createSession, SESSION_COOKIE } from "@/lib/session";

const verifyOtpSchema = z.object({
  phone: z.string().regex(/^[71]\d{8}$/),
  code: z.string().regex(/^\d{6}$/),
});

export async function POST(request: Request) {
  const parsed = verifyOtpSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Enter a valid 6-digit one-time code." },
      { status: 400 },
    );
  }

  const fullPhone = `+254${parsed.data.phone}`;
  const codeHash = createHash("sha256")
    .update(parsed.data.code)
    .digest("hex");
  const result = verifyOtpCode(fullPhone, codeHash);

  if (result.status !== "verified") {
    if (result.status === "wrong") {
      return NextResponse.json(
        {
          error: `The code is incorrect. ${result.attemptsRemaining} attempts remaining.`,
        },
        { status: 401 },
      );
    }
    if (result.status === "locked") {
      return NextResponse.json(
        { error: "Too many attempts. Request a new code." },
        { status: 429 },
      );
    }
    if (result.status === "expired") {
      return NextResponse.json(
        { error: "The code expired. Request a new one." },
        { status: 410 },
      );
    }
    return NextResponse.json(
      { error: "Request a new code before continuing." },
      { status: 404 },
    );
  }

  const session = await createSession({
    userId: result.user.id,
    phone: result.user.phone,
  });
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, session, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return NextResponse.json({ ok: true });
}
