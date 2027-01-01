import { saveQuizAction } from "../_actions";
import { getAdminLessons, getAdminQuiz, getAdminQuizzes } from "@/lib/db";

function QuizForm({
  lessons,
  quiz,
}: {
  lessons: Awaited<ReturnType<typeof getAdminLessons>>;
  quiz?: Awaited<ReturnType<typeof getAdminQuiz>>;
}) {
  const action = saveQuizAction.bind(null, quiz?.id ?? null);
  const questions = quiz?.questions ?? [];
  return (
    <form action={action} className="grid gap-3 rounded-xl border border-[#dce6df] bg-white p-4">
      <select name="lessonId" defaultValue={quiz?.lesson_id} required className="rounded-lg border p-3">
        {lessons.map((lesson) => <option key={lesson.id} value={lesson.id}>{lesson.course_title} — {lesson.title}</option>)}
      </select>
      <input name="title" defaultValue={quiz?.title} required placeholder="Quiz title" className="rounded-lg border p-3" />
      <input name="passPercentage" type="number" defaultValue={quiz?.pass_percentage ?? 80} required className="rounded-lg border p-3" />
      <input name="durationMinutes" type="number" defaultValue={quiz?.duration_minutes ?? 30} required className="rounded-lg border p-3" />
      <input name="attemptsAllowed" type="number" defaultValue={quiz?.attempts_allowed ?? 3} required className="rounded-lg border p-3" />
      <textarea
        name="questions"
        defaultValue={JSON.stringify(questions.map((question) => ({
          prompt: question.prompt,
          points: question.points,
          options: question.options.map((option) => ({
            label: option.label,
            isCorrect: option.is_correct === 1,
          })),
        })), null, 2)}
        required
        rows={12}
        placeholder={'[{"prompt":"Question","points":1,"options":[{"label":"Answer","isCorrect":true},{"label":"Other","isCorrect":false}]}]'}
        className="rounded-lg border p-3 font-mono text-xs"
      />
      <button className="rounded-lg bg-[#196c4b] px-4 py-3 font-semibold text-white">
        {quiz ? "Save quiz" : "Create quiz"}
      </button>
    </form>
  );
}

export default async function AdminQuizzesPage() {
  const lessons = await getAdminLessons();
  const quizzes = await getAdminQuizzes();
  const quizDetails = await Promise.all(quizzes.map((quiz) => getAdminQuiz(quiz.id)));
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_2fr]">
      <section>
        <h1 className="text-2xl font-bold">Create quiz</h1>
        <div className="mt-4"><QuizForm lessons={lessons} /></div>
      </section>
      <section>
        <h2 className="text-2xl font-bold">Edit quizzes</h2>
        <div className="mt-4 grid gap-4">
          {quizDetails.map((quiz) => quiz ? <QuizForm key={quiz.id} lessons={lessons} quiz={quiz} /> : null)}
        </div>
      </section>
    </div>
  );
}
