"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function StartQuizButton({
  courseSlug,
  lessonId,
  exhausted,
  resume,
}: {
  courseSlug: string;
  lessonId: string;
  exhausted: boolean;
  resume: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function start() {
    setBusy(true);
    setError("");
    const response = await fetch("/api/quiz/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ courseSlug, lessonId }),
    });
    setBusy(false);
    if (!response.ok) {
      const body = await response.json();
      setError(body.error ?? "Unable to start quiz.");
      return;
    }
    router.push(`/my-learning/exam/${courseSlug}/${lessonId}/take`);
    router.refresh();
  }

  return (
    <div className="flex-1">
      <button
        type="button"
        onClick={start}
        disabled={busy || exhausted}
        className="w-full rounded-lg bg-[#196c4b] px-5 py-3 font-semibold text-white disabled:opacity-60"
      >
        {busy ? "Starting..." : exhausted ? "Attempts used" : resume ? "Resume quiz" : "Start quiz"}
      </button>
      {error ? <p className="mt-2 text-sm text-[#9f2d24]">{error}</p> : null}
    </div>
  );
}
