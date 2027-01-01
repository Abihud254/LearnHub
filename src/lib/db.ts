import {
  DatabaseSync,
  type SQLInputValue,
} from "node:sqlite";
import { mkdirSync, readFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { schemaSql } from "./schema-content";
import path from "node:path";

type UserRow = {
  id: number;
  phone: string;
  name: string | null;
  role: string;
};

type CourseRow = {
  id: number;
  slug: string;
  title: string;
  description: string;
  order_index: number;
};

type CourseCardRow = {
  id: number;
  slug: string;
  title: string;
  description: string;
  level: string;
  order_index: number;
  lesson_count: number;
  completed_count: number;
  progress_status: string | null;
};

type PrerequisiteRow = {
  id: number;
  title: string;
  status: string;
};

type LessonRow = {
  id: number;
  course_id: number;
  slug: string;
  title: string;
  content: string;
  duration_minutes: number;
  order_index: number;
};

type LessonReaderRow = LessonRow & {
  title_sw: string | null;
  content_sw: string | null;
  benefits: string;
  benefits_sw: string;
  video_url: string | null;
  course_slug: string;
  course_title: string;
  course_level: string;
};

type QuizRow = {
  id: number;
  lesson_id: number;
  title: string;
  pass_percentage: number;
  duration_minutes: number;
  attempts_allowed: number;
};

type QuestionRow = {
  id: number;
  prompt: string;
  order_index: number;
  points: number;
};

type OptionRow = {
  id: number;
  label: string;
  order_index: number;
};

type AttemptRow = {
  id: number;
  user_id: number;
  quiz_id: number;
  status: string;
  started_at: string;
  expires_at: string;
  submitted_at: string | null;
  score: number | null;
  passed: number | null;
};

type AnswerRow = {
  question_id: number;
  prompt: string;
  selected_option_id: number;
  selected_label: string;
  correct_option_id: number | null;
  correct_label: string | null;
  is_correct: number;
};

type CertificateRow = {
  id: number;
  user_id: number;
  course_id: number;
  code: string;
  issued_at: string;
  course_title: string;
  course_level: string;
  user_name: string | null;
  phone: string;
};

type AdminCourseRow = {
  id: number;
  slug: string;
  title: string;
  description: string;
  level: string;
  order_index: number;
};

type AdminLessonRow = {
  id: number;
  course_id: number;
  course_title: string;
  slug: string;
  title: string;
  title_sw: string | null;
  content: string;
  content_sw: string | null;
  benefits: string;
  benefits_sw: string;
  video_url: string | null;
  duration_minutes: number;
  order_index: number;
};

type AdminQuizRow = {
  id: number;
  lesson_id: number;
  lesson_title: string;
  title: string;
  pass_percentage: number;
  duration_minutes: number;
  attempts_allowed: number;
};

type AdminQuestionRow = {
  id: number;
  prompt: string;
  order_index: number;
  points: number;
  options: { id: number; label: string; is_correct: number; order_index: number }[];
};

type OtpRow = {
  phone: string;
  code_hash: string;
  expires_at: string;
  attempts: number;
};

const databasePath =
  process.env.DATABASE_PATH ??
  path.join(process.cwd(), "data", "learnhub.sqlite");

mkdirSync(path.dirname(databasePath), { recursive: true });

const database = new DatabaseSync(databasePath);
database.exec("PRAGMA foreign_keys = ON");
try {
  database.exec(
    readFileSync(path.join(process.cwd(), "src", "lib", "schema.sql"), "utf8"),
  );
} catch (error) {
  if (
    (error as NodeJS.ErrnoException).code !== "ENOENT" &&
    (error as NodeJS.ErrnoException).code !== "MODULE_NOT_FOUND"
  ) {
    throw error;
  }
  const courseCount =
    (
      database.prepare("SELECT COUNT(*) AS count FROM courses").get() as {
        count: number;
      }
    ).count;
  if (courseCount === 0) seedDatabase();
  database.exec(schemaSql);
}
const courseColumns = database
  .prepare("PRAGMA table_info(courses)")
  .all() as { name: string }[];
if (!courseColumns.some((column) => column.name === "level")) {
  database.exec(
    "ALTER TABLE courses ADD COLUMN level TEXT NOT NULL DEFAULT 'Beginner'",
  );
}
const quizColumns = database
  .prepare("PRAGMA table_info(quizzes)")
  .all() as { name: string }[];
if (!quizColumns.some((column) => column.name === "attempts_allowed")) {
  database.exec(
    "ALTER TABLE quizzes ADD COLUMN attempts_allowed INTEGER NOT NULL DEFAULT 3",
  );
}
const lessonColumns = database
  .prepare("PRAGMA table_info(lessons)")
  .all() as { name: string }[];
const lessonColumnDefinitions = [
  ["title_sw", "TEXT"],
  ["content_sw", "TEXT"],
  ["benefits", "TEXT NOT NULL DEFAULT '[]'"],
  ["benefits_sw", "TEXT NOT NULL DEFAULT '[]'"],
  ["video_url", "TEXT"],
] as const;
for (const [name, definition] of lessonColumnDefinitions) {
  if (!lessonColumns.some((column) => column.name === name)) {
    database.exec(`ALTER TABLE lessons ADD COLUMN ${name} ${definition}`);
  }
}

function get<T>(sql: string, ...params: SQLInputValue[]): T | undefined {
  return database.prepare(sql).get(...params) as T | undefined;
}

function all<T>(sql: string, ...params: SQLInputValue[]): T[] {
  return database.prepare(sql).all(...params) as T[];
}

function run(sql: string, ...params: SQLInputValue[]) {
  return database.prepare(sql).run(...params);
}

export function getUserByPhone(phone: string) {
  return get<UserRow>(
    "SELECT id, phone, name, role FROM users WHERE phone = ?",
    phone,
  );
}

export function createUser(phone: string, name?: string) {
  run(
    "INSERT OR IGNORE INTO users(phone, name) VALUES (?, ?)",
    phone,
    name ?? null,
  );
  return getUserByPhone(phone);
}

export function saveOtp(phone: string, codeHash: string, expiresAt: string) {
  run(
    `INSERT OR REPLACE INTO otp_codes(phone, code_hash, expires_at, attempts)
     VALUES (?, ?, ?, 0)`,
    phone,
    codeHash,
    expiresAt,
  );
}

export function verifyOtpCode(
  phone: string,
  codeHash: string,
): { status: "verified"; user: UserRow } | { status: "missing" | "expired" | "locked" | "wrong"; attemptsRemaining?: number } {
  const otp = get<OtpRow>(
    "SELECT phone, code_hash, expires_at, attempts FROM otp_codes WHERE phone = ?",
    phone,
  );
  if (!otp) return { status: "missing" };
  if (new Date(otp.expires_at).getTime() <= Date.now()) {
    run("DELETE FROM otp_codes WHERE phone = ?", phone);
    return { status: "expired" };
  }
  if (otp.attempts >= 5) return { status: "locked" };
  if (otp.code_hash !== codeHash) {
    const attempts = otp.attempts + 1;
    run("UPDATE otp_codes SET attempts = ? WHERE phone = ?", attempts, phone);
    return {
      status: attempts >= 5 ? "locked" : "wrong",
      attemptsRemaining: Math.max(0, 5 - attempts),
    };
  }
  run("DELETE FROM otp_codes WHERE phone = ?", phone);
  const user = createUser(phone);
  if (!user) throw new Error("Unable to create user");
  return { status: "verified", user };
}

export function getCourseCards(userId: number) {
  return all<CourseCardRow>(
    `SELECT c.id, c.slug, c.title, c.description, c.level, c.order_index,
            (SELECT COUNT(*) FROM lessons l WHERE l.course_id = c.id) AS lesson_count,
            (SELECT COUNT(*)
             FROM lesson_progress lp
             JOIN lessons l ON l.id = lp.lesson_id
             WHERE l.course_id = c.id AND lp.user_id = ?
               AND lp.status = 'completed') AS completed_count,
            cp.status AS progress_status
     FROM courses c
     LEFT JOIN course_progress cp
       ON cp.course_id = c.id AND cp.user_id = ?
     ORDER BY c.order_index`,
    userId,
    userId,
  );
}

export function getCourseBasicBySlug(slug: string) {
  return get<CourseRow & { level: string }>(
    `SELECT id, slug, title, description, level, order_index
     FROM courses WHERE slug = ?`,
    slug,
  );
}

export function getLessonsForCourse(courseId: number) {
  return all<LessonRow>(
    `SELECT id, course_id, slug, title, content, duration_minutes, order_index
     FROM lessons WHERE course_id = ? ORDER BY order_index`,
    courseId,
  );
}

export function getLessonForReader(courseSlug: string, lessonSlug: string) {
  return get<LessonReaderRow>(
    `SELECT l.id, l.course_id, l.slug, l.title, l.title_sw,
            l.content, l.content_sw, l.benefits, l.benefits_sw,
            l.video_url, l.duration_minutes, l.order_index,
            c.slug AS course_slug, c.title AS course_title,
            c.level AS course_level
     FROM lessons l
     JOIN courses c ON c.id = l.course_id
     WHERE c.slug = ? AND l.slug = ?`,
    courseSlug,
    lessonSlug,
  );
}

export function getCoursePrerequisites(userId: number, courseId: number) {
  return all<PrerequisiteRow>(
    `SELECT c.id, c.title,
            COALESCE(cp.status, 'locked') AS status
     FROM course_prerequisites prereq
     JOIN courses c ON c.id = prereq.prerequisite_course_id
     LEFT JOIN course_progress cp
       ON cp.course_id = c.id AND cp.user_id = ?
     WHERE prereq.course_id = ?
     ORDER BY c.order_index`,
    userId,
    courseId,
  );
}

export function getLessonPrerequisites(userId: number, lessonId: number) {
  return all<PrerequisiteRow>(
    `SELECT l.id, l.title,
            COALESCE(lp.status, 'locked') AS status
     FROM lesson_prerequisites prereq
     JOIN lessons l ON l.id = prereq.prerequisite_lesson_id
     LEFT JOIN lesson_progress lp
       ON lp.lesson_id = l.id AND lp.user_id = ?
     WHERE prereq.lesson_id = ?
     ORDER BY l.order_index`,
    userId,
    lessonId,
  );
}

export function getLessonProgressStatus(userId: number, lessonId: number) {
  return get<{ status: string }>(
    "SELECT status FROM lesson_progress WHERE user_id = ? AND lesson_id = ?",
    userId,
    lessonId,
  )?.status;
}

export function enrollCourse(userId: number, courseId: number) {
  run(
    `INSERT OR IGNORE INTO course_progress
     (user_id, course_id, status)
     VALUES (?, ?, 'available')`,
    userId,
    courseId,
  );
}

export function getLessonBySlug(
  userId: number,
  courseSlug: string,
  lessonSlug: string,
) {
  const lesson = get<LessonRow>(
    `SELECT l.id, l.course_id, l.slug, l.title, l.content,
            l.duration_minutes, l.order_index
     FROM lessons l
     JOIN courses c ON c.id = l.course_id
     WHERE c.slug = ? AND l.slug = ?`,
    courseSlug,
    lessonSlug,
  );
  if (!lesson) throw new Error("Lesson not found");
  return lesson;
}

export function getQuizForLesson(lessonId: number) {
  const quiz = get<QuizRow>(
    `SELECT id, lesson_id, title, pass_percentage, duration_minutes,
            attempts_allowed
     FROM quizzes WHERE lesson_id = ?`,
    lessonId,
  );
  if (!quiz) throw new Error("Quiz not found");

  const questions = all<QuestionRow>(
    `SELECT id, prompt, order_index, points
     FROM quiz_questions WHERE quiz_id = ? ORDER BY order_index`,
    quiz.id,
  );
  return {
    ...quiz,
    questions: questions.map((question) => ({
      ...question,
      options: all<OptionRow>(
        `SELECT id, label, order_index
         FROM quiz_options WHERE question_id = ? ORDER BY order_index`,
        question.id,
      ),
    })),
  };
}

export function startQuizAttempt(
  userId: number,
  lessonId: number,
  quizId: number,
) {
  const active = get<AttemptRow>(
    `SELECT id, user_id, quiz_id, status, started_at, expires_at,
            submitted_at, score, passed
     FROM quiz_attempts
     WHERE user_id = ? AND quiz_id = ? AND status = 'active'
       AND expires_at > CURRENT_TIMESTAMP
     ORDER BY id DESC LIMIT 1`,
    userId,
    quizId,
  );
  if (active) return active;

  const quiz = get<QuizRow>(
    `SELECT id, lesson_id, title, pass_percentage, duration_minutes,
            attempts_allowed FROM quizzes WHERE id = ?`,
    quizId,
  );
  if (!quiz || quiz.lesson_id !== lessonId) throw new Error("Quiz not found");
  const attemptCount =
    get<{ count: number }>(
      "SELECT COUNT(*) AS count FROM quiz_attempts WHERE user_id = ? AND quiz_id = ?",
      userId,
      quizId,
    )?.count ?? 0;
  if (attemptCount >= quiz.attempts_allowed) {
    throw new Error("Attempt limit reached");
  }
  run(
    `UPDATE quiz_attempts SET status = 'expired'
     WHERE user_id = ? AND quiz_id = ? AND status = 'active'`,
    userId,
    quizId,
  );
  run(
    `INSERT INTO quiz_attempts(user_id, quiz_id, status, expires_at)
     VALUES (?, ?, 'active', datetime(CURRENT_TIMESTAMP, '+' || ? || ' minutes'))`,
    userId,
    quizId,
    quiz.duration_minutes,
  );
  return get<AttemptRow>(
    `SELECT id, user_id, quiz_id, status, started_at, expires_at,
            submitted_at, score, passed
     FROM quiz_attempts
     WHERE user_id = ? AND quiz_id = ? AND status = 'active'
     ORDER BY id DESC LIMIT 1`,
    userId,
    quizId,
  );
}

export function submitQuizAttempt(
  userId: number,
  attemptId: number,
) {
  const attempt = get<AttemptRow>(
    `SELECT id, user_id, quiz_id, status, started_at, expires_at,
            submitted_at, score, passed
     FROM quiz_attempts WHERE id = ?`,
    attemptId,
  );
  if (!attempt || attempt.user_id !== userId) throw new Error("Attempt not found");
  const expiresAt = new Date(`${attempt.expires_at}Z`).getTime();
  if (attempt.status !== "active" || expiresAt <= Date.now()) {
    run("UPDATE quiz_attempts SET status = 'expired' WHERE id = ?", attemptId);
    throw new Error("Attempt has expired");
  }

  const questions = all<QuestionRow>(
    `SELECT id, prompt, order_index, points
     FROM quiz_questions WHERE quiz_id = ? ORDER BY order_index`,
    attempt.quiz_id,
  );
  let correct = 0;
  let total = 0;

  const savedAnswers = all<{ question_id: number; is_correct: number }>(
    `SELECT question_id, is_correct FROM quiz_answers WHERE attempt_id = ?`,
    attemptId,
  );
  const savedByQuestion = new Map(
    savedAnswers.map((answer) => [answer.question_id, answer]),
  );
  for (const question of questions) {
    const answer = savedByQuestion.get(question.id);
    if (!answer) throw new Error("Answer missing");
    const isCorrect = answer.is_correct === 1;
    correct += isCorrect ? question.points : 0;
    total += question.points;
  }

  const score = total === 0 ? 0 : Math.round((correct / total) * 100);
  const passPercentage =
    get<{ pass_percentage: number }>(
      "SELECT pass_percentage FROM quizzes WHERE id = ?",
      attempt.quiz_id,
    )?.pass_percentage ?? 80;
  const passed = score >= passPercentage;

  run(
    `UPDATE quiz_attempts
     SET status = 'submitted', submitted_at = CURRENT_TIMESTAMP,
         score = ?, passed = ?
     WHERE id = ?`,
    score,
    passed ? 1 : 0,
    attemptId,
  );

  if (passed) {
    const lessonId =
      get<{ lesson_id: number }>(
        "SELECT lesson_id FROM quizzes WHERE id = ?",
        attempt.quiz_id,
      )?.lesson_id;
    if (lessonId) {
      run(
        `INSERT OR REPLACE INTO lesson_progress
         (user_id, lesson_id, status, completed_at)
         VALUES (?, ?, 'completed', CURRENT_TIMESTAMP)`,
        userId,
        lessonId,
      );
      const courseId =
        get<{ course_id: number }>(
          "SELECT course_id FROM lessons WHERE id = ?",
          lessonId,
        )?.course_id;
      if (courseId) {
        const lessonCount =
          get<{ count: number }>(
            "SELECT COUNT(*) AS count FROM lessons WHERE course_id = ?",
            courseId,
          )?.count ?? 0;
        const completedCount =
          get<{ count: number }>(
            `SELECT COUNT(*) AS count
             FROM lesson_progress lp
             JOIN lessons l ON l.id = lp.lesson_id
             WHERE lp.user_id = ? AND l.course_id = ?
               AND lp.status = 'completed'`,
            userId,
            courseId,
          )?.count ?? 0;
        run(
          `INSERT OR REPLACE INTO course_progress
           (user_id, course_id, status, completed_at)
           VALUES (?, ?, ?, ?)`,
          userId,
          courseId,
          completedCount === lessonCount ? "completed" : "in_progress",
          completedCount === lessonCount ? new Date().toISOString() : null,
        );
        if (completedCount === lessonCount) {
          createCertificate(userId, courseId);
        }
      }
    }
  }
  return { score, passed, passPercentage };
}

export function getActiveAttemptForQuiz(userId: number, lessonId: number) {
  const quiz = get<QuizRow>(
    `SELECT id, lesson_id, title, pass_percentage, duration_minutes,
            attempts_allowed FROM quizzes WHERE lesson_id = ?`,
    lessonId,
  );
  if (!quiz) return null;
  const attempt = get<AttemptRow>(
    `SELECT id, user_id, quiz_id, status, started_at, expires_at,
            submitted_at, score, passed
     FROM quiz_attempts
     WHERE user_id = ? AND quiz_id = ? AND status = 'active'
     ORDER BY id DESC LIMIT 1`,
    userId,
    quiz.id,
  );
  if (!attempt) return null;
  if (new Date(`${attempt.expires_at}Z`).getTime() <= Date.now()) {
    run("UPDATE quiz_attempts SET status = 'expired' WHERE id = ?", attempt.id);
    return null;
  }
  return attempt;
}

export function getAttemptCount(userId: number, quizId: number) {
  return (
    get<{ count: number }>(
      "SELECT COUNT(*) AS count FROM quiz_attempts WHERE user_id = ? AND quiz_id = ?",
      userId,
      quizId,
    )?.count ?? 0
  );
}

export function saveQuizAnswer(
  userId: number,
  attemptId: number,
  questionId: number,
  optionId: number,
) {
  const attempt = get<AttemptRow>(
    `SELECT id, user_id, quiz_id, status, started_at, expires_at,
            submitted_at, score, passed
     FROM quiz_attempts WHERE id = ?`,
    attemptId,
  );
  if (!attempt || attempt.user_id !== userId) throw new Error("Attempt not found");
  if (
    attempt.status !== "active" ||
    new Date(`${attempt.expires_at}Z`).getTime() <= Date.now()
  ) {
    throw new Error("Attempt has expired");
  }
  const option = get<{ is_correct: number }>(
    "SELECT is_correct FROM quiz_options WHERE id = ? AND question_id = ?",
    optionId,
    questionId,
  );
  if (!option) throw new Error("Invalid answer");
  run(
    `INSERT OR REPLACE INTO quiz_answers
     (attempt_id, question_id, selected_option_id, is_correct)
     VALUES (?, ?, ?, ?)`,
    attemptId,
    questionId,
    optionId,
    option.is_correct,
  );
}

export function getSavedAnswers(userId: number, attemptId: number) {
  const attempt = get<{ user_id: number }>(
    "SELECT user_id FROM quiz_attempts WHERE id = ?",
    attemptId,
  );
  if (!attempt || attempt.user_id !== userId) throw new Error("Attempt not found");
  return all<{ question_id: number; selected_option_id: number }>(
    `SELECT question_id, selected_option_id
     FROM quiz_answers WHERE attempt_id = ?`,
    attemptId,
  );
}

export function getQuizResult(userId: number, attemptId: number) {
  const attempt = get<AttemptRow>(
    `SELECT id, user_id, quiz_id, status, started_at, expires_at,
            submitted_at, score, passed
     FROM quiz_attempts WHERE id = ?`,
    attemptId,
  );
  if (!attempt || attempt.user_id !== userId || attempt.status !== "submitted") {
    throw new Error("Result not found");
  }

  const attemptsAllowed =
    get<{ attempts_allowed: number }>(
      "SELECT attempts_allowed FROM quizzes WHERE id = ?",
      attempt.quiz_id,
    )?.attempts_allowed ?? 3;
  const attemptNumber =
    get<{ count: number }>(
      `SELECT COUNT(*) AS count FROM quiz_attempts
       WHERE user_id = ? AND quiz_id = ? AND id <= ?`,
      userId,
      attempt.quiz_id,
      attemptId,
    )?.count ?? 1;
  const revealCorrect =
    attempt.passed === 1 || attemptNumber >= attemptsAllowed;
  const selectedAnswers = all<AnswerRow>(
    `SELECT qa.question_id, qq.prompt,
            qa.selected_option_id, selected.label AS selected_label,
            NULL AS correct_option_id, NULL AS correct_label,
            qa.is_correct
     FROM quiz_answers qa
     JOIN quiz_questions qq ON qq.id = qa.question_id
     JOIN quiz_options selected ON selected.id = qa.selected_option_id
     WHERE qa.attempt_id = ?
     ORDER BY qq.order_index`,
    attemptId,
  );
  const correctOptions = revealCorrect
    ? all<{ question_id: number; id: number; label: string }>(
        `SELECT qo.question_id, qo.id, qo.label
         FROM quiz_options qo
         JOIN quiz_questions qq ON qq.id = qo.question_id
         WHERE qq.quiz_id = ? AND qo.is_correct = 1`,
        attempt.quiz_id,
      )
    : [];
  const correctByQuestion = new Map(
    correctOptions.map((option) => [option.question_id, option]),
  );
  const answers = selectedAnswers.map((answer) => {
    const correct = correctByQuestion.get(answer.question_id);
    return {
      ...answer,
      correct_option_id: correct?.id ?? null,
      correct_label: correct?.label ?? null,
    };
  });
  const completionSeconds =
    attempt.submitted_at && attempt.started_at
      ? Math.max(
          0,
          Math.round(
            (new Date(`${attempt.submitted_at}Z`).getTime() -
              new Date(`${attempt.started_at}Z`).getTime()) /
              1000,
          ),
        )
      : 0;
  const lessonId =
    get<{ lesson_id: number }>(
      "SELECT lesson_id FROM quizzes WHERE id = ?",
      attempt.quiz_id,
    )?.lesson_id;
  const nextLesson =
    attempt.passed === 1 && lessonId
      ? getNextLesson(lessonId)
      : null;
  return {
    attempt,
    answers,
    revealCorrect,
    attemptNumber,
    attemptsAllowed,
    completionSeconds,
    nextLesson,
  };
}

export function getNextLesson(lessonId: number) {
  const current = get<{ course_id: number; order_index: number }>(
    "SELECT course_id, order_index FROM lessons WHERE id = ?",
    lessonId,
  );
  if (!current) return null;
  return get<{ id: number; slug: string; title: string }>(
    `SELECT id, slug, title FROM lessons
     WHERE course_id = ? AND order_index > ?
     ORDER BY order_index LIMIT 1`,
    current.course_id,
    current.order_index,
  );
}

export function createCertificate(userId: number, courseId: number) {
  const existing = get<{ code: string }>(
    "SELECT code FROM certificates WHERE user_id = ? AND course_id = ?",
    userId,
    courseId,
  );
  if (existing) return existing.code;
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const code = randomBytes(6).toString("hex").toUpperCase();
    const result = run(
      `INSERT OR IGNORE INTO certificates(user_id, course_id, code)
       VALUES (?, ?, ?)`,
      userId,
      courseId,
      code,
    );
    if (result.changes === 1) return code;
  }
  throw new Error("Unable to create certificate code");
}

