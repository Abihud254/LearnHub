import Link from "next/link";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/current-user";
import {
  getActiveAttemptForQuiz,
  getAttemptCount,
  getLessonForReader,
  getQuizForLesson,
} from "@/lib/db";
import { getCourseUnlock, getLessonUnlock } from "@/lib/unlock";
import StartQuizButton from "./start-quiz-button";

export default async function QuizIntroPage({
  params,
}: {
  params: Promise<{ courseSlug: string; lessonId: string }>;
}) {
  const { courseSlug, lessonId } = await params;
  const user = await getCurrentUser();
  const lesson = await getLessonForReader(courseSlug, lessonId);
  if (!lesson) notFound();
  const courseUnlock = await getCourseUnlock(user.id, lesson.course_id);
  const lessonUnlock = await getLessonUnlock(user.id, lesson.id);
  if (!courseUnlock.unlocked || !lessonUnlock.unlocked) {
    return (
      <div className="px-4 py-8 sm:px-6 lg:px-8">
        <section className="mx-auto max-w-5xl rounded-2xl border border-[#e1d9cf] bg-[#faf8f5] p-6">
          <h1 className="text-3xl font-bold">Quiz locked</h1>
          <p className="mt-3 text-[#65736b]">
            {!courseUnlock.unlocked
              ? courseUnlock.reason
              : lessonUnlock.reason}
          </p>
        </section>
      </div>
    );
  }
  const quiz = await getQuizForLesson(lesson.id);
  const attemptCount = await getAttemptCount(user.id, quiz.id);
  const activeAttempt = await getActiveAttemptForQuiz(user.id, lesson.id);
  const exhausted = attemptCount >= quiz.attempts_allowed && !activeAttempt;

  return (
    <div className="px-4 py-8 text-[#17221b] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">
        <p className="text-sm font-semibold text-[#196c4b]">Lesson quiz</p>
        <h1 className="mt-2 text-3xl font-bold">{quiz.title}</h1>
        <p className="mt-2 text-[#65736b]">
          You need {quiz.pass_percentage}% to pass.
        </p>
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-[#dce6df] bg-white p-4">
            <p className="text-xs font-semibold uppercase text-[#65736b]">Pass mark</p>
            <p className="mt-1 text-xl font-bold">{quiz.pass_percentage}%</p>
          </div>
          <div className="rounded-xl border border-[#dce6df] bg-white p-4">
            <p className="text-xs font-semibold uppercase text-[#65736b]">Time limit</p>
            <p className="mt-1 text-xl font-bold">{quiz.duration_minutes} min</p>
          </div>
          <div className="rounded-xl border border-[#dce6df] bg-white p-4">
            <p className="text-xs font-semibold uppercase text-[#65736b]">Attempts</p>
            <p className="mt-1 text-xl font-bold">
              {attemptCount} / {quiz.attempts_allowed}
            </p>
          </div>
        </div>
        <section className="mt-6 rounded-2xl border border-[#dce6df] bg-white p-5 sm:p-6">
          <h2 className="font-bold">Exam instructions</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-[#65736b]">
            <li>Review the lesson before starting.</li>
            <li>The server sets the deadline and rejects late answers.</li>
            <li>Each answer is saved as you choose it.</li>
            <li>Submit on the last question to grade the attempt.</li>
          </ul>
        </section>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <StartQuizButton
            courseSlug={courseSlug}
            lessonId={lessonId}
            exhausted={exhausted}
            resume={Boolean(activeAttempt)}
          />
          <Link
            href={`/my-learning/lesson/${courseSlug}/${lessonId}`}
            className="rounded-lg border border-[#196c4b] px-5 py-3 text-center font-semibold text-[#196c4b]"
          >
            Back
          </Link>
        </div>
      </div>
    </div>
  );
}
