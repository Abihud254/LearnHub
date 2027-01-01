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
      <label className="grid gap-1 text-sm font-semibold">Lesson<select name="lessonId" defaultValue={quiz?.lesson_id} required className="rounded-xl border border-[#cbd6cf] px-3 py-3 font-normal">
        {lessons.map((lesson) => <option key={lesson.id} value={lesson.id}>{lesson.course_title} — {lesson.title}</option>)}
      </select></label>
      <label className="grid gap-1 text-sm font-semibold">Quiz title<input name="title" defaultValue={quiz?.title} required placeholder="e.g. Audience and Positioning Check" className="rounded-xl border border-[#cbd6cf] px-3 py-3 font-normal" /></label>
      <label className="grid gap-1 text-sm font-semibold">Pass percentage<input name="passPercentage" type="number" defaultValue={quiz?.pass_percentage ?? 80} required className="rounded-xl border border-[#cbd6cf] px-3 py-3 font-normal" /></label>
      <label className="grid gap-1 text-sm font-semibold">Duration in minutes<input name="durationMinutes" type="number" defaultValue={quiz?.duration_minutes ?? 30} required className="rounded-xl border border-[#cbd6cf] px-3 py-3 font-normal" /></label>
      <label className="grid gap-1 text-sm font-semibold">Attempts allowed<input name="attemptsAllowed" type="number" defaultValue={quiz?.attempts_allowed ?? 3} required className="rounded-xl border border-[#cbd6cf] px-3 py-3 font-normal" /></label>
      <label className="grid gap-1 text-sm font-semibold">Questions JSON<textarea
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
        className="rounded-xl border border-[#cbd6cf] p-3 font-mono text-xs"
      /></label>
      <button className="rounded-xl bg-[#196c4b] px-4 py-3 font-semibold text-white transition hover:-translate-y-0.5 hover:bg-[#14593f] active:translate-y-0">
        {quiz ? "Save quiz" : "Create quiz"}
      </button>
    </form>
  );
}

export default async function AdminQuizzesPage({ searchParams }: { searchParams: Promise<{ courseId?: string }> }) {
  const lessons = await getAdminLessons();
  const { courseId } = await searchParams;
  const filteredLessons = courseId ? lessons.filter((lesson) => lesson.course_id === Number(courseId)) : lessons;
  const quizzes = await getAdminQuizzes();
  const quizDetails = await Promise.all(quizzes.map((quiz) => getAdminQuiz(quiz.id)));
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_2fr]">
      <section>
        <h1 className="text-2xl font-bold">Create quiz</h1>
        <div className="mt-4"><QuizForm lessons={filteredLessons} /></div>
      </section>
      <section>
        <h2 className="text-2xl font-bold">Edit quizzes</h2>
        <div className="mt-4 grid gap-4">
          {quizDetails.map((quiz) => quiz ? <QuizForm key={quiz.id} lessons={filteredLessons} quiz={quiz} /> : null)}
        </div>
      </section>
    </div>
  );
}
