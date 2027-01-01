import Link from "next/link";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/current-user";
import { getLessonForReader } from "@/lib/db";
import { getCourseUnlock, getLessonUnlock } from "@/lib/unlock";
import LessonReader from "./lesson-reader";

export default async function LessonPage({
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
        <section className="mx-auto max-w-5xl rounded-2xl border border-[#e1d9cf] bg-[#faf8f5] p-6 sm:p-8">
          <p className="text-sm font-semibold text-[#705d48]">Lesson locked</p>
          <h1 className="mt-2 text-3xl font-bold">{lesson.title}</h1>
          <p className="mt-3 leading-7 text-[#65736b]">
            {!courseUnlock.unlocked
              ? courseUnlock.reason
              : lessonUnlock.reason}
          </p>
          <Link
            href={`/my-learning/lessons/${courseSlug}`}
            className="mt-6 inline-flex rounded-lg border border-[#196c4b] px-4 py-3 font-semibold text-[#196c4b]"
          >
            Back to lessons
          </Link>
        </section>
      </div>
    );
  }

  return (
    <LessonReader
      courseSlug={courseSlug}
      lessonId={lessonId}
      title={lesson.title}
      titleSw={lesson.title_sw}
      intro={lesson.content}
      introSw={lesson.content_sw}
      benefits={lesson.benefits}
      benefitsSw={lesson.benefits_sw}
      duration={lesson.duration_minutes}
      level={lesson.course_level}
      videoUrl={lesson.video_url}
    />
  );
}
