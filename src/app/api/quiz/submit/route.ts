import { NextResponse } from "next/server";
import { z } from "zod";
import { getApiUser } from "@/lib/api-user";
import { submitQuizAttempt } from "@/lib/db";

const schema = z.object({
  attemptId: z.number().int().positive(),
});

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid attempt." }, { status: 400 });
  }
  const user = await getApiUser();
  if (!user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  try {
    const result = await submitQuizAttempt(user.id, parsed.data.attemptId);
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof Error && error.message === "Attempt has expired") {
      return NextResponse.json({ error: "The attempt has expired." }, { status: 410 });
    }
    if (error instanceof Error && error.message === "Answer missing") {
      return NextResponse.json(
        { error: "Answer every question before submitting." },
        { status: 400 },
      );
    }
    throw error;
  }
}
