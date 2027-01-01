import { randomBytes } from "node:crypto";
import { supabase } from "./supabase.ts";

type UserRow = { id: number; phone: string; name: string | null; role: string };
type CourseRow = { id: number; slug: string; title: string; description: string; level: string; order_index: number };
type CourseCardRow = CourseRow & { lesson_count: number; completed_count: number; progress_status: string | null };
type PrerequisiteRow = { id: number; title: string; status: string };
type LessonRow = { id: number; course_id: number; slug: string; title: string; content: string; duration_minutes: number; order_index: number };
type LessonReaderRow = LessonRow & { title_sw: string | null; content_sw: string | null; benefits: string; benefits_sw: string; video_url: string | null; course_slug: string; course_title: string; course_level: string };
type QuizRow = { id: number; lesson_id: number; title: string; pass_percentage: number; duration_minutes: number; attempts_allowed: number };
type QuestionRow = { id: number; prompt: string; order_index: number; points: number };
type OptionRow = { id: number; label: string; order_index: number };
type AttemptRow = { id: number; user_id: number; quiz_id: number; status: string; started_at: string; expires_at: string; submitted_at: string | null; score: number | null; passed: boolean | number | null };
type CertificateRow = { id: number; user_id: number; course_id: number; code: string; issued_at: string; course_title: string; course_level: string; user_name: string | null; phone: string };
type AdminCourseRow = { id: number; slug: string; title: string; description: string; level: string; order_index: number };
type AdminLessonRow = { id: number; course_id: number; course_title: string; slug: string; title: string; title_sw: string | null; content: string; content_sw: string | null; benefits: string; benefits_sw: string; video_url: string | null; duration_minutes: number; order_index: number };
type AdminQuizRow = { id: number; lesson_id: number; lesson_title: string; title: string; pass_percentage: number; duration_minutes: number; attempts_allowed: number };
type AdminQuestionRow = { id: number; prompt: string; order_index: number; points: number; options: { id: number; label: string; is_correct: number; order_index: number }[] };
type OtpRow = { phone: string; code_hash: string; expires_at: string; attempts: number };
type PortalItem = { id: number; title: string; description: string; link: string | null; created_at: string };
type WebinarRow = PortalItem & { date_at: string | null; status: string };
type DigitalToolRow = PortalItem & { category: string };
type OpportunityRow = PortalItem & { organization: string; deadline: string | null };

function ok<T>(result: { data: T | null; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message);
  return result.data as T;
}

function bool(v: boolean | number | null): number | null {
  return v === null ? null : v === true || v === 1 ? 1 : 0;
}

function normalizeAttempt(row: AttemptRow): AttemptRow {
  return { ...row, passed: bool(row.passed) };
}

export async function getUserByPhone(phone: string) {
  const { data } = await supabase.from("users").select("id,phone,name,role").eq("phone", phone).maybeSingle();
  return data as UserRow | null;
}

export async function createUser(phone: string, name?: string) {
  const { error } = await supabase.from("users").upsert({ phone, name: name ?? null }, { onConflict: "phone", ignoreDuplicates: true });
  if (error) throw new Error(error.message);
  return getUserByPhone(phone);
}

export async function updateUserName(userId: number, name: string) {
  const { error } = await supabase.from("users").update({ name: name || null }).eq("id", userId);
  if (error) throw new Error(error.message);
}

export async function getUserPreferences(userId: number) {
  const row = await supabase.from("user_preferences").select("language,notifications,weekly_summary").eq("user_id", userId).maybeSingle();
  if (row.error) throw new Error(row.error.message);
  return row.data ?? { language: "English", notifications: true, weekly_summary: true };
}

export async function saveUserPreferences(userId: number, input: { language: string; notifications: boolean; weeklySummary: boolean }) {
  const { error } = await supabase.from("user_preferences").upsert({
    user_id: userId,
    language: input.language,
    notifications: input.notifications,
    weekly_summary: input.weeklySummary,
    updated_at: new Date().toISOString(),
  }, { onConflict: "user_id" });
  if (error) throw new Error(error.message);
}

export async function saveOtp(phone: string, codeHash: string, expiresAt: string) {
  const { error } = await supabase.from("otp_codes").upsert({ phone, code_hash: codeHash, expires_at: expiresAt, attempts: 0 }, { onConflict: "phone" });
  if (error) throw new Error(error.message);
}

export async function verifyOtpCode(phone: string, codeHash: string): Promise<{ status: "verified"; user: UserRow } | { status: "missing" | "expired" | "locked" | "wrong"; attemptsRemaining?: number }> {
  const { data: otp, error } = await supabase.from("otp_codes").select("phone,code_hash,expires_at,attempts").eq("phone", phone).maybeSingle();
  if (error) throw new Error(error.message);
  if (!otp) return { status: "missing" };
  const row = otp as OtpRow;
  if (new Date(row.expires_at).getTime() <= Date.now()) {
    await supabase.from("otp_codes").delete().eq("phone", phone);
    return { status: "expired" };
  }
  if (row.attempts >= 5) return { status: "locked" };
  if (row.code_hash !== codeHash) {
    const attempts = row.attempts + 1;
    await supabase.from("otp_codes").update({ attempts }).eq("phone", phone);
    return { status: attempts >= 5 ? "locked" : "wrong", attemptsRemaining: Math.max(0, 5 - attempts) };
  }
  await supabase.from("otp_codes").delete().eq("phone", phone);
  const user = await createUser(phone);
  if (!user) throw new Error("Unable to create user");
  return { status: "verified", user };
}

