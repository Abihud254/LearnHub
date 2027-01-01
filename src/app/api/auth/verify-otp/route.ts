import { createHash } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createUser, verifyOtpCode } from "@/lib/db";
import { createOtpCookie, OTP_COOKIE, verifyOtpCookie } from "@/lib/otp-cookie";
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
  const cookieStore = await cookies();
  const otpCookie = await verifyOtpCookie(
    cookieStore.get(OTP_COOKIE)?.value,
  );
  let result:
    | {
        status: "verified";
        user: NonNullable<Awaited<ReturnType<typeof createUser>>>;
      }
    | { status: "missing" | "expired" | "locked" | "wrong"; attemptsRemaining?: number };
  if (otpCookie) {
    if (new Date(otpCookie.expiresAt).getTime() <= Date.now()) {
      cookieStore.delete(OTP_COOKIE);
      result = { status: "expired" };
    } else if (otpCookie.attempts >= 5) {
      result = { status: "locked" };
    } else if (otpCookie.codeHash !== codeHash) {
      const attempts = otpCookie.attempts + 1;
      const nextCookie = await createOtpCookie({
        codeHash: otpCookie.codeHash,
        expiresAt: otpCookie.expiresAt,
        attempts,
      });
      cookieStore.set(OTP_COOKIE, nextCookie, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 5 * 60,
      });
      result =
        attempts >= 5
          ? { status: "locked" }
          : { status: "wrong", attemptsRemaining: 5 - attempts };
    } else {
      cookieStore.delete(OTP_COOKIE);
      const user = await createUser(fullPhone);
      if (!user) throw new Error("Unable to create user");
      result = { status: "verified", user };
    }
  } else {
    result = await verifyOtpCode(fullPhone, codeHash);
  }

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
    role: result.user.role === "admin" ? "admin" : "learner",
  });
  cookieStore.set(SESSION_COOKIE, session, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return NextResponse.json({ ok: true });
}
