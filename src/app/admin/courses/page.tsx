import {
  createCourseAction,
  updateCourseAction,
} from "../_actions";
import { getAdminCourses } from "@/lib/db";
import CourseForm from "./course-form";

export default async function AdminCoursesPage() {
  const courses = await getAdminCourses();
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_2fr]">
      <section>
        <h1 className="text-2xl font-bold">Create course</h1>
        <div className="mt-4"><CourseForm action={createCourseAction} /></div>
      </section>
      <section>
        <h2 className="text-2xl font-bold">Edit courses</h2>
        <div className="mt-4 grid gap-4">
          {courses.map((course) => (
            <div key={course.id} className="grid gap-3">
              <CourseForm course={course} action={updateCourseAction.bind(null, course.id)} />
              <div className="flex flex-wrap gap-2 rounded-xl bg-[#eef5f1] p-3">
                <a href={`/admin/lessons?courseId=${course.id}`} className="rounded-lg bg-[#196c4b] px-4 py-2 text-sm font-semibold text-white">Add lessons to this course</a>
                <a href={`/admin/quizzes?courseId=${course.id}`} className="rounded-lg border border-[#196c4b] px-4 py-2 text-sm font-semibold text-[#196c4b]">Add quizzes to this course</a>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
