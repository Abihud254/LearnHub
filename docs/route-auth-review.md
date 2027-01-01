# Route authorization review

## Public

- `/` public landing.
- `/login` public.
- `/data-policy` public placeholder.
- `/terms` public placeholder.
- `/verify/[code]` public certificate verification.
- `/api/auth/send-otp` public OTP request.
- `/api/auth/verify-otp` public OTP verification.
- `/api/auth/logout` public logout endpoint.

## Signed-in

The `(signed-in)` layout verifies the signed session and user. These routes
inherit that protection:

- `/dashboard`
- `/my-learning`
- `/my-learning/lessons/[courseSlug]`
- `/my-learning/lesson/[courseSlug]/[lessonId]`
- `/my-learning/exam/[courseSlug]/[lessonId]`
- `/my-learning/exam/[courseSlug]/[lessonId]/take`
- `/my-learning/exam/[courseSlug]/[lessonId]/results/[attemptId]`
- `/opportunities`
- `/certificates`
- `/certificates/[code]/print`
- `/digital-tools`
- `/webinars`
- `/settings`
- `/support`
- `/faq`

The Next 16 proxy matcher also protects the signed-in route prefixes.

## API authorization

- `/api/quiz/start` requires a signed user and server unlock checks.
- `/api/quiz/save-answer` requires a signed user and validates attempt ownership,
  question/option relationship and deadline.
- `/api/quiz/submit` requires a signed user and validates attempt ownership,
  deadline and all saved answers.

## Admin-only

The `/admin` layout requires `user.role === "admin"`. Server actions also call
`requireAdmin()` before course, lesson or quiz writes.

- `/admin`
- `/admin/courses`
- `/admin/lessons`
- `/admin/quizzes`

No missing authorization was found in the reviewed route surfaces.
