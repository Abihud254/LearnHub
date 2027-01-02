"use client";

import { useRouter } from "next/navigation";

export default function BackButton() {
  const router = useRouter();

  function goBack() {
    if (window.history.length > 1) router.back();
    else router.push("/dashboard");
  }

  return (
    <button
      type="button"
      onClick={goBack}
      className="inline-flex rounded-lg border border-black px-4 py-2 font-semibold text-black"
    >
      ← Back
    </button>
  );
}
