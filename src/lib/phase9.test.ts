import { DatabaseSync } from "node:sqlite";
import path from "node:path";
import { unlinkSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";

const testDbPath = path.resolve("data/test.sqlite");
let db: typeof import("./db");
let unlock: typeof import("./unlock");

function sql(sqlText: string, ...params: (string | number | null)[]) {
  const database = new DatabaseSync(testDbPath);
  const statement = database.prepare(sqlText);
  const result =
    sqlText.trim().toUpperCase().startsWith("SELECT")
      ? statement.all(...params)
      : statement.run(...params);
  database.close();
  return result;
}

beforeAll(async () => {
  try {
    unlinkSync(testDbPath);
  } catch {
    // Test database may not exist yet.
  }
  process.env.DATABASE_PATH = testDbPath;
  db = await import("./db");
  unlock = await import("./unlock");
  db.seedDatabase();
});

describe("unlock rules", () => {
  it("locks courses and lessons until their prerequisite is completed", () => {
    const user = db.createUser("+254711111111")!;
    const foundation = db.getCourseBasicBySlug("digital-marketing-foundations")!;
    const content = db.getCourseBasicBySlug("content-and-social-marketing")!;
    const audience = db.getLessonForReader(
      "digital-marketing-foundations",
      "audience-and-positioning",
    )!;
    const channel = db.getLessonForReader(
      "digital-marketing-foundations",
      "channel-strategy",
    )!;

    expect(unlock.getCourseUnlock(user.id, foundation.id).unlocked).toBe(true);
    expect(unlock.getCourseUnlock(user.id, content.id).unlocked).toBe(false);
    expect(unlock.getCourseUnlock(user.id, content.id).reason).toContain(
      "Digital Marketing Foundations",
    );
    expect(unlock.getLessonUnlock(user.id, audience.id).unlocked).toBe(true);
    expect(unlock.getLessonUnlock(user.id, channel.id).unlocked).toBe(false);
    expect(unlock.getLessonUnlock(user.id, channel.id).reason).toContain(
      "Audience and Positioning",
    );

    sql(
      "INSERT INTO course_progress(user_id, course_id, status) VALUES (?, ?, 'completed')",
      user.id,
      foundation.id,
    );
    sql(
      "INSERT INTO lesson_progress(user_id, lesson_id, status) VALUES (?, ?, 'completed')",
      user.id,
      audience.id,
    );
    expect(unlock.getCourseUnlock(user.id, content.id).unlocked).toBe(true);
    expect(unlock.getLessonUnlock(user.id, channel.id).unlocked).toBe(true);
  });
});

describe("grading and attempt rules", () => {
  it("grades saved answers, passes 100%, and completes the lesson", () => {
    const user = db.createUser("+254722222222")!;
    const lesson = db.getLessonForReader(
      "digital-marketing-foundations",
      "audience-and-positioning",
    )!;
    const quiz = db.getQuizForLesson(lesson.id);
    const attempt = db.startQuizAttempt(user.id, lesson.id, quiz.id)!;
    db.saveQuizAnswer(user.id, attempt.id, 1, 1);
    db.saveQuizAnswer(user.id, attempt.id, 2, 4);
    const result = db.submitQuizAttempt(user.id, attempt.id);
    expect(result.score).toBe(100);
    expect(result.passed).toBe(true);
    expect(db.getLessonProgressStatus(user.id, lesson.id)).toBe("completed");
  });

  it("fails wrong answers and hides correct answers until pass or exhaustion", () => {
    const user = db.createUser("+254733333333")!;
    const lesson = db.getLessonForReader(
      "digital-marketing-foundations",
      "audience-and-positioning",
    )!;
    const quiz = db.getQuizForLesson(lesson.id);
    const attempt = db.startQuizAttempt(user.id, lesson.id, quiz.id)!;
    db.saveQuizAnswer(user.id, attempt.id, 1, 2);
    db.saveQuizAnswer(user.id, attempt.id, 2, 5);
    const result = db.submitQuizAttempt(user.id, attempt.id);
    expect(result.score).toBe(0);
    expect(result.passed).toBe(false);
    const review = db.getQuizResult(user.id, attempt.id);
    expect(review.revealCorrect).toBe(false);
    expect(review.answers.every((answer) => answer.correct_label === null)).toBe(true);
  });

  it("enforces attempts_allowed", () => {
    const user = db.createUser("+254744444444")!;
    const lesson = db.getLessonForReader(
      "digital-marketing-foundations",
      "audience-and-positioning",
    )!;
    const quiz = db.getQuizForLesson(lesson.id);
    for (let index = 0; index < quiz.attempts_allowed; index += 1) {
      const attempt = db.startQuizAttempt(user.id, lesson.id, quiz.id)!;
      sql("UPDATE quiz_attempts SET status = 'expired' WHERE id = ?", attempt.id);
    }
    expect(() => db.startQuizAttempt(user.id, lesson.id, quiz.id)).toThrow(
      "Attempt limit reached",
    );
  });

  it("rejects saves and submissions after the server deadline", () => {
    const user = db.createUser("+254755555555")!;
    const lesson = db.getLessonForReader(
      "digital-marketing-foundations",
      "audience-and-positioning",
    )!;
    const quiz = db.getQuizForLesson(lesson.id);
    const attempt = db.startQuizAttempt(user.id, lesson.id, quiz.id)!;
    sql(
      "UPDATE quiz_attempts SET expires_at = '2000-01-01 00:00:00' WHERE id = ?",
      attempt.id,
    );
    expect(() =>
      db.saveQuizAnswer(user.id, attempt.id, 1, 1),
    ).toThrow("Attempt has expired");
    expect(() => db.submitQuizAttempt(user.id, attempt.id)).toThrow(
      "Attempt has expired",
    );
  });
});
