import {
  enrollCourse,
  getCourseBasicBySlug,
  getCourseCards,
  getCoursePrerequisites,
  getLessonPrerequisites,
  getLessonProgressStatus,
  getLessonsForCourse,
} from "@/lib/db";

export function getCourseUnlock(userId: number, courseId: number) {
  const incomplete = getCoursePrerequisites(userId, courseId).filter(
    (course) => course.status !== "completed",
  );
  if (incomplete.length === 0) return { unlocked: true, reason: null };
  return {
    unlocked: false,
    reason: `Complete ${incomplete.map((course) => `"${course.title}"`).join(" and ")} first.`,
  };
}

export function getLessonUnlock(userId: number, lessonId: number) {
  const incomplete = getLessonPrerequisites(userId, lessonId).filter(
    (lesson) => lesson.status !== "completed",
  );
  if (incomplete.length === 0) return { unlocked: true, reason: null };
  return {
    unlocked: false,
    reason: `Complete ${incomplete.map((lesson) => `"${lesson.title}"`).join(" and ")} first.`,
  };
}

export function getLearningPath(userId: number) {
  return getCourseCards(userId).map((course) => {
    const unlock = getCourseUnlock(userId, course.id);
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
    return {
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
    };
  });
}

export function getCourseLessonView(userId: number, courseSlug: string) {
  const course = getCourseBasicBySlug(courseSlug);
  if (!course) return null;
  const courseUnlock = getCourseUnlock(userId, course.id);
  const lessons = getLessonsForCourse(course.id);
  const lessonViews = lessons.map((lesson) => {
    const status = getLessonProgressStatus(userId, lesson.id);
    const unlock = getLessonUnlock(userId, lesson.id);
    return {
      ...lesson,
      completed: status === "completed",
      unlocked: unlock.unlocked,
      unlockReason: unlock.reason,
    };
  });
  const completedLessons = lessonViews.filter((lesson) => lesson.completed);
  const currentLesson =
    lessonViews.find((lesson) => !lesson.completed && lesson.unlocked) ?? null;
  const progress =
    lessonViews.length === 0
      ? 0
      : Math.round((completedLessons.length / lessonViews.length) * 100);

  if (courseUnlock.unlocked) enrollCourse(userId, course.id);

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
