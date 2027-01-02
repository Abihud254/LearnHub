import Link from "next/link";
import { getCurrentUser } from "@/lib/current-user";
import { getQuizResult } from "@/lib/db";

export default async function ResultsPage({
  params,
}: {
  params: Promise<{ courseSlug: string; lessonId: string; attemptId: string }>;
}) {
  const { courseSlug, lessonId, attemptId } = await params;
  const user = await getCurrentUser();
  let result: Awaited<ReturnType<typeof getQuizResult>>;
  try {
    result = await getQuizResult(user.id, Number(attemptId));
  } catch {
    return (
      <div className="px-4 py-8 sm:px-6 lg:px-8">
        <section className="mx-auto max-w-3xl rounded-2xl border border-[#dce6df] bg-white p-6 text-center">
          <h1 className="text-2xl font-bold">Your result is being prepared</h1>
          <p className="mt-3 text-[#65736b]">The quiz was submitted, but the result page could not load immediately. Refresh this page in a moment.</p>
          <Link href={`/my-learning/exam/${courseSlug}/${lessonId}/results/${attemptId}`} className="mt-5 inline-flex rounded-xl bg-[#111111] px-5 py-3 font-semibold text-white">Refresh result</Link>
        </section>
      </div>
    );
  }
  const passed = result.attempt.passed === 1;
  const correctCount = result.answers.filter((answer) => answer.is_correct === 1).length;
  const reviewAnswers = result.answers.filter((answer) => answer.is_correct === 0);
  const minutes = Math.floor(result.completionSeconds / 60);
  const seconds = result.completionSeconds % 60;

  return (
    <div className="px-4 py-8 text-[#17221b] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">
        <section className={`rounded-2xl border p-6 text-center ${passed ? "border-[#d6d6d6] bg-[#eafff2]" : "border-[#f2c5bf] bg-[#fff4f2]"}`}>
          <p className="text-sm font-semibold">{passed ? "Exam result" : "Keep learning"}</p>
          <h1 className="mt-2 text-3xl font-bold">
            {passed ? `Your final score is ${result.attempt.score}%` : `You scored ${result.attempt.score}%`}
          </h1>
          <p className="mt-2 text-[#65736b]">
            {passed ? "Congratulations. The lesson is complete." : "Review the lesson and try again."}
          </p>
        </section>

        <section className="mt-5 rounded-2xl border border-[#dce6df] bg-white p-5">
          <p>Attempt {result.attemptNumber} of {result.attemptsAllowed}</p>
          <p>Completion time: {minutes}m {seconds}s</p>
          <p>Correct answers: {correctCount} of {result.answers.length}</p>
          <p>Status: {passed ? "Passed" : "Not passed"}</p>
        </section>

        {reviewAnswers.length > 0 ? (
          <section className="mt-5 rounded-2xl border border-[#f2c5bf] bg-[#fff8f7] p-5">
            <h2 className="text-xl font-bold">Questions to review</h2>
            <div className="mt-4 grid gap-3">
              {reviewAnswers.map((answer) => (
                <div key={answer.question_id} className="rounded-lg border border-[#f2c5bf] bg-white p-4">
                  <p className="font-semibold">{answer.prompt}</p>
                  <p className="mt-2 text-sm text-[#9f2d24]">
                    Your answer: {answer.selected_label}
                  </p>
                  {result.revealCorrect && answer.correct_label ? (
                    <p className="mt-1 text-sm text-[#111111]">
                      Correct answer: {answer.correct_label}
                    </p>
                  ) : (
                    <p className="mt-1 text-sm text-[#65736b]">
                      Correct answer will be shown after you pass or use all attempts.
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        ) : null}

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-between">
          <Link
            href={`/my-learning/lesson/${courseSlug}/${lessonId}`}
            className="rounded-lg border border-[#111111] px-5 py-3 text-center font-semibold text-[#111111]"
          >
            Back to lesson
          </Link>
          {passed && result.nextLesson ? (
            <Link
              href={`/my-learning/lesson/${courseSlug}/${result.nextLesson.slug}`}
              className="rounded-lg bg-[#111111] px-5 py-3 text-center font-semibold text-white"
            >
              Start next lesson
            </Link>
          ) : null}
        </div>
      </div>
    </div>
  );
}
