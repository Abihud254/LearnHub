import Link from "next/link";
import { getCurrentUser } from "@/lib/current-user";
import { getLearningPath } from "@/lib/unlock";

export default async function MyLearningPage() {
  const user = await getCurrentUser();
  const courses = await getLearningPath(user.id);

  return (
    <div className="px-4 py-8 text-[#17221b] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-7">
          <p className="text-sm font-semibold text-[#111111]">My Learning</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">
            Your Learning Path
          </h1>
          <p className="mt-2 max-w-2xl leading-7 text-[#65736b]">
            Complete courses in order to unlock the next stage of your digital
            marketing learning path.
          </p>
        </div>

        <div className="grid gap-5">
          {courses.map((course) => (
            <article
              key={course.id}
              className={`rounded-2xl border bg-white p-5 shadow-sm sm:p-6 ${
                course.unlocked
                  ? "border-[#dce6df]"
                  : "border-[#e3ded8] bg-[#fafafa]"
              }`}
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="max-w-3xl">
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[#eeeeee] px-3 py-1 text-xs font-semibold text-[#111111]">
                      {course.level}
                    </span>
                    <span className="text-xs font-semibold text-[#65736b]">
                      {course.lessonCount} lessons
                    </span>
                  </div>
                  <h2 className="text-xl font-bold">{course.title}</h2>
                  <p className="mt-2 leading-7 text-[#65736b]">
                    {course.description}
                  </p>
                </div>
                <span
                  className={`w-fit rounded-full px-3 py-1 text-xs font-bold ${
                    course.status === "Completed"
                      ? "bg-[#eeeeee] text-[#111111]"
                      : course.status === "Enrolled"
                        ? "bg-[#eeeeee] text-[#111111]"
                        : "bg-[#ececec] text-[#65736b]"
                  }`}
                >
                  {course.status}
                </span>
              </div>

              <div className="mt-5">
                <div className="mb-2 flex items-center justify-between text-xs font-semibold text-[#65736b]">
                  <span>Progress</span>
                  <span>{course.progress}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-[#e7ece9]">
                  <div
                    className="h-full rounded-full bg-[#111111]"
                    style={{ width: `${course.progress}%` }}
                  />
                </div>
              </div>

              {course.unlocked ? (
                <Link
                  href={`/my-learning/lessons/${course.slug}`}
                  className={`mt-5 flex w-full items-center justify-center rounded-lg bg-[#111111] px-4 py-3 text-sm font-semibold text-white transition ${
                    course.status === "Completed"
                      ? "hover:bg-[#dff5e8] hover:text-[#111111]"
                      : "hover:bg-[#000000]"
                  }`}
                >
                  {course.status === "Completed"
                    ? "Review course"
                    : course.status === "Enrolled"
                      ? "Continue course"
                      : "Start course"}
                </Link>
              ) : (
                <div className="mt-5 rounded-lg border border-[#d9d2c9] bg-[#f7f4ef] px-4 py-3 text-sm font-semibold text-[#705d48]">
                  Locked. {course.unlockReason}
                </div>
              )}
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
