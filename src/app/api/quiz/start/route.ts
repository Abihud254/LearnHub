import { NextResponse } from "next/server";
import { z } from "zod";
import { getApiUser } from "@/lib/api-user";
import { getLessonForReader, getQuizForLesson, startQuizAttempt } from "@/lib/db";
import { getCourseUnlock, getLessonUnlock } from "@/lib/unlock";

const schema = z.object({
  courseSlug: z.string().min(1),
  lessonId: z.string().min(1),
});

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid quiz request." }, { status: 400 });
  }
  const user = await getApiUser();
  if (!user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const lesson = await getLessonForReader(parsed.data.courseSlug, parsed.data.lessonId);
  if (!lesson) return NextResponse.json({ error: "Lesson not found." }, { status: 404 });
  const courseUnlock = await getCourseUnlock(user.id, lesson.course_id);
  const lessonUnlock = await getLessonUnlock(user.id, lesson.id);
  if (!courseUnlock.unlocked || !lessonUnlock.unlocked) {
    return NextResponse.json({ error: "Lesson is locked." }, { status: 403 });
  }
  const quiz = await getQuizForLesson(lesson.id);
  try {
    const attempt = await startQuizAttempt(user.id, lesson.id, quiz.id);
    if (!attempt) throw new Error("Unable to start attempt");
    return NextResponse.json({
      attemptId: attempt.id,
      deadline: attempt.expires_at,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "Attempt limit reached") {
      return NextResponse.json(
        { error: "You have used all attempts for this quiz." },
        { status: 429 },
      );
    }
    throw error;
  }
}