export async function getCourseCards(userId: number) {
  const courses = ok<CourseRow[]>(await supabase.from("courses").select("id,slug,title,description,level,order_index").order("order_index"));
  const progress = ok<{ course_id: number; status: string }[]>(await supabase.from("course_progress").select("course_id,status").eq("user_id", userId));
  const progressMap = new Map(progress.map((p) => [p.course_id, p.status]));
  const cards: CourseCardRow[] = [];
  for (const course of courses) {
    const lessons = ok<{ id: number }[]>(await supabase.from("lessons").select("id").eq("course_id", course.id));
    const completed = ok<{ lesson_id: number }[]>(await supabase.from("lesson_progress").select("lesson_id").eq("user_id", userId).eq("status", "completed").in("lesson_id", lessons.map((l) => l.id)));
    cards.push({ ...course, lesson_count: lessons.length, completed_count: completed.length, progress_status: progressMap.get(course.id) ?? null });
  }

  return cards;
}

export async function getDashboardSummary(userId: number) {
  const courses = await getCourseCards(userId);
  const completedCourses = courses.filter((course) => course.progress_status === "completed").length;
  const inProgress = courses.filter((course) => course.progress_status === "in_progress" || course.progress_status === "available").length;
  const completedLessons = ok<{ lesson_id: number }[]>(await supabase.from("lesson_progress").select("lesson_id").eq("user_id", userId).eq("status", "completed"));
  const attempts = ok<{ id: number; score: number | null; passed: boolean | null }[]>(await supabase.from("quiz_attempts").select("id,score,passed").eq("user_id", userId).eq("status", "submitted"));
  const certificates = ok<{ id: number }[]>(await supabase.from("certificates").select("id").eq("user_id", userId));
  const average = attempts.length ? Math.round(attempts.reduce((sum, attempt) => sum + (attempt.score ?? 0), 0) / attempts.length) : 0;
  return {
    totalCourses: courses.length,
    completedCourses,
    inProgress,
    completedLessons: completedLessons.length,
    attempts: attempts.length,
    average,
    certificates: certificates.length,
    nextCourse: courses.find((course) => course.progress_status !== "completed") ?? null,
  };
}

export async function getCourseBasicBySlug(slug: string) {
  const { data } = await supabase.from("courses").select("id,slug,title,description,level,order_index").eq("slug", slug).maybeSingle();
  return data as CourseRow | null;
}

export async function getLessonsForCourse(courseId: number) {
  return ok<LessonRow[]>(await supabase.from("lessons").select("id,course_id,slug,title,content,duration_minutes,order_index").eq("course_id", courseId).order("order_index"));
}

export async function getLessonForReader(courseSlug: string, lessonSlug: string) {
  const course = ok<CourseRow | null>(await supabase.from("courses").select("id,slug,title,level").eq("slug", courseSlug).maybeSingle());
  if (!course) return null;
  const lesson = ok<LessonReaderRow | null>(await supabase.from("lessons").select("id,course_id,slug,title,title_sw,content,content_sw,benefits,benefits_sw,video_url,duration_minutes,order_index").eq("course_id", course.id).eq("slug", lessonSlug).maybeSingle());
  return lesson ? { ...lesson, course_slug: course.slug, course_title: course.title, course_level: course.level } : null;
}

export async function getCoursePrerequisites(userId: number, courseId: number) {
  const prereqs = ok<{ prerequisite_course_id: number }[]>(await supabase.from("course_prerequisites").select("prerequisite_course_id").eq("course_id", courseId));
  const rows: PrerequisiteRow[] = [];
  for (const prereq of prereqs) {
    const course = ok<CourseRow | null>(await supabase.from("courses").select("id,title").eq("id", prereq.prerequisite_course_id).maybeSingle());
    if (!course) continue;
    const progress = ok<{ status: string } | null>(await supabase.from("course_progress").select("status").eq("user_id", userId).eq("course_id", course.id).maybeSingle());
    rows.push({ id: course.id, title: course.title, status: progress?.status ?? "locked" });
  }
  return rows.sort((a, b) => a.id - b.id);
}

export async function getLessonPrerequisites(userId: number, lessonId: number) {
  const prereqs = ok<{ prerequisite_lesson_id: number }[]>(await supabase.from("lesson_prerequisites").select("prerequisite_lesson_id").eq("lesson_id", lessonId));
  const rows: PrerequisiteRow[] = [];
  for (const prereq of prereqs) {
    const lesson = ok<{ id: number; title: string; order_index: number } | null>(await supabase.from("lessons").select("id,title,order_index").eq("id", prereq.prerequisite_lesson_id).maybeSingle());
    if (!lesson) continue;
    const progress = ok<{ status: string } | null>(await supabase.from("lesson_progress").select("status").eq("user_id", userId).eq("lesson_id", lesson.id).maybeSingle());
    rows.push({ id: lesson.id, title: lesson.title, status: progress?.status ?? "locked" });
  }
  return rows.sort((a, b) => a.id - b.id);
}

