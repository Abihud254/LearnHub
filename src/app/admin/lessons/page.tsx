import {
  createLessonAction,
  updateLessonAction,
} from "../_actions";
import { getAdminCourses, getAdminLessons } from "@/lib/db";
import LessonForm from "./lesson-form";

export default async function AdminLessonsPage({ searchParams }: { searchParams: Promise<{ courseId?: string }> }) {
  const courses = await getAdminCourses();
  const lessons = await getAdminLessons();
  const { courseId } = await searchParams;
  const defaultCourseId = courseId ? Number(courseId) : undefined;
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_2fr]">
      <section>
        <h1 className="text-2xl font-bold">Create lesson</h1>
        <div className="mt-4"><LessonForm courses={courses} defaultCourseId={defaultCourseId} action={createLessonAction} /></div>
      </section>
      <section>
        <h2 className="text-2xl font-bold">Edit lessons</h2>
        <div className="mt-4 grid gap-4">
          {lessons.map((lesson) => <LessonForm key={lesson.id} courses={courses} lesson={lesson} action={updateLessonAction.bind(null, lesson.id)} />)}
        </div>
      </section>
    </div>
  );
}
