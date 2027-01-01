# LearnHub
A self-paced learning site with locked progression and timed quizzes.

Stack: Next.js App Router, TypeScript, Tailwind, Node built-in node:sqlite, SQLite (dev).

Rules:
- Mobile-first and responsive.
- All locking, timing and grading is enforced on the server.
- Never send correct answers to the browser during a quiz.
- Validate all input with zod.
- Follow the setup docs for the installed package versions.
- Use original branding only. References in docs/screens are for layout.
- Do not use Prisma.
- Keep the SQLite schema DDL in src/lib/schema.sql.
- Put every database query in src/lib/db.ts.
- Keep seed data and seed orchestration in scripts/seed.ts; seed queries must remain in src/lib/db.ts.
- Use Node built-in node:sqlite for the database.
- Enforce course/lesson locking, quiz timing, attempts and grading on the server.
- Use Zod for API input validation.
- Use JOSE for signed session JWTs.
- Store OTP codes hashed, with 5-minute expiry and 5 failed-attempt limit.
- Use an HTTP-only, signed session cookie and protect all /my-learning routes with proxy.ts.
- Use a shared signed-in layout for Dashboard, My Learning, Opportunities, Certificates, Digital Tools, Webinars, Settings, Support, and FAQ.
- Collapse the signed-in sidebar to a mobile overlay and keep the top bar, footer, and floating chat visible.