export async function getLessonProgressStatus(userId: number, lessonId: number) {
  const { data } = await supabase.from("lesson_progress").select("status").eq("user_id", userId).eq("lesson_id", lessonId).maybeSingle();
  return (data as { status: string } | null)?.status;
}

export async function enrollCourse(userId: number, courseId: number) {
  const { error } = await supabase.from("course_progress").upsert({ user_id: userId, course_id: courseId, status: "available" }, { onConflict: "user_id,course_id", ignoreDuplicates: true });
  if (error) throw new Error(error.message);
}

export async function getLessonBySlug(userId: number, courseSlug: string, lessonSlug: string) {
  void userId;
  const course = ok<CourseRow | null>(await supabase.from("courses").select("id").eq("slug", courseSlug).maybeSingle());
  if (!course) throw new Error("Lesson not found");
  const lesson = ok<LessonRow | null>(await supabase.from("lessons").select("id,course_id,slug,title,content,duration_minutes,order_index").eq("course_id", course.id).eq("slug", lessonSlug).maybeSingle());
  if (!lesson) throw new Error("Lesson not found");
  return lesson;
}

export async function getQuizForLesson(lessonId: number) {
  const quiz = ok<QuizRow | null>(await supabase.from("quizzes").select("id,lesson_id,title,pass_percentage,duration_minutes,attempts_allowed").eq("lesson_id", lessonId).maybeSingle());
  if (!quiz) throw new Error("Quiz not found");
  const questions = ok<QuestionRow[]>(await supabase.from("quiz_questions").select("id,prompt,order_index,points").eq("quiz_id", quiz.id).order("order_index"));
  const output = [];
  for (const question of questions) {
    const options = ok<OptionRow[]>(await supabase.from("quiz_options").select("id,label,order_index").eq("question_id", question.id).order("order_index"));
    output.push({ ...question, options });
  }
  return { ...quiz, questions: output };
}

export async function startQuizAttempt(userId: number, lessonId: number, quizId: number) {
  const active = ok<AttemptRow | null>(await supabase.from("quiz_attempts").select("id,user_id,quiz_id,status,started_at,expires_at,submitted_at,score,passed").eq("user_id", userId).eq("quiz_id", quizId).eq("status", "active").gt("expires_at", new Date().toISOString()).order("id", { ascending: false }).limit(1).maybeSingle());
  if (active) return normalizeAttempt(active);
  const quiz = ok<QuizRow | null>(await supabase.from("quizzes").select("id,lesson_id,title,pass_percentage,duration_minutes,attempts_allowed").eq("id", quizId).maybeSingle());
  if (!quiz || quiz.lesson_id !== lessonId) throw new Error("Quiz not found");
  const attempts = ok<{ id: number }[]>(await supabase.from("quiz_attempts").select("id").eq("user_id", userId).eq("quiz_id", quizId));
  if (attempts.length >= quiz.attempts_allowed) throw new Error("Attempt limit reached");
  await supabase.from("quiz_attempts").update({ status: "expired" }).eq("user_id", userId).eq("quiz_id", quizId).eq("status", "active");
  const expiresAt = new Date(Date.now() + quiz.duration_minutes * 60000).toISOString();
  const { error } = await supabase.from("quiz_attempts").insert({ user_id: userId, quiz_id: quizId, status: "active", expires_at: expiresAt });
  if (error) throw new Error(error.message);
  const created = ok<AttemptRow | null>(await supabase.from("quiz_attempts").select("id,user_id,quiz_id,status,started_at,expires_at,submitted_at,score,passed").eq("user_id", userId).eq("quiz_id", quizId).eq("status", "active").order("id", { ascending: false }).limit(1).maybeSingle());
  return created ? normalizeAttempt(created) : null;
}