export function getCertificatesForUser(userId: number) {
  return all<CertificateRow>(
    `SELECT cert.id, cert.user_id, cert.course_id, cert.code, cert.issued_at,
            c.title AS course_title, c.level AS course_level,
            u.name AS user_name, u.phone
     FROM certificates cert
     JOIN courses c ON c.id = cert.course_id
     JOIN users u ON u.id = cert.user_id
     WHERE cert.user_id = ?
     ORDER BY cert.issued_at DESC`,
    userId,
  );
}

export function getCertificateByCode(code: string) {
  return get<CertificateRow>(
    `SELECT cert.id, cert.user_id, cert.course_id, cert.code, cert.issued_at,
            c.title AS course_title, c.level AS course_level,
            u.name AS user_name, u.phone
     FROM certificates cert
     JOIN courses c ON c.id = cert.course_id
     JOIN users u ON u.id = cert.user_id
     WHERE cert.code = ?`,
    code.toUpperCase(),
  );
}

export function getCertificateByCodeForUser(userId: number, code: string) {
  const certificate = getCertificateByCode(code);
  return certificate?.user_id === userId ? certificate : null;
}

export function getAdminCourses() {
  return all<AdminCourseRow>(
    `SELECT id, slug, title, description, level, order_index
     FROM courses ORDER BY order_index`,
  );
}

