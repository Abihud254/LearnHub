"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type Option = { id: number; label: string; order_index: number };
type Question = {
  id: number;
  prompt: string;
  order_index: number;
  points: number;
  options: Option[];
};

export default function ExamClient({
  attemptId,
  deadline,
  questions,
  initialAnswers,
  resultsUrl,
  introUrl,
}: {
  attemptId: number;
  deadline: string;
  questions: Question[];
  initialAnswers: Record<string, number>;
  resultsUrl: string;
  introUrl: string;
}) {
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>(initialAnswers);
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const question = questions[index];

  useEffect(() => {
    const deadlineMs = new Date(deadline).getTime();
    const update = () => {
      const remaining = Math.max(0, Math.floor((deadlineMs - Date.now()) / 1000));
      setSeconds(remaining);
      if (!Number.isFinite(deadlineMs) || remaining === 0) {
        router.push(introUrl);
      }
    };
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [deadline, introUrl, router]);

  async function choose(optionId: number) {
    setAnswers((current) => ({ ...current, [question.id]: optionId }));
    setError("");
    const response = await fetch("/api/quiz/save-answer", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        attemptId,
        questionId: question.id,
        optionId,
      }),
    });
    if (!response.ok) {
      const body = await response.json();
      setError(body.error ?? "Unable to save answer.");
    }
  }

  async function submit() {
    setSubmitting(true);
    setError("");
    const response = await fetch("/api/quiz/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ attemptId }),
    });
    setSubmitting(false);
    if (!response.ok) {
      const body = await response.json();
      setError(body.error ?? "Unable to submit.");
      return;
    }
    router.push(resultsUrl);
    router.refresh();
  }

  const minutes = Math.floor(seconds / 60);
  const secs = seconds % 60;

  return (
    <div className="px-4 py-8 text-[#17221b] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">
        <div className="mb-5 text-center text-3xl font-bold tabular-nums">
          {minutes}:{secs.toString().padStart(2, "0")}
        </div>
        <p className="text-center text-sm font-semibold text-[#111111]">
          Question {index + 1} out of {questions.length}
        </p>
        <h1 className="mt-3 text-center text-xl font-bold">{question.prompt}</h1>
        <div className="mt-6 grid gap-3">
          {question.options.map((option) => (
            <label
              key={option.id}
              className={`flex cursor-pointer items-center gap-3 rounded-lg border px-4 py-3 ${
                answers[String(question.id)] === option.id
                  ? "border-[#111111] bg-[#eeeeee]"
                  : "border-[#dce6df] bg-white"
              }`}
            >
              <input
                type="radio"
                name={`question-${question.id}`}
                checked={answers[String(question.id)] === option.id}
                onChange={() => choose(option.id)}
              />
              {option.label}
            </label>
          ))}
        </div>
        {error ? (
          <p role="alert" className="mt-4 rounded-lg bg-[#fff1f0] px-3 py-3 text-sm text-[#9f2d24]">
            {error}
          </p>
        ) : null}
        <div className="mt-6 flex items-center justify-between">
          <button
            type="button"
            disabled={index === 0}
            onClick={() => setIndex((current) => current - 1)}
            className="rounded-lg border border-[#111111] px-4 py-3 font-semibold text-[#111111] disabled:opacity-40"
          >
            Previous
          </button>
          {index < questions.length - 1 ? (
            <button
              type="button"
              onClick={() => setIndex((current) => current + 1)}
              className="rounded-lg bg-[#111111] px-5 py-3 font-semibold text-white"
            >
              Next
            </button>
          ) : (
            <button
              type="button"
              onClick={submit}
              disabled={submitting}
              className="rounded-lg bg-[#111111] px-5 py-3 font-semibold text-white disabled:opacity-60"
            >
              {submitting ? "Submitting..." : "Submit"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
