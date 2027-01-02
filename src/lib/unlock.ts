import {
  enrollCourse,
  getCourseBasicBySlug,
  getCourseCards,
  getCoursePrerequisites,
  getLessonPrerequisites,
  getLessonProgressStatus,
  getLessonsForCourse,
} from "@/lib/db";

export async function getCourseUnlock(userId: number, courseId: number) {
  const incomplete = (await getCoursePrerequisites(userId, courseId)).filter(
    (course) => course.status !== "completed",
  );
  if (incomplete.length === 0) return { unlocked: true, reason: null };
  return {
    unlocked: false,
    reason: `Complete ${incomplete.map((course) => `"${course.title}"`).join(" and ")} first.`,
  };
}

export async function getLessonUnlock(userId: number, lessonId: number) {
  const incomplete = (await getLessonPrerequisites(userId, lessonId)).filter(
    (lesson) => lesson.status !== "completed",
  );
  if (incomplete.length === 0) return { unlocked: true, reason: null };
  return {
    unlocked: false,
    reason: `Complete ${incomplete.map((lesson) => `"${lesson.title}"`).join(" and ")} first.`,
  };
}

export async function getLearningPath(userId: number) {
  const courses = await getCourseCards(userId);
  const output = [];
  for (const course of courses) {
    const unlock = await getCourseUnlock(userId, course.id);
    const progress =
      course.lesson_count === 0
        ? 0
        : Math.round((course.completed_count / course.lesson_count) * 100);
    let status: "Completed" | "Enrolled" | "Not Enrolled" = "Not Enrolled";
    if (course.progress_status === "completed") status = "Completed";
    if (
      course.progress_status === "available" ||
      course.progress_status === "in_progress"
    ) {
      status = "Enrolled";
    }
    output.push({
      id: course.id,
      slug: course.slug,
      title: course.title,
      description: course.description,
      level: course.level,
      lessonCount: course.lesson_count,
      progress,
      status,
      unlocked: unlock.unlocked,
      unlockReason: unlock.reason,
    });
  }
  return output.sort((a, b) => {
    if (a.unlocked !== b.unlocked) return a.unlocked ? -1 : 1;
    if (a.unlocked && b.unlocked) {
      const aCurrent = a.status === "Enrolled" ? 0 : a.status === "Not Enrolled" ? 1 : 2;
      const bCurrent = b.status === "Enrolled" ? 0 : b.status === "Not Enrolled" ? 1 : 2;
      if (aCurrent !== bCurrent) return aCurrent - bCurrent;
    }
    return a.id - b.id;
  });
}

export async function getCourseLessonView(userId: number, courseSlug: string) {
  const course = await getCourseBasicBySlug(courseSlug);
  if (!course) return null;
  const courseUnlock = await getCourseUnlock(userId, course.id);
  const lessons = await getLessonsForCourse(course.id);
  const lessonViews = [];
  for (const lesson of lessons) {
    const status = await getLessonProgressStatus(userId, lesson.id);
    const unlock = await getLessonUnlock(userId, lesson.id);
    lessonViews.push({
      ...lesson,
      completed: status === "completed",
      unlocked: unlock.unlocked,
      unlockReason: unlock.reason,
    });
  }
  const completedLessons = lessonViews.filter((lesson) => lesson.completed);
  const currentLesson =
    lessonViews.find((lesson) => !lesson.completed && lesson.unlocked) ?? null;
  const progress =
    lessonViews.length === 0
      ? 0
      : Math.round((completedLessons.length / lessonViews.length) * 100);

  if (courseUnlock.unlocked) await enrollCourse(userId, course.id);

  return {
    course,
    courseUnlocked: courseUnlock.unlocked,
    courseUnlockReason: courseUnlock.reason,
    progress,
    completedCount: completedLessons.length,
    totalCount: lessonViews.length,
    currentLesson,
    completedLessons,
    lessons: lessonViews.map((lesson) => ({
      ...lesson,
      viewStatus: lesson.completed
        ? "Completed"
        : lesson === currentLesson
          ? "Current"
          : "Upcoming",
    })),
  };
}