export async function submitQuizAttempt(userId: number, attemptId: number) {
  const attempt = ok<AttemptRow | null>(await supabase.from("quiz_attempts").select("id,user_id,quiz_id,status,started_at,expires_at,submitted_at,score,passed").eq("id", attemptId).maybeSingle());
  if (!attempt || attempt.user_id !== userId) throw new Error("Attempt not found");
  if (attempt.status !== "active" || new Date(attempt.expires_at).getTime() <= Date.now()) {
    await supabase.from("quiz_attempts").update({ status: "expired" }).eq("id", attemptId);
    throw new Error("Attempt has expired");
  }
  const questions = ok<QuestionRow[]>(await supabase.from("quiz_questions").select("id,prompt,order_index,points").eq("quiz_id", attempt.quiz_id).order("order_index"));
  const saved = ok<{ question_id: number; is_correct: boolean }[]>(await supabase.from("quiz_answers").select("question_id,is_correct").eq("attempt_id", attemptId));
  const map = new Map(saved.map((a) => [a.question_id, a]));
  let correct = 0, total = 0;
  for (const q of questions) {
    const answer = map.get(q.id);
    if (!answer) throw new Error("Answer missing");
    if (answer.is_correct) correct += q.points;
    total += q.points;
  }
  const score = total === 0 ? 0 : Math.round((correct / total) * 100);
  const quiz = ok<{ pass_percentage: number } | null>(await supabase.from("quizzes").select("pass_percentage").eq("id", attempt.quiz_id).maybeSingle());
  const passPercentage = quiz?.pass_percentage ?? 80;
  const passed = score >= passPercentage;
  await supabase.from("quiz_attempts").update({ status: "submitted", submitted_at: new Date().toISOString(), score, passed }).eq("id", attemptId);
  if (passed) {
    const quizRow = ok<{ lesson_id: number } | null>(await supabase.from("quizzes").select("lesson_id").eq("id", attempt.quiz_id).maybeSingle());
    if (quizRow) {
      await supabase.from("lesson_progress").upsert({ user_id: userId, lesson_id: quizRow.lesson_id, status: "completed", completed_at: new Date().toISOString() }, { onConflict: "user_id,lesson_id" });
      const lesson = ok<{ course_id: number } | null>(await supabase.from("lessons").select("course_id").eq("id", quizRow.lesson_id).maybeSingle());
      if (lesson) {
        const lessonCount = ok<{ id: number }[]>(await supabase.from("lessons").select("id").eq("course_id", lesson.course_id));
        const completed = ok<{ lesson_id: number }[]>(await supabase.from("lesson_progress").select("lesson_id").eq("user_id", userId).eq("status", "completed").in("lesson_id", lessonCount.map((l) => l.id)));
        const complete = completed.length === lessonCount.length;
        await supabase.from("course_progress").upsert({ user_id: userId, course_id: lesson.course_id, status: complete ? "completed" : "in_progress", completed_at: complete ? new Date().toISOString() : null }, { onConflict: "user_id,course_id" });
        if (complete) await createCertificate(userId, lesson.course_id);
      }
    }
  }
  return { score, passed, passPercentage };
}

export async function getActiveAttemptForQuiz(userId: number, lessonId: number) {
  const quiz = ok<QuizRow | null>(await supabase.from("quizzes").select("id,lesson_id,title,pass_percentage,duration_minutes,attempts_allowed").eq("lesson_id", lessonId).maybeSingle());
  if (!quiz) return null;
  const attempt = ok<AttemptRow | null>(await supabase.from("quiz_attempts").select("id,user_id,quiz_id,status,started_at,expires_at,submitted_at,score,passed").eq("user_id", userId).eq("quiz_id", quiz.id).eq("status", "active").order("id", { ascending: false }).limit(1).maybeSingle());
  if (!attempt) return null;
  if (new Date(attempt.expires_at).getTime() <= Date.now()) {
    await supabase.from("quiz_attempts").update({ status: "expired" }).eq("id", attempt.id);
    return null;
  }
  return normalizeAttempt(attempt);
}

export async function getAttemptCount(userId: number, quizId: number) {
  const result = await supabase.from("quiz_attempts").select("id", { count: "exact", head: true }).eq("user_id", userId).eq("quiz_id", quizId);
  if (result.error) throw new Error(result.error.message);
  return result.count ?? 0;
}

export async function saveQuizAnswer(userId: number, attemptId: number, questionId: number, optionId: number) {
  const attempt = ok<AttemptRow | null>(await supabase.from("quiz_attempts").select("id,user_id,quiz_id,status,started_at,expires_at,submitted_at,score,passed").eq("id", attemptId).maybeSingle());
  if (!attempt || attempt.user_id !== userId) throw new Error("Attempt not found");
  if (attempt.status !== "active" || new Date(attempt.expires_at).getTime() <= Date.now()) throw new Error("Attempt has expired");
  const option = ok<{ is_correct: boolean } | null>(await supabase.from("quiz_options").select("is_correct").eq("id", optionId).eq("question_id", questionId).maybeSingle());
  if (!option) throw new Error("Invalid answer");
  const { error } = await supabase.from("quiz_answers").upsert({ attempt_id: attemptId, question_id: questionId, selected_option_id: optionId, is_correct: option.is_correct }, { onConflict: "attempt_id,question_id" });
  if (error) throw new Error(error.message);
}

export async function getSavedAnswers(userId: number, attemptId: number) {
  const attempt = ok<{ user_id: number } | null>(await supabase.from("quiz_attempts").select("user_id").eq("id", attemptId).maybeSingle());
  if (!attempt || attempt.user_id !== userId) throw new Error("Attempt not found");
  return ok<{ question_id: number; selected_option_id: number }[]>(await supabase.from("quiz_answers").select("question_id,selected_option_id").eq("attempt_id", attemptId));
}

