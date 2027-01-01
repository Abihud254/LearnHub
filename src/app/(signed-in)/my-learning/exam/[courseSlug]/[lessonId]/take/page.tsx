import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/current-user";
import {
  getActiveAttemptForQuiz,
  getLessonForReader,
  getQuizForLesson,
  getSavedAnswers,
} from "@/lib/db";
import { getCourseUnlock, getLessonUnlock } from "@/lib/unlock";
import ExamClient from "./exam-client";

export default async function ExamPage({
  params,
}: {
  params: Promise<{ courseSlug: string; lessonId: string }>;
}) {
  const { courseSlug, lessonId } = await params;
  const user = await getCurrentUser();
  const lesson = getLessonForReader(courseSlug, lessonId);
  if (!lesson) notFound();
  const courseUnlock = getCourseUnlock(user.id, lesson.course_id);
  const lessonUnlock = getLessonUnlock(user.id, lesson.id);
  if (!courseUnlock.unlocked || !lessonUnlock.unlocked) {
    redirect(`/my-learning/exam/${courseSlug}/${lessonId}`);
  }
  const quiz = getQuizForLesson(lesson.id);
  const attempt = getActiveAttemptForQuiz(user.id, lesson.id);
  if (!attempt) redirect(`/my-learning/exam/${courseSlug}/${lessonId}`);
  const savedAnswers = getSavedAnswers(user.id, attempt.id);
  const initialAnswers = Object.fromEntries(
    savedAnswers.map((answer) => [answer.question_id, answer.selected_option_id]),
  );

  return (
    <ExamClient
      attemptId={attempt.id}
      deadline={attempt.expires_at}
      questions={quiz.questions}
      initialAnswers={initialAnswers}
      resultsUrl={`/my-learning/exam/${courseSlug}/${lessonId}/results/${attempt.id}`}
      introUrl={`/my-learning/exam/${courseSlug}/${lessonId}`}
    />
  );
}
