import { jwtVerify, SignJWT } from "jose";

export const OTP_COOKIE = "learnhub_otp";

type OtpPayload = {
  codeHash: string;
  expiresAt: string;
  attempts: number;
};

function getSecret() {
  const secret = process.env.SESSION_SECRET;
  if (!secret && process.env.NODE_ENV === "production") {
    throw new Error("SESSION_SECRET is required in production");
  }
  return new TextEncoder().encode(
    secret ?? "learnhub-development-session-secret-change-me",
  );
}

export async function createOtpCookie(payload: OtpPayload) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setIssuedAt()
    .setExpirationTime(new Date(payload.expiresAt))
    .sign(getSecret());
}

export async function verifyOtpCookie(token?: string) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecret(), {
      algorithms: ["HS256"],
    });
    if (
      typeof payload.codeHash !== "string" ||
      typeof payload.expiresAt !== "string" ||
      typeof payload.attempts !== "number"
    ) {
      return null;
    }
    return {
      codeHash: payload.codeHash,
      expiresAt: payload.expiresAt,
      attempts: payload.attempts,
    };
  } catch {
    return null;
  }
}
