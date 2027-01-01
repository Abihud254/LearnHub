"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { getCurrentUser } from "@/lib/current-user";
import {
  createAdminCourse,
  createAdminLesson,
  saveAdminQuiz,
  updateAdminCourse,
  updateAdminLesson,
  savePortalItem,
  saveUserPreferences,
  updateUserName,
} from "@/lib/db";

async function requireAdmin() {
  const user = await getCurrentUser();
  if (user.role !== "admin") redirect("/dashboard");
}

const courseSchema = z.object({
  slug: z.string().min(1),
  title: z.string().min(1),
  description: z.string().min(1),
  level: z.string().min(1),
  orderIndex: z.number().int().positive(),
});

const lessonSchema = z.object({
  courseId: z.number().int().positive(),
  slug: z.string().min(1),
  title: z.string().min(1),
  titleSw: z.string(),
  content: z.string().min(1),
  contentSw: z.string(),
  benefits: z.string(),
  benefitsSw: z.string(),
  videoUrl: z.string(),
  durationMinutes: z.number().int().positive(),
  orderIndex: z.number().int().positive(),
});

const questionsSchema = z.array(
  z.object({
    prompt: z.string().min(1),
    points: z.number().int().positive(),
    options: z.array(
      z.object({
        label: z.string().min(1),
        isCorrect: z.boolean(),
      }),
    ).min(2),
  }),
).min(1);

const quizSchema = z.object({
  lessonId: z.number().int().positive(),
  title: z.string().min(1),
  passPercentage: z.number().int().min(1).max(100),
  durationMinutes: z.number().int().positive(),
  attemptsAllowed: z.number().int().positive(),
  questions: questionsSchema,
});

function stringValue(formData: FormData, name: string) {
  return String(formData.get(name) ?? "");
}

export async function createCourseAction(formData: FormData) {
  await requireAdmin();
  const parsed = courseSchema.safeParse({
    slug: stringValue(formData, "slug").trim(),
    title: stringValue(formData, "title").trim(),
    description: stringValue(formData, "description").trim(),
    level: stringValue(formData, "level").trim(),
    orderIndex: Number(stringValue(formData, "orderIndex")),
  });
  if (!parsed.success) throw new Error("Invalid course");
  await createAdminCourse(parsed.data);
  redirect("/admin/courses");
}

export async function updateCourseAction(id: number, formData: FormData) {
  await requireAdmin();
  const parsed = courseSchema.safeParse({
    slug: stringValue(formData, "slug").trim(),
    title: stringValue(formData, "title").trim(),
    description: stringValue(formData, "description").trim(),
    level: stringValue(formData, "level").trim(),
    orderIndex: Number(stringValue(formData, "orderIndex")),
  });
  if (!parsed.success) throw new Error("Invalid course");
  await updateAdminCourse(id, parsed.data);
  redirect("/admin/courses");
}

export async function createLessonAction(formData: FormData) {
  await requireAdmin();
  const parsed = lessonSchema.safeParse({
    courseId: Number(stringValue(formData, "courseId")),
    slug: stringValue(formData, "slug").trim(),
    title: stringValue(formData, "title").trim(),
    titleSw: stringValue(formData, "titleSw").trim(),
    content: stringValue(formData, "content").trim(),
    contentSw: stringValue(formData, "contentSw").trim(),
    benefits: stringValue(formData, "benefits").trim(),
    benefitsSw: stringValue(formData, "benefitsSw").trim(),
    videoUrl: stringValue(formData, "videoUrl").trim(),
    durationMinutes: Number(stringValue(formData, "durationMinutes")),
    orderIndex: Number(stringValue(formData, "orderIndex")),
  });
  if (!parsed.success) throw new Error("Invalid lesson");
  await createAdminLesson(parsed.data);
  redirect("/admin/lessons");
}

export async function updateLessonAction(id: number, formData: FormData) {
  await requireAdmin();
  const parsed = lessonSchema.safeParse({
    courseId: Number(stringValue(formData, "courseId")),
    slug: stringValue(formData, "slug").trim(),
    title: stringValue(formData, "title").trim(),
    titleSw: stringValue(formData, "titleSw").trim(),
    content: stringValue(formData, "content").trim(),
    contentSw: stringValue(formData, "contentSw").trim(),
    benefits: stringValue(formData, "benefits").trim(),
    benefitsSw: stringValue(formData, "benefitsSw").trim(),
    videoUrl: stringValue(formData, "videoUrl").trim(),
    durationMinutes: Number(stringValue(formData, "durationMinutes")),
    orderIndex: Number(stringValue(formData, "orderIndex")),
  });
  if (!parsed.success) throw new Error("Invalid lesson");
  await updateAdminLesson(id, parsed.data);
  redirect("/admin/lessons");
}

export async function saveQuizAction(quizId: number | null, formData: FormData) {
  await requireAdmin();
  let questions: unknown;
  try {
    questions = JSON.parse(stringValue(formData, "questions"));
  } catch {
    throw new Error("Invalid questions JSON");
  }

  const parsed = quizSchema.safeParse({
    lessonId: Number(stringValue(formData, "lessonId")),
    title: stringValue(formData, "title").trim(),
    passPercentage: Number(stringValue(formData, "passPercentage")),
    durationMinutes: Number(stringValue(formData, "durationMinutes")),
    attemptsAllowed: Number(stringValue(formData, "attemptsAllowed")),
    questions,
  });
  if (!parsed.success) throw new Error("Invalid quiz");
  await saveAdminQuiz({ id: quizId ?? undefined, ...parsed.data });
  redirect("/admin/quizzes");
}

export async function savePortalItemAction(table: "webinars" | "digital_tools" | "opportunities", id: number | null, formData: FormData) {
  await requireAdmin();
  const title = stringValue(formData, "title").trim();
  const description = stringValue(formData, "description").trim();
  if (!title || !description) throw new Error("Title and description are required");
  const input: Record<string, unknown> = { title, description };
  if (table === "webinars") {
    input.date_at = stringValue(formData, "dateAt").trim() || null;
    input.link = stringValue(formData, "link").trim() || null;
    input.status = stringValue(formData, "status").trim() || "upcoming";
  } else if (table === "digital_tools") {
    input.category = stringValue(formData, "category").trim() || "Marketing";
    input.link = stringValue(formData, "link").trim() || null;
  } else {
    input.organization = stringValue(formData, "organization").trim();
    input.deadline = stringValue(formData, "deadline").trim() || null;
    input.link = stringValue(formData, "link").trim() || null;
  }
  await savePortalItem(table, input, id ?? undefined);
  redirect(`/admin/content?type=${table}`);
}

export async function saveSettingsAction(formData: FormData) {
  const user = await getCurrentUser();
  await updateUserName(user.id, stringValue(formData, "name").trim());
  await saveUserPreferences(user.id, {
    language: stringValue(formData, "language").trim() || "English",
    notifications: formData.get("notifications") === "on",
    weeklySummary: formData.get("weeklySummary") === "on",
  });
  redirect("/settings?saved=1");
}
