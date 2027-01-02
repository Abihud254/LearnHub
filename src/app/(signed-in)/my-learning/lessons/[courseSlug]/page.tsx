import Link from "next/link";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/current-user";
import { getCourseLessonView } from "@/lib/unlock";

export default async function CourseLessonsPage({
  params,
}: {
  params: Promise<{ courseSlug: string }>;
}) {
  const { courseSlug } = await params;
  const user = await getCurrentUser();
  const view = await getCourseLessonView(user.id, courseSlug);
  if (!view) notFound();

  if (!view.courseUnlocked) {
    return (
      <div className="px-4 py-8 sm:px-6 lg:px-8">
        <section className="mx-auto max-w-5xl rounded-2xl border border-[#e1d9cf] bg-[#faf8f5] p-6 sm:p-8">
          <p className="text-sm font-semibold text-[#705d48]">Course locked</p>
          <h1 className="mt-2 text-3xl font-bold">{view.course.title}</h1>
          <p className="mt-3 leading-7 text-[#65736b]">
            {view.courseUnlockReason}
          </p>
          <Link
            href="/my-learning"
            className="mt-6 inline-flex rounded-lg border border-[#111111] px-4 py-3 font-semibold text-[#111111]"
          >
            Back to learning path
          </Link>
        </section>
      </div>
    );
  }

  return (
    <div className="px-4 py-8 text-[#17221b] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <Link
          href="/my-learning"
          className="text-sm font-semibold text-[#111111]"
        >
          ← Back to learning path
        </Link>
        <div className="mt-4 rounded-2xl border border-[#dce6df] bg-white p-5 shadow-sm sm:p-6">
          <p className="text-sm font-semibold text-[#111111]">
            {view.course.level} course
          </p>
          <h1 className="mt-2 text-3xl font-bold">{view.course.title}</h1>
          <p className="mt-2 max-w-3xl leading-7 text-[#65736b]">
            {view.course.description}
          </p>
          <div className="mt-6">
            <div className="mb-2 flex items-center justify-between text-sm font-semibold">
              <span>Course progress</span>
              <span>{view.progress}%</span>
            </div>
            <div className="h-3 overflow-hidden rounded-full bg-[#e7ece9]">
              <div
                className="h-full rounded-full bg-[#111111]"
                style={{ width: `${view.progress}%` }}
              />
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-4 text-sm text-[#65736b]">
            <span>
              <strong className="text-[#17221b]">{view.completedCount}</strong>{" "}
              of {view.totalCount} completed
            </span>
            {view.currentLesson ? (
              <span>
                Current: <strong>{view.currentLesson.title}</strong>
              </span>
            ) : (
              <span>Course complete</span>
            )}
          </div>
        </div>

        {view.completedLessons.length > 0 ? (
          <section className="mt-6">
            <h2 className="mb-3 text-sm font-bold uppercase tracking-[0.12em] text-[#65736b]">
              Completed lessons
            </h2>
            <div className="flex flex-wrap gap-2">
              {view.completedLessons.map((lesson) => (
                <span
                  key={lesson.id}
                  className="rounded-full bg-[#eeeeee] px-3 py-2 text-xs font-semibold text-[#111111]"
                >
                  ✓ {lesson.title}
                </span>
              ))}
            </div>
          </section>
        ) : null}

        <section className="mt-7 grid gap-4">
          {view.lessons.map((lesson, index) => {
            const completed = lesson.viewStatus === "Completed";
            const current = lesson.viewStatus === "Current";
            const upcoming = lesson.viewStatus === "Upcoming";
            return (
              <article
                key={lesson.id}
                className={`rounded-2xl border p-5 sm:p-6 ${
                  completed
                    ? "border-[#d6d6d6] bg-[#fafafa]"
                    : current
                      ? "border-[#d6d6d6] bg-white"
                      : "border-[#dce6df] bg-[#fafafa]"
                }`}
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#65736b]">
                      Lesson {index + 1} · {lesson.duration_minutes} min
                    </p>
                    <h2 className="mt-2 text-lg font-bold">{lesson.title}</h2>
                    {upcoming && lesson.unlockReason ? (
                      <p className="mt-2 text-sm text-[#705d48]">
                        Locked. {lesson.unlockReason}
                      </p>
                    ) : null}
                  </div>
                  <span
                    className={`w-fit rounded-full px-3 py-1 text-xs font-bold ${
                      completed
                        ? "bg-[#eeeeee] text-[#111111]"
                        : current
                          ? "bg-[#eeeeee] text-[#111111]"
                          : "bg-[#ececec] text-[#65736b]"
                    }`}
                  >
                    {lesson.viewStatus}
                  </span>
                </div>
                {completed || current ? (
                  <Link
                    href={`/my-learning/lesson/${courseSlug}/${lesson.slug}`}
                    className={`mt-5 flex w-full items-center justify-center rounded-lg border border-[#111111] px-4 py-3 text-sm font-semibold text-[#111111] ${
                      completed
                        ? "hover:bg-[#dff5e8] hover:text-[#111111]"
                        : "hover:bg-[#eeeeee]"
                    }`}
                  >
                    {completed ? "Review lesson" : "Start lesson"}
                  </Link>
                ) : (
                  <div className="mt-5 rounded-lg bg-[#ececec] px-4 py-3 text-center text-sm font-semibold text-[#65736b]">
                    Locked
                  </div>
                )}
              </article>
            );
          })}
        </section>
      </div>
    </div>
  );
}