export async function getQuizResult(userId: number, attemptId: number) {
  const attempt = ok<AttemptRow | null>(await supabase.from("quiz_attempts").select("id,user_id,quiz_id,status,started_at,expires_at,submitted_at,score,passed").eq("id", attemptId).maybeSingle());
  if (!attempt || attempt.user_id !== userId || attempt.status !== "submitted") throw new Error("Result not found");
  const quiz = ok<{ attempts_allowed: number } | null>(await supabase.from("quizzes").select("attempts_allowed").eq("id", attempt.quiz_id).maybeSingle());
  const attemptsAllowed = quiz?.attempts_allowed ?? 3;
  const attempts = ok<{ id: number }[]>(await supabase.from("quiz_attempts").select("id").eq("user_id", userId).eq("quiz_id", attempt.quiz_id).lte("id", attemptId));
  const attemptNumber = attempts.length || 1;
  const revealCorrect = bool(attempt.passed) === 1 || attemptNumber >= attemptsAllowed;
  const answersRaw = ok<{ question_id: number; selected_option_id: number; is_correct: boolean; quiz_questions: { prompt: string; order_index: number }[]; quiz_options: { label: string }[] }[]>(await supabase.from("quiz_answers").select("question_id,selected_option_id,is_correct,quiz_questions(prompt,order_index),quiz_options(label)").eq("attempt_id", attemptId));
  const answers = answersRaw.map((a) => ({ question_id: a.question_id, prompt: a.quiz_questions[0].prompt, selected_option_id: a.selected_option_id, selected_label: a.quiz_options[0].label, correct_option_id: null as number | null, correct_label: null as string | null, is_correct: a.is_correct ? 1 : 0 }));
  if (revealCorrect) {
    const correctOptions = ok<{ question_id: number; id: number; label: string }[]>(await supabase.from("quiz_options").select("question_id,id,label").eq("is_correct", true).in("question_id", answers.map((a) => a.question_id)));
    const map = new Map(correctOptions.map((o) => [o.question_id, o]));
    for (const answer of answers) { const c = map.get(answer.question_id); answer.correct_option_id = c?.id ?? null; answer.correct_label = c?.label ?? null; }
  }
  const completionSeconds = attempt.submitted_at && attempt.started_at ? Math.max(0, Math.round((new Date(attempt.submitted_at).getTime() - new Date(attempt.started_at).getTime()) / 1000)) : 0;
  const quizLesson = ok<{ lesson_id: number } | null>(await supabase.from("quizzes").select("lesson_id").eq("id", attempt.quiz_id).maybeSingle());
  const nextLesson = bool(attempt.passed) === 1 && quizLesson ? await getNextLesson(quizLesson.lesson_id) : null;
  return { attempt: normalizeAttempt(attempt), answers, revealCorrect, attemptNumber, attemptsAllowed, completionSeconds, nextLesson };
}

export async function getNextLesson(lessonId: number) {
  const current = ok<{ course_id: number; order_index: number } | null>(await supabase.from("lessons").select("course_id,order_index").eq("id", lessonId).maybeSingle());
  if (!current) return null;
  return ok<{ id: number; slug: string; title: string } | null>(await supabase.from("lessons").select("id,slug,title").eq("course_id", current.course_id).gt("order_index", current.order_index).order("order_index").limit(1).maybeSingle());
}

export async function createCertificate(userId: number, courseId: number) {
  const existing = ok<{ code: string } | null>(await supabase.from("certificates").select("code").eq("user_id", userId).eq("course_id", courseId).maybeSingle());
  if (existing) return existing.code;
  for (let i = 0; i < 10; i += 1) {
    const code = randomBytes(6).toString("hex").toUpperCase();
    const { error } = await supabase.from("certificates").insert({ user_id: userId, course_id: courseId, code });
    if (!error) return code;
  }
  throw new Error("Unable to create certificate code");
}

export async function getCertificatesForUser(userId: number) {
  const certs = ok<{ id: number; user_id: number; course_id: number; code: string; issued_at: string }[]>(await supabase.from("certificates").select("id,user_id,course_id,code,issued_at").eq("user_id", userId).order("issued_at", { ascending: false }));
  const output: CertificateRow[] = [];
  for (const cert of certs) {
    const course = ok<{ title: string; level: string } | null>(await supabase.from("courses").select("title,level").eq("id", cert.course_id).maybeSingle());
    const user = ok<{ name: string | null; phone: string } | null>(await supabase.from("users").select("name,phone").eq("id", cert.user_id).maybeSingle());
    if (course && user) output.push({ ...cert, course_title: course.title, course_level: course.level, user_name: user.name, phone: user.phone });
  }
  return output;
}

export async function getCertificateByCode(code: string) {
  const cert = ok<{ id: number; user_id: number; course_id: number; code: string; issued_at: string } | null>(await supabase.from("certificates").select("id,user_id,course_id,code,issued_at").eq("code", code.toUpperCase()).maybeSingle());
  if (!cert) return null;
  const course = ok<{ title: string; level: string } | null>(await supabase.from("courses").select("title,level").eq("id", cert.course_id).maybeSingle());
  const user = ok<{ name: string | null; phone: string } | null>(await supabase.from("users").select("name,phone").eq("id", cert.user_id).maybeSingle());
  return course && user ? { ...cert, course_title: course.title, course_level: course.level, user_name: user.name, phone: user.phone } : null;
}

export async function getCertificateByCodeForUser(userId: number, code: string) {
  const cert = await getCertificateByCode(code);
  return cert?.user_id === userId ? cert : null;
}

export async function getAdminCourses() {
  return ok<AdminCourseRow[]>(await supabase.from("courses").select("id,slug,title,description,level,order_index").order("order_index"));
}

export async function getWebinars() {
  return ok<WebinarRow[]>(await supabase.from("webinars").select("id,title,description,date_at,link,status,created_at").order("date_at", { ascending: true }));
}

export async function getDigitalTools() {
  return ok<DigitalToolRow[]>(await supabase.from("digital_tools").select("id,title,description,category,link,created_at").order("created_at", { ascending: false }));
}

