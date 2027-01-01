import {
  createLessonAction,
  updateLessonAction,
} from "../_actions";
import { getAdminCourses, getAdminLessons } from "@/lib/db";

function LessonForm({
  courses,
  lesson,
}: {
  courses: Awaited<ReturnType<typeof getAdminCourses>>;
  lesson?: Awaited<ReturnType<typeof getAdminLessons>>[number];
}) {
  const action = lesson
    ? updateLessonAction.bind(null, lesson.id)
    : createLessonAction;
  return (
    <form action={action} className="grid gap-3 rounded-xl border border-[#dce6df] bg-white p-4">
      <select name="courseId" defaultValue={lesson?.course_id} required className="rounded-lg border p-3">
        {courses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}
      </select>
      <input name="slug" defaultValue={lesson?.slug} required placeholder="lesson-slug" className="rounded-lg border p-3" />
      <input name="title" defaultValue={lesson?.title} required placeholder="English title" className="rounded-lg border p-3" />
      <input name="titleSw" defaultValue={lesson?.title_sw ?? ""} placeholder="Swahili title" className="rounded-lg border p-3" />
      <textarea name="content" defaultValue={lesson?.content} required placeholder="English intro" className="rounded-lg border p-3" />
      <textarea name="contentSw" defaultValue={lesson?.content_sw ?? ""} placeholder="Swahili intro" className="rounded-lg border p-3" />
      <textarea name="benefits" defaultValue={lesson?.benefits ?? "[]"} required placeholder='["Benefit"]' className="rounded-lg border p-3" />
      <textarea name="benefitsSw" defaultValue={lesson?.benefits_sw ?? "[]"} required placeholder='["Faida"]' className="rounded-lg border p-3" />
      <input name="videoUrl" defaultValue={lesson?.video_url ?? ""} placeholder="Video URL" className="rounded-lg border p-3" />
      <input name="durationMinutes" type="number" defaultValue={lesson?.duration_minutes ?? 15} required className="rounded-lg border p-3" />
      <input name="orderIndex" type="number" defaultValue={lesson?.order_index ?? 1} required className="rounded-lg border p-3" />
      <button className="rounded-lg bg-[#196c4b] px-4 py-3 font-semibold text-white">
        {lesson ? "Save lesson" : "Create lesson"}
      </button>
    </form>
  );
}

export default async function AdminLessonsPage() {
  const courses = await getAdminCourses();
  const lessons = await getAdminLessons();
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_2fr]">
      <section>
        <h1 className="text-2xl font-bold">Create lesson</h1>
        <div className="mt-4"><LessonForm courses={courses} /></div>
      </section>
      <section>
        <h2 className="text-2xl font-bold">Edit lessons</h2>
        <div className="mt-4 grid gap-4">
          {lessons.map((lesson) => <LessonForm key={lesson.id} courses={courses} lesson={lesson} />)}
        </div>
      </section>
    </div>
  );
}
