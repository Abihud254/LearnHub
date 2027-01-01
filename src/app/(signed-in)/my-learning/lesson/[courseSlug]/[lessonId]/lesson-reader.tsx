"use client";

import Link from "next/link";
import { useState } from "react";

type LessonReaderProps = {
  courseSlug: string;
  lessonId: string;
  title: string;
  titleSw: string | null;
  intro: string;
  introSw: string | null;
  benefits: string;
  benefitsSw: string;
  duration: number;
  level: string;
  videoUrl: string | null;
};

function parseBenefits(value: string) {
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed)
      ? parsed.filter((item) => typeof item === "string")
      : [];
  } catch {
    return [];
  }
}

export default function LessonReader({
  courseSlug,
  lessonId,
  title,
  titleSw,
  intro,
  introSw,
  benefits,
  benefitsSw,
  duration,
  level,
  videoUrl,
}: LessonReaderProps) {
  const [language, setLanguage] = useState<"en" | "sw">("en");
  const [speaking, setSpeaking] = useState(false);
  const isSwahili = language === "sw";
  const displayTitle = isSwahili && titleSw ? titleSw : title;
  const displayIntro = isSwahili && introSw ? introSw : intro;
  const displayBenefits = parseBenefits(
    isSwahili && benefitsSw ? benefitsSw : benefits,
  );

  function readAloud() {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(
      `${displayTitle}. ${displayIntro}. ${displayBenefits.join(". ")}`,
    );
    utterance.lang = isSwahili ? "sw-KE" : "en-KE";
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  }

  return (
    <div className="px-4 py-8 text-[#17221b] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-[#eef5f1] px-3 py-1 text-xs font-semibold text-[#196c4b]">
            {duration} min
          </span>
          <span className="rounded-full bg-[#e6efff] px-3 py-1 text-xs font-semibold text-[#315fbd]">
            {level}
          </span>
          <button
            type="button"
            onClick={readAloud}
            disabled={speaking}
            className="ml-auto rounded-lg border border-[#196c4b] px-3 py-2 text-sm font-semibold text-[#196c4b] disabled:opacity-60"
          >
            {speaking ? "Reading..." : "Read aloud"}
          </button>
        </div>

        <section className="rounded-2xl border border-[#b9dfc9] bg-[#f7fff9] p-5 sm:p-7">
          <div className="mb-5 flex rounded-lg bg-white p-1">
            <button
              type="button"
              onClick={() => setLanguage("en")}
              className={`flex-1 rounded-md px-3 py-2 text-sm font-semibold ${
                language === "en"
                  ? "bg-[#196c4b] text-white"
                  : "text-[#65736b]"
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => setLanguage("sw")}
              className={`flex-1 rounded-md px-3 py-2 text-sm font-semibold ${
                language === "sw"
                  ? "bg-[#196c4b] text-white"
                  : "text-[#65736b]"
              }`}
            >
              Kiswahili
            </button>
          </div>
          <h1 className="text-3xl font-bold tracking-tight">{displayTitle}</h1>
          <p className="mt-4 leading-8 text-[#65736b]">{displayIntro}</p>
          <div className="mt-6 rounded-xl border border-[#8ed8bc] bg-[#e8fff4] p-5">
            <h2 className="font-bold text-[#147245]">
              What is in it for me?
            </h2>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-[#315c48]">
              {displayBenefits.map((benefit) => (
                <li key={benefit}>{benefit}</li>
              ))}
            </ul>
          </div>
        </section>

        <section className="mt-6 overflow-hidden rounded-2xl border border-[#dce6df] bg-black">
          <video controls preload="metadata" className="aspect-video w-full">
            {videoUrl ? <source src={videoUrl} /> : null}
            Your browser does not support the video element.
          </video>
        </section>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-between">
          <Link
            href={`/my-learning/lessons/${courseSlug}`}
            className="rounded-lg border border-[#196c4b] px-5 py-3 text-center font-semibold text-[#196c4b]"
          >
            Back to lessons
          </Link>
          <Link
            href={`/my-learning/exam/${courseSlug}/${lessonId}`}
            className="rounded-lg bg-[#196c4b] px-5 py-3 text-center font-semibold text-white"
          >
            Take quiz
          </Link>
        </div>
      </div>
    </div>
  );
}