export function getAdminCourse(id: number) {
  return get<AdminCourseRow>(
    `SELECT id, slug, title, description, level, order_index
     FROM courses WHERE id = ?`,
    id,
  );
}

export function createAdminCourse(input: {
  slug: string;
  title: string;
  description: string;
  level: string;
  orderIndex: number;
}) {
  run(
    `INSERT INTO courses(slug, title, description, level, order_index)
     VALUES (?, ?, ?, ?, ?)`,
    input.slug,
    input.title,
    input.description,
    input.level,
    input.orderIndex,
  );
}

export function updateAdminCourse(id: number, input: {
  slug: string;
  title: string;
  description: string;
  level: string;
  orderIndex: number;
}) {
  run(
    `UPDATE courses
     SET slug = ?, title = ?, description = ?, level = ?, order_index = ?
     WHERE id = ?`,
    input.slug,
    input.title,
    input.description,
    input.level,
    input.orderIndex,
    id,
  );
}

export function getAdminLessons() {
  return all<AdminLessonRow>(
    `SELECT l.id, l.course_id, c.title AS course_title, l.slug, l.title,
            l.title_sw, l.content, l.content_sw, l.benefits, l.benefits_sw,
            l.video_url, l.duration_minutes, l.order_index
     FROM lessons l JOIN courses c ON c.id = l.course_id
     ORDER BY c.order_index, l.order_index`,
  );
}