export async function getOpportunities() {
  return ok<OpportunityRow[]>(await supabase.from("opportunities").select("id,title,description,organization,deadline,link,created_at").order("created_at", { ascending: false }));
}

export async function savePortalItem(table: "webinars" | "digital_tools" | "opportunities", input: Record<string, unknown>, id?: number) {
  const query = id
    ? supabase.from(table).update(input).eq("id", id)
    : supabase.from(table).insert(input);
  const { error } = await query;
  if (error) throw new Error(error.message);
}

export async function getAdminCourse(id: number) {
  return ok<AdminCourseRow | null>(await supabase.from("courses").select("id,slug,title,description,level,order_index").eq("id", id).maybeSingle());
}

export async function createAdminCourse(input: { slug: string; title: string; description: string; level: string; orderIndex: number }) {
  const { error } = await supabase.from("courses").insert({ slug: input.slug, title: input.title, description: input.description, level: input.level, order_index: input.orderIndex });
  if (error) throw new Error(error.message);
}

export async function updateAdminCourse(id: number, input: { slug: string; title: string; description: string; level: string; orderIndex: number }) {
  const { error } = await supabase.from("courses").update({ slug: input.slug, title: input.title, description: input.description, level: input.level, order_index: input.orderIndex }).eq("id", id);
  if (error) throw new Error(error.message);
}

export async function getAdminLessons() {
  const lessons = ok<{ id: number; course_id: number; slug: string; title: string; title_sw: string | null; content: string; content_sw: string | null; benefits: string; benefits_sw: string; video_url: string | null; duration_minutes: number; order_index: number }[]>(await supabase.from("lessons").select("id,course_id,slug,title,title_sw,content,content_sw,benefits,benefits_sw,video_url,duration_minutes,order_index").order("order_index"));
  const output: AdminLessonRow[] = [];
  for (const lesson of lessons) {
    const course = ok<{ title: string } | null>(await supabase.from("courses").select("title").eq("id", lesson.course_id).maybeSingle());
    if (course) output.push({ ...lesson, course_title: course.title });
  }
  return output;
}

export async function getAdminLesson(id: number) {
  const lesson = ok<AdminLessonRow | null>(await supabase.from("lessons").select("id,course_id,slug,title,title_sw,content,content_sw,benefits,benefits_sw,video_url,duration_minutes,order_index").eq("id", id).maybeSingle());
  if (!lesson) return null;
  const course = ok<{ title: string } | null>(await supabase.from("courses").select("title").eq("id", lesson.course_id).maybeSingle());
  return course ? { ...lesson, course_title: course.title } : null;
}

export async function createAdminLesson(input: { courseId: number; slug: string; title: string; titleSw: string; content: string; contentSw: string; benefits: string; benefitsSw: string; videoUrl: string; durationMinutes: number; orderIndex: number }) {
  const { error } = await supabase.from("lessons").insert({ course_id: input.courseId, slug: input.slug, title: input.title, title_sw: input.titleSw || null, content: input.content, content_sw: input.contentSw || null, benefits: input.benefits, benefits_sw: input.benefitsSw, video_url: input.videoUrl || null, duration_minutes: input.durationMinutes, order_index: input.orderIndex });
  if (error) throw new Error(error.message);
}

export async function updateAdminLesson(id: number, input: { courseId: number; slug: string; title: string; titleSw: string; content: string; contentSw: string; benefits: string; benefitsSw: string; videoUrl: string; durationMinutes: number; orderIndex: number }) {
  const { error } = await supabase.from("lessons").update({ course_id: input.courseId, slug: input.slug, title: input.title, title_sw: input.titleSw || null, content: input.content, content_sw: input.contentSw || null, benefits: input.benefits, benefits_sw: input.benefitsSw, video_url: input.videoUrl || null, duration_minutes: input.durationMinutes, order_index: input.orderIndex }).eq("id", id);
  if (error) throw new Error(error.message);
}

export async function getAdminQuizzes() {
  const quizzes = ok<{ id: number; lesson_id: number; title: string; pass_percentage: number; duration_minutes: number; attempts_allowed: number }[]>(await supabase.from("quizzes").select("id,lesson_id,title,pass_percentage,duration_minutes,attempts_allowed").order("id"));
  const output: AdminQuizRow[] = [];
  for (const q of quizzes) {
    const lesson = ok<{ title: string } | null>(await supabase.from("lessons").select("title").eq("id", q.lesson_id).maybeSingle());
    if (lesson) output.push({ ...q, lesson_title: lesson.title });
  }
  return output;
}

export async function getAdminQuiz(id: number) {
  const quiz = ok<{ id: number; lesson_id: number; title: string; pass_percentage: number; duration_minutes: number; attempts_allowed: number } | null>(await supabase.from("quizzes").select("id,lesson_id,title,pass_percentage,duration_minutes,attempts_allowed").eq("id", id).maybeSingle());
  if (!quiz) return null;
  const lesson = ok<{ title: string } | null>(await supabase.from("lessons").select("title").eq("id", quiz.lesson_id).maybeSingle());
  if (!lesson) return null;
  const questions = ok<{ id: number; prompt: string; order_index: number; points: number }[]>(await supabase.from("quiz_questions").select("id,prompt,order_index,points").eq("quiz_id", id).order("order_index"));
  const output: AdminQuestionRow[] = [];
  for (const question of questions) {
    const options = ok<{ id: number; label: string; is_correct: boolean; order_index: number }[]>(await supabase.from("quiz_options").select("id,label,is_correct,order_index").eq("question_id", question.id).order("order_index"));
    output.push({ ...question, options: options.map((o) => ({ ...o, is_correct: o.is_correct ? 1 : 0 })) });
  }
  return { ...quiz, lesson_title: lesson.title, questions: output };
}

