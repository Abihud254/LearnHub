import {
  createCourseAction,
  updateCourseAction,
} from "../_actions";
import { getAdminCourses } from "@/lib/db";

function CourseForm({
  course,
}: {
  course?: {
    id: number;
    slug: string;
    title: string;
    description: string;
    level: string;
    order_index: number;
  };
}) {
  const action = course
    ? updateCourseAction.bind(null, course.id)
    : createCourseAction;
  return (
    <form action={action} className="grid gap-3 rounded-xl border border-[#dce6df] bg-white p-4">
      <input name="slug" defaultValue={course?.slug} required placeholder="course-slug" className="rounded-lg border p-3" />
      <input name="title" defaultValue={course?.title} required placeholder="Title" className="rounded-lg border p-3" />
      <textarea name="description" defaultValue={course?.description} required placeholder="Description" className="rounded-lg border p-3" />
      <input name="level" defaultValue={course?.level ?? "Beginner"} required placeholder="Beginner" className="rounded-lg border p-3" />
      <input name="orderIndex" type="number" defaultValue={course?.order_index ?? 1} required className="rounded-lg border p-3" />
      <button className="rounded-lg bg-[#196c4b] px-4 py-3 font-semibold text-white">
        {course ? "Save course" : "Create course"}
      </button>
    </form>
  );
}

export default async function AdminCoursesPage() {
  const courses = await getAdminCourses();
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_2fr]">
      <section>
        <h1 className="text-2xl font-bold">Create course</h1>
        <div className="mt-4"><CourseForm /></div>
      </section>
      <section>
        <h2 className="text-2xl font-bold">Edit courses</h2>
        <div className="mt-4 grid gap-4">
          {courses.map((course) => <CourseForm key={course.id} course={course} />)}
        </div>
      </section>
    </div>
  );
}