export function getAdminLesson(id: number) {
  return get<AdminLessonRow>(
    `SELECT l.id, l.course_id, c.title AS course_title, l.slug, l.title,
            l.title_sw, l.content, l.content_sw, l.benefits, l.benefits_sw,
            l.video_url, l.duration_minutes, l.order_index
     FROM lessons l JOIN courses c ON c.id = l.course_id
     WHERE l.id = ?`,
    id,
  );
}

export function createAdminLesson(input: {
  courseId: number;
  slug: string;
  title: string;
  titleSw: string;
  content: string;
  contentSw: string;
  benefits: string;
  benefitsSw: string;
  videoUrl: string;
  durationMinutes: number;
  orderIndex: number;
}) {
  run(
    `INSERT INTO lessons(course_id, slug, title, title_sw, content, content_sw,
      benefits, benefits_sw, video_url, duration_minutes, order_index)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    input.courseId,
    input.slug,
    input.title,
    input.titleSw || null,
    input.content,
    input.contentSw || null,
    input.benefits,
    input.benefitsSw,
    input.videoUrl || null,
    input.durationMinutes,
    input.orderIndex,
  );
}

export function updateAdminLesson(id: number, input: {
  courseId: number;
  slug: string;
  title: string;
  titleSw: string;
  content: string;
  contentSw: string;
  benefits: string;
  benefitsSw: string;
  videoUrl: string;
  durationMinutes: number;
  orderIndex: number;
}) {
  run(
    `UPDATE lessons
     SET course_id = ?, slug = ?, title = ?, title_sw = ?, content = ?,
         content_sw = ?, benefits = ?, benefits_sw = ?, video_url = ?,
         duration_minutes = ?, order_index = ?
     WHERE id = ?`,
    input.courseId,
    input.slug,
    input.title,
    input.titleSw || null,
    input.content,
    input.contentSw || null,
    input.benefits,
    input.benefitsSw,
    input.videoUrl || null,
    input.durationMinutes,
    input.orderIndex,
    id,
  );
}

export function getAdminQuizzes() {
  return all<AdminQuizRow>(
    `SELECT q.id, q.lesson_id, l.title AS lesson_title, q.title,
            q.pass_percentage, q.duration_minutes, q.attempts_allowed
     FROM quizzes q JOIN lessons l ON l.id = q.lesson_id
     ORDER BY l.order_index`,
  );
}

export function getAdminQuiz(id: number) {
  const quiz = get<AdminQuizRow>(
    `SELECT q.id, q.lesson_id, l.title AS lesson_title, q.title,
            q.pass_percentage, q.duration_minutes, q.attempts_allowed
     FROM quizzes q JOIN lessons l ON l.id = q.lesson_id
     WHERE q.id = ?`,
    id,
  );
  if (!quiz) return null;
  const questions = all<{
    id: number;
    prompt: string;
    order_index: number;
    points: number;
  }>(
    `SELECT id, prompt, order_index, points
     FROM quiz_questions WHERE quiz_id = ? ORDER BY order_index`,
    id,
  );
  const questionRows: AdminQuestionRow[] = questions.map((question) => ({
    ...question,
    options: all<{
      id: number;
      label: string;
      is_correct: number;
      order_index: number;
    }>(
      `SELECT id, label, is_correct, order_index
       FROM quiz_options WHERE question_id = ? ORDER BY order_index`,
      question.id,
    ),
  }));
  return { ...quiz, questions: questionRows };
}

export function saveAdminQuiz(input: {
  id?: number;
  lessonId: number;
  title: string;
  passPercentage: number;
  durationMinutes: number;
  attemptsAllowed: number;
  questions: {
    prompt: string;
    points: number;
    options: { label: string; isCorrect: boolean }[];
  }[];
}) {
  database.exec("BEGIN");
  try {
    let quizId = input.id;
    if (quizId) {
      run(
        `UPDATE quizzes
         SET lesson_id = ?, title = ?, pass_percentage = ?,
             duration_minutes = ?, attempts_allowed = ?
         WHERE id = ?`,
        input.lessonId,
        input.title,
        input.passPercentage,
        input.durationMinutes,
        input.attemptsAllowed,
        quizId,
      );
      run("DELETE FROM quiz_questions WHERE quiz_id = ?", quizId);
    } else {
      run(
        `INSERT INTO quizzes(lesson_id, title, pass_percentage,
          duration_minutes, attempts_allowed)
         VALUES (?, ?, ?, ?, ?)`,
        input.lessonId,
        input.title,
        input.passPercentage,
        input.durationMinutes,
        input.attemptsAllowed,
      );
      quizId =
        get<{ id: number }>(
          "SELECT id FROM quizzes WHERE lesson_id = ?",
          input.lessonId,
        )?.id;
      if (!quizId) throw new Error("Unable to create quiz");
    }
    for (let questionIndex = 0; questionIndex < input.questions.length; questionIndex += 1) {
      const question = input.questions[questionIndex];
      run(
        `INSERT INTO quiz_questions(quiz_id, prompt, order_index, points)
         VALUES (?, ?, ?, ?)`,
        quizId,
        question.prompt,
        questionIndex + 1,
        question.points,
      );
      const questionId =
        get<{ id: number }>(
          "SELECT id FROM quiz_questions WHERE quiz_id = ? AND prompt = ?",
          quizId,
          question.prompt,
        )?.id;
      if (!questionId) throw new Error("Unable to create question");
      for (let optionIndex = 0; optionIndex < question.options.length; optionIndex += 1) {
        const option = question.options[optionIndex];
        run(
          `INSERT INTO quiz_options(question_id, label, is_correct, order_index)
           VALUES (?, ?, ?, ?)`,
          questionId,
          option.label,
          option.isCorrect ? 1 : 0,
          optionIndex + 1,
        );
      }
    }
    database.exec("COMMIT");
  } catch (error) {
    database.exec("ROLLBACK");
    throw error;
  }
}

export function seedDatabase() {
  database.exec("BEGIN");
  try {
    const courses = [
      ["digital-marketing-foundations", "Digital Marketing Foundations", "Build a practical foundation in audiences, channels, positioning, and campaigns.", "Beginner", 1],
      ["content-and-social-marketing", "Content and Social Marketing", "Plan useful content, publish consistently, and engage communities across social channels.", "Intermediate", 2],
      ["analytics-and-performance", "Analytics and Performance", "Measure campaign performance, interpret data, and improve decisions with experimentation.", "Advanced", 3],
    ] as const;
    for (const course of courses) {
      run(
        "INSERT OR IGNORE INTO courses(slug, title, description, level, order_index) VALUES (?, ?, ?, ?, ?)",
        ...course,
      );
      run(
        "UPDATE courses SET level = ? WHERE slug = ?",
        course[3],
        course[0],
      );
    }
    const foundation = get<{ id: number }>("SELECT id FROM courses WHERE slug = ?", courses[0][0])!;
    const content = get<{ id: number }>("SELECT id FROM courses WHERE slug = ?", courses[1][0])!;
    const analytics = get<{ id: number }>("SELECT id FROM courses WHERE slug = ?", courses[2][0])!;
    run("INSERT OR IGNORE INTO course_prerequisites(course_id, prerequisite_course_id) VALUES (?, ?)", content.id, foundation.id);
    run("INSERT OR IGNORE INTO course_prerequisites(course_id, prerequisite_course_id) VALUES (?, ?)", analytics.id, content.id);

    const lessons = [
      [foundation.id, "audience-and-positioning", "Audience and Positioning", "Define a target audience, customer problem, and clear value proposition.", 15, 1],
      [foundation.id, "channel-strategy", "Channel Strategy", "Match audience needs to owned, earned, and paid digital channels.", 15, 2],
      [content.id, "content-planning", "Content Planning", "Turn audience insights into an editorial plan and measurable content goals.", 15, 1],
      [content.id, "social-community", "Social Community", "Build a repeatable social publishing and community response workflow.", 15, 2],
      [analytics.id, "metrics-and-kpis", "Metrics and KPIs", "Choose metrics that connect marketing activity to business outcomes.", 15, 1],
      [analytics.id, "testing-and-optimization", "Testing and Optimization", "Use hypotheses, experiments, and results to improve campaigns.", 15, 2],
    ] as const;
    for (const lesson of lessons) {
      run(
        "INSERT OR IGNORE INTO lessons(course_id, slug, title, content, duration_minutes, order_index) VALUES (?, ?, ?, ?, ?, ?)",
        ...lesson,
      );
    }

    const lessonIds = lessons.map((lesson) =>
      get<{ id: number }>(
        "SELECT id FROM lessons WHERE course_id = ? AND slug = ?",
        lesson[0],
        lesson[1],
      )!.id,
    );
    run("INSERT OR IGNORE INTO lesson_prerequisites(lesson_id, prerequisite_lesson_id) VALUES (?, ?)", lessonIds[1], lessonIds[0]);
    run("INSERT OR IGNORE INTO lesson_prerequisites(lesson_id, prerequisite_lesson_id) VALUES (?, ?)", lessonIds[3], lessonIds[2]);
    run("INSERT OR IGNORE INTO lesson_prerequisites(lesson_id, prerequisite_lesson_id) VALUES (?, ?)", lessonIds[5], lessonIds[4]);

    const translations = [
      ["audience-and-positioning", "Hadha na Nafasi", "Elewa hadha lengwa, tatizo la mteja, na thamani ya kipekee.", JSON.stringify(["Tambua hadha lengwa", "Eleza tatizo la mteja", "Andika dhamira ya thamani"])],
      ["channel-strategy", "Mkakati wa Njia", "Chagua njia zinazolingana na tabia ya hadha na lengo la kampeni.", JSON.stringify(["Linganisha njia za miliki, za kulipwa, na za faida", "Chagua njia kwa evidence", "Panga kipimo cha kila njia"])],
      ["content-planning", "Mipango ya Maudhui", "Geuza maarifa ya hadha kuwa mpango wa maudhui unaoweza kupimika.", JSON.stringify(["Andika lengo la maudhui", "Panga mada kwa hadha", "Weka ratiba na kipimo"])],
      ["social-community", "Jamii ya Mitandao", "Jenga mtindo wa kuchapisha na kujibu jamii kwa uthabiti.", JSON.stringify(["Tengeneza ratiba ya majibu", "Sikiliza mazungumzo", "Panga escalations"])],
      ["metrics-and-kpis", "Vipimo na KPIs", "Chagua vipimo vinavyounganisha shughuli za uuzaji na matokeo ya biashara.", JSON.stringify(["Unganisha KPI na lengo", "Chagua metric ya matokeo", "Kagua data kwa muktadha"])],
      ["testing-and-optimization", "Jaribio na Uboreshaji", "Tumia dhana, majaribio, na matokeo kuboresha kampeni.", JSON.stringify(["Tengeneza hypothesis", "Badilisha kigezo kimoja", "Tumia matokeo kwa uamuzi"])],
    ] as const;
    for (const [slug, titleSw, contentSw, benefitsSw] of translations) {
      const lesson = get<{ id: number }>(
        "SELECT id FROM lessons WHERE slug = ?",
        slug,
      );
      if (!lesson) continue;
      const benefits = [
        "Apply the idea to a real campaign",
        "Explain the concept clearly",
        "Use a simple next step",
      ];
      run(
        `UPDATE lessons
         SET title_sw = ?, content_sw = ?, benefits = ?, benefits_sw = ?, video_url = NULL
         WHERE id = ?`,
        titleSw,
        contentSw,
        JSON.stringify(benefits),
        benefitsSw,
        lesson.id,
      );
    }

    const quizSets = [
      [lessonIds[0], "Audience and Positioning Check", ["What is a target audience?", "A specific group most likely to need the offer", "Everyone online", "Only existing customers"], ["What makes positioning clear?", "It explains the distinct value for a chosen audience", "It lists every feature", "It uses the most popular slogan"]],
      [lessonIds[1], "Channel Strategy Check", ["Which channel is owned?", "A brand website", "A newspaper article", "A competitor's social page"], ["What should guide channel selection?", "Audience behavior and campaign goals", "The most expensive option", "The channel with the most logos"]],
      [lessonIds[2], "Content Planning Check", ["What begins a useful content plan?", "Audience insight and a clear objective", "A long list of topics", "A posting calendar only"], ["What should a content KPI measure?", "Progress toward a stated objective", "The number of fonts used", "Every possible activity"]],
      [lessonIds[3], "Social Community Check", ["What is a community response workflow?", "A repeatable process for listening, replying, and escalating", "A list of hashtags", "A monthly report only"], ["Why monitor social conversations?", "To understand needs and respond in context", "To hide negative feedback", "To replace customer research"]],
      [lessonIds[4], "Metrics and KPIs Check", ["What is a KPI?", "A measurable indicator linked to an objective", "A social media feature", "A campaign budget"], ["Which metric is closest to conversion?", "Completed desired action", "Number of followers", "Number of posts"]],
      [lessonIds[5], "Testing and Optimization Check", ["What should an experiment test?", "A clear hypothesis with one primary change", "Every possible variable", "A slogan without a goal"], ["What comes after an experiment?", "Interpret results and apply learning", "Delete the campaign", "Publish the same result everywhere"]],
    ] as const;

    for (const [lessonId, title, ...questions] of quizSets) {
      run(
        "INSERT OR IGNORE INTO quizzes(lesson_id, title, pass_percentage, duration_minutes) VALUES (?, ?, 80, 30)",
        lessonId,
        title,
      );
      const quizId = get<{ id: number }>(
        "SELECT id FROM quizzes WHERE lesson_id = ?",
        lessonId,
      )!.id;
      for (let questionIndex = 0; questionIndex < questions.length; questionIndex += 1) {
        const [prompt, correct, wrongOne, wrongTwo] = questions[questionIndex];
        run(
          "INSERT OR IGNORE INTO quiz_questions(quiz_id, prompt, order_index, points) VALUES (?, ?, ?, 1)",
          quizId,
          prompt,
          questionIndex + 1,
        );
        const questionId = get<{ id: number }>(
          "SELECT id FROM quiz_questions WHERE quiz_id = ? AND prompt = ?",
          quizId,
          prompt,
        )!.id;
        const options = [correct, wrongOne, wrongTwo];
        for (let optionIndex = 0; optionIndex < options.length; optionIndex += 1) {
          run(
            "INSERT OR IGNORE INTO quiz_options(question_id, label, is_correct, order_index) VALUES (?, ?, ?, ?)",
            questionId,
            options[optionIndex],
            optionIndex === 0 ? 1 : 0,
            optionIndex + 1,
          );
        }
      }
    }
    database.exec("COMMIT");
  } catch (error) {
    database.exec("ROLLBACK");
    throw error;
  }
}
