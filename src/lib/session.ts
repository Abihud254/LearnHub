import { errors, SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "learnhub_session";

type SessionPayload = {
  userId: number;
  phone: string;
  role: "learner" | "admin";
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

export async function createSession(payload: SessionPayload) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecret());
}

export async function verifySession(token?: string) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecret(), {
      algorithms: ["HS256"],
    });
    if (
      typeof payload.userId !== "number" ||
      typeof payload.phone !== "string" ||
      (payload.role !== "learner" && payload.role !== "admin")
    ) {
      return null;
    }
    return {
      userId: payload.userId,
      phone: payload.phone,
      role: payload.role,
    };
  } catch (error) {
    if (error instanceof errors.JOSEError) return null;
    throw error;
  }
}