export async function saveAdminQuiz(input: { id?: number; lessonId: number; title: string; passPercentage: number; durationMinutes: number; attemptsAllowed: number; questions: { prompt: string; points: number; options: { label: string; isCorrect: boolean }[] }[] }) {
  let quizId = input.id;
  if (quizId) {
    const { error } = await supabase.from("quizzes").update({ lesson_id: input.lessonId, title: input.title, pass_percentage: input.passPercentage, duration_minutes: input.durationMinutes, attempts_allowed: input.attemptsAllowed }).eq("id", quizId);
    if (error) throw new Error(error.message);
    await supabase.from("quiz_questions").delete().eq("quiz_id", quizId);
  } else {
    const created = ok<{ id: number } | null>(await supabase.from("quizzes").insert({ lesson_id: input.lessonId, title: input.title, pass_percentage: input.passPercentage, duration_minutes: input.durationMinutes, attempts_allowed: input.attemptsAllowed }).select("id").single());
    if (!created) throw new Error("Unable to create quiz");
    quizId = created.id;
  }
  for (let qi = 0; qi < input.questions.length; qi += 1) {
    const question = input.questions[qi];
    const created = ok<{ id: number } | null>(await supabase.from("quiz_questions").insert({ quiz_id: quizId, prompt: question.prompt, order_index: qi + 1, points: question.points }).select("id").single());
    if (!created) throw new Error("Unable to create question");
    for (let oi = 0; oi < question.options.length; oi += 1) {
      const option = question.options[oi];
      const { error } = await supabase.from("quiz_options").insert({ question_id: created.id, label: option.label, is_correct: option.isCorrect, order_index: oi + 1 });
      if (error) throw new Error(error.message);
    }
  }
}

