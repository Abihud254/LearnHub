import { NextResponse } from "next/server";
import { z } from "zod";
import { getApiUser } from "@/lib/api-user";
import { saveQuizAnswer } from "@/lib/db";

const schema = z.object({
  attemptId: z.number().int().positive(),
  questionId: z.number().int().positive(),
  optionId: z.number().int().positive(),
});

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid answer." }, { status: 400 });
  }
  const user = await getApiUser();
  if (!user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  try {
    await saveQuizAnswer(
      user.id,
      parsed.data.attemptId,
      parsed.data.questionId,
      parsed.data.optionId,
    );
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof Error && error.message === "Attempt has expired") {
      return NextResponse.json({ error: "The attempt has expired." }, { status: 410 });
    }
    if (error instanceof Error && error.message === "Invalid answer") {
      return NextResponse.json({ error: "Invalid answer." }, { status: 400 });
    }
    throw error;
  }
}
