import { createHash, randomInt } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { saveOtp } from "@/lib/db";
import { sendOtpSms } from "@/lib/sms";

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
  saveOtp(fullPhone, codeHash, expiresAt);

  await sendOtpSms(fullPhone, code);
  return NextResponse.json({ ok: true });
}