export async function seedDatabase() {
  const courses = [
    ["digital-marketing-foundations", "Digital Marketing Foundations", "Build a practical foundation in audiences, channels, positioning, and campaigns.", "Beginner", 1],
    ["content-and-social-marketing", "Content and Social Marketing", "Plan useful content, publish consistently, and engage communities across social channels.", "Intermediate", 2],
    ["analytics-and-performance", "Analytics and Performance", "Measure campaign performance, interpret data, and improve decisions with experimentation.", "Advanced", 3],
  ] as const;
  for (const c of courses) await supabase.from("courses").upsert({ slug: c[0], title: c[1], description: c[2], level: c[3], order_index: c[4] }, { onConflict: "slug" });
  const courseRows = ok<{ id: number; slug: string }[]>(await supabase.from("courses").select("id,slug").in("slug", courses.map((c) => c[0])));
  const map = new Map(courseRows.map((c) => [c.slug, c.id]));
  const foundation = map.get(courses[0][0])!, content = map.get(courses[1][0])!, analytics = map.get(courses[2][0])!;
  await supabase.from("course_prerequisites").upsert([{ course_id: content, prerequisite_course_id: foundation }, { course_id: analytics, prerequisite_course_id: content }], { onConflict: "course_id,prerequisite_course_id", ignoreDuplicates: true });
  const lessons = [
    [foundation, "audience-and-positioning", "Audience and Positioning", "Define a target audience, customer problem, and clear value proposition.", 15, 1],
    [foundation, "channel-strategy", "Channel Strategy", "Match audience needs to owned, earned, and paid digital channels.", 15, 2],
    [content, "content-planning", "Content Planning", "Turn audience insights into an editorial plan and measurable content goals.", 15, 1],
    [content, "social-community", "Social Community", "Build a repeatable social publishing and community response workflow.", 15, 2],
    [analytics, "metrics-and-kpis", "Metrics and KPIs", "Choose metrics that connect marketing activity to business outcomes.", 15, 1],
    [analytics, "testing-and-optimization", "Testing and Optimization", "Use hypotheses, experiments, and results to improve campaigns.", 15, 2],
  ] as const;
  for (const l of lessons) await supabase.from("lessons").upsert({ course_id: l[0], slug: l[1], title: l[2], content: l[3], duration_minutes: l[4], order_index: l[5] }, { onConflict: "course_id,slug" });
  const lessonRows = ok<{ id: number; course_id: number; slug: string }[]>(await supabase.from("lessons").select("id,course_id,slug").in("course_id", [foundation, content, analytics]));
  const lessonMap = new Map(lessonRows.map((l) => [`${l.course_id}:${l.slug}`, l.id]));
  const ids = lessons.map((l) => lessonMap.get(`${l[0]}:${l[1]}`)!);
  await supabase.from("lesson_prerequisites").upsert([{ lesson_id: ids[1], prerequisite_lesson_id: ids[0] }, { lesson_id: ids[3], prerequisite_lesson_id: ids[2] }, { lesson_id: ids[5], prerequisite_lesson_id: ids[4] }], { onConflict: "lesson_id,prerequisite_lesson_id", ignoreDuplicates: true });
  const translations = [
    ["audience-and-positioning", "Hadha na Nafasi", "Elewa hadha lengwa, tatizo la mteja, na thamani ya kipekee.", ["Tambua hadha lengwa", "Eleza tatizo la mteja", "Andika dhamira ya thamani"]],
    ["channel-strategy", "Mkakati wa Njia", "Chagua njia zinazolingana na tabia ya hadha na lengo la kampeni.", ["Linganisha njia za miliki, za kulipwa, na za faida", "Chagua njia kwa evidence", "Panga kipimo cha kila njia"]],
    ["content-planning", "Mipango ya Maudhui", "Geuza maarifa ya hadha kuwa mpango wa maudhui unaoweza kupimika.", ["Andika lengo la maudhui", "Panga mada kwa hadha", "Weka ratiba na kipimo"]],
    ["social-community", "Jamii ya Mitandao", "Jenga mtindo wa kuchapisha na kujibu jamii kwa uthabiti.", ["Tengeneza ratiba ya majibu", "Sikiliza mazungumzo", "Panga escalations"]],
    ["metrics-and-kpis", "Vipimo na KPIs", "Chagua vipimo vinavyounganisha shughuli za uuzaji na matokeo ya biashara.", ["Unganisha KPI na lengo", "Chagua metric ya matokeo", "Kagua data kwa muktadha"]],
    ["testing-and-optimization", "Jaribio na Uboreshaji", "Tumia dhana, majaribio, na matokeo kuboresha kampeni.", ["Tengeneza hypothesis", "Badilisha kigezo kimoja", "Tumia matokeo kwa uamuzi"]],
  ] as const;
  for (const t of translations) {
    const id = lessonRows.find((l) => l.slug === t[0])?.id;
    if (id) await supabase.from("lessons").update({ title_sw: t[1], content_sw: t[2], benefits: JSON.stringify(["Apply the idea to a real campaign", "Explain the concept clearly", "Use a simple next step"]), benefits_sw: JSON.stringify(t[3]), video_url: null }).eq("id", id);
  }
  const quizSets = [
    [ids[0], "Audience and Positioning Check", ["What is a target audience?", "A specific group most likely to need the offer", "Everyone online", "Only existing customers"], ["What makes positioning clear?", "It explains the distinct value for a chosen audience", "It lists every feature", "It uses the most popular slogan"]],
    [ids[1], "Channel Strategy Check", ["Which channel is owned?", "A brand website", "A newspaper article", "A competitor's social page"], ["What should guide channel selection?", "Audience behavior and campaign goals", "The most expensive option", "The channel with the most logos"]],
    [ids[2], "Content Planning Check", ["What begins a useful content plan?", "Audience insight and a clear objective", "A long list of topics", "A posting calendar only"], ["What should a content KPI measure?", "Progress toward a stated objective", "The number of fonts used", "Every possible activity"]],
    [ids[3], "Social Community Check", ["What is a community response workflow?", "A repeatable process for listening, replying, and escalating", "A list of hashtags", "A monthly report only"], ["Why monitor social conversations?", "To understand needs and respond in context", "To hide negative feedback", "To replace customer research"]],
    [ids[4], "Metrics and KPIs Check", ["What is a KPI?", "A measurable indicator linked to an objective", "A social media feature", "A campaign budget"], ["Which metric is closest to conversion?", "Completed desired action", "Number of followers", "Number of posts"]],
    [ids[5], "Testing and Optimization Check", ["What should an experiment test?", "A clear hypothesis with one primary change", "Every possible variable", "A slogan without a goal"], ["What comes after an experiment?", "Interpret results and apply learning", "Delete the campaign", "Publish the same result everywhere"]],
  ] as const;
  for (const set of quizSets) {
    await supabase.from("quizzes").upsert({ lesson_id: set[0], title: set[1], pass_percentage: 80, duration_minutes: 30, attempts_allowed: 3 }, { onConflict: "lesson_id" });
    const quiz = ok<{ id: number } | null>(await supabase.from("quizzes").select("id").eq("lesson_id", set[0]).maybeSingle());
    if (!quiz) continue;
    for (let qi = 0; qi < 2; qi += 1) {
      const q = set[qi + 2] as readonly string[];
      const existing = ok<{ id: number } | null>(await supabase.from("quiz_questions").select("id").eq("quiz_id", quiz.id).eq("prompt", q[0]).maybeSingle());
      let questionId = existing?.id;
      if (!questionId) {
        const created = ok<{ id: number } | null>(await supabase.from("quiz_questions").insert({ quiz_id: quiz.id, prompt: q[0], order_index: qi + 1, points: 1 }).select("id").single());
        if (!created) continue;
        questionId = created.id;
      }
      const options = ok<{ id: number }[]>(await supabase.from("quiz_options").select("id").eq("question_id", questionId));
      if (options.length === 0) for (let oi = 0; oi < 3; oi += 1) await supabase.from("quiz_options").insert({ question_id: questionId, label: q[oi + 1], is_correct: oi === 0, order_index: oi + 1 });
    }
  }
}
