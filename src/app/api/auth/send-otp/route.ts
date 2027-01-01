import { createHash, randomInt } from "node:crypto";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { saveOtp } from "@/lib/db";
import { sendOtpSms } from "@/lib/sms";
import { createOtpCookie, OTP_COOKIE } from "@/lib/otp-cookie";

const sendOtpSchema = z.object({
  phone: z.string().regex(/^[71]\d{8}$/),
});

export async function POST(request: Request) {
  const parsed = sendOtpSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Enter 9 digits starting with 7 or 1." },
      { status: 400 },
    );
  }

  const fullPhone = `+254${parsed.data.phone}`;
  const code = randomInt(0, 1_000_000).toString().padStart(6, "0");
  const codeHash = createHash("sha256").update(code).digest("hex");
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();
  await saveOtp(fullPhone, codeHash, expiresAt);

  await sendOtpSms(fullPhone, code);
  const otpCookie = await createOtpCookie({
    codeHash,
    expiresAt,
    attempts: 0,
  });
  const cookieStore = await cookies();
  cookieStore.set(OTP_COOKIE, otpCookie, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 5 * 60,
  });
  return NextResponse.json({ ok: true });
}
