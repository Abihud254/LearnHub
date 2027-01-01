import { beforeAll, describe, expect, it } from "vitest";

let db: typeof import("./db");
let unlock: typeof import("./unlock");
const integrationEnabled = Boolean(
  process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY,
);

beforeAll(async () => {
  if (!integrationEnabled) return;
  db = await import("./db");
  unlock = await import("./unlock");
  await db.seedDatabase();
});

describe.skipIf(!integrationEnabled)("unlock rules", () => {
  it("locks courses and lessons until prerequisites are completed", async () => {
    const user = await db.createUser("+254711111111");
    const foundation = await db.getCourseBasicBySlug("digital-marketing-foundations");
    const content = await db.getCourseBasicBySlug("content-and-social-marketing");
    const audience = await db.getLessonForReader("digital-marketing-foundations", "audience-and-positioning");
    const channel = await db.getLessonForReader("digital-marketing-foundations", "channel-strategy");
    expect(user).toBeTruthy();
    expect(foundation).toBeTruthy();
    expect(content).toBeTruthy();
    expect(audience).toBeTruthy();
    expect(channel).toBeTruthy();
    expect((await unlock.getCourseUnlock(user!.id, foundation!.id)).unlocked).toBe(true);
    expect((await unlock.getCourseUnlock(user!.id, content!.id)).unlocked).toBe(false);
    expect((await unlock.getLessonUnlock(user!.id, audience!.id)).unlocked).toBe(true);
    expect((await unlock.getLessonUnlock(user!.id, channel!.id)).unlocked).toBe(false);
  });
});

describe.skipIf(!integrationEnabled)("grading and attempt rules", () => {
  it("grades saved answers, passes 100%, and completes the lesson", async () => {
    const user = await db.createUser("+254722222222");
    const lesson = await db.getLessonForReader("digital-marketing-foundations", "audience-and-positioning");
    const quiz = await db.getQuizForLesson(lesson!.id);
    const attempt = await db.startQuizAttempt(user!.id, lesson!.id, quiz.id);
    for (const question of quiz.questions) {
      const correct = question.options.find((option) => option.id === question.options[0].id)!;
      await db.saveQuizAnswer(user!.id, attempt!.id, question.id, correct.id);
    }
    const result = await db.submitQuizAttempt(user!.id, attempt!.id);
    expect(result.score).toBe(100);
    expect(result.passed).toBe(true);
    expect(await db.getLessonProgressStatus(user!.id, lesson!.id)).toBe("completed");
  });

  it("fails wrong answers and hides correct answers until pass or exhaustion", async () => {
    const user = await db.createUser("+254733333333");
    const lesson = await db.getLessonForReader("digital-marketing-foundations", "audience-and-positioning");
    const quiz = await db.getQuizForLesson(lesson!.id);
    const attempt = await db.startQuizAttempt(user!.id, lesson!.id, quiz.id);
    for (const question of quiz.questions) {
      const wrong = question.options.find((option) => option.id !== question.options[0].id)!;
      await db.saveQuizAnswer(user!.id, attempt!.id, question.id, wrong.id);
    }
    const result = await db.submitQuizAttempt(user!.id, attempt!.id);
    expect(result.score).toBe(0);
    expect(result.passed).toBe(false);
    const review = await db.getQuizResult(user!.id, attempt!.id);
    expect(review.revealCorrect).toBe(false);
    expect(review.answers.every((answer) => answer.correct_label === null)).toBe(true);
  });
});
