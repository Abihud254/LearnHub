"use client";

import { useFormStatus } from "react-dom";
import { useState } from "react";

function SubmitButton({ editing }: { editing: boolean }) {
  const { pending } = useFormStatus();
  return <button disabled={pending} className="rounded-xl bg-[#196c4b] px-5 py-3 font-semibold text-white transition hover:-translate-y-0.5 hover:bg-[#14593f] active:translate-y-0 disabled:opacity-60">{pending ? "Saving..." : editing ? "Save lesson" : "Create lesson"}</button>;
}

export default function LessonForm({ action, courses, lesson, defaultCourseId }: { action: (formData: FormData) => void | Promise<void>; courses: { id: number; title: string }[]; lesson?: { id: number; course_id: number; slug: string; title: string; title_sw: string | null; content: string; content_sw: string | null; benefits: string; benefits_sw: string; video_url: string | null; duration_minutes: number; order_index: number }; defaultCourseId?: number }) {
  const [preview, setPreview] = useState({ title: lesson?.title ?? "", content: lesson?.content ?? "", duration: lesson?.duration_minutes ?? 15 });
  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <form action={action} className="grid gap-4 rounded-2xl border border-[#dce6df] bg-white p-5">
        <label className="grid gap-1 text-sm font-semibold">Course<select name="courseId" defaultValue={lesson?.course_id ?? defaultCourseId} required className="rounded-xl border border-[#cbd6cf] px-3 py-3 font-normal">{courses.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}</select></label>
        <label className="grid gap-1 text-sm font-semibold">Lesson slug<input name="slug" defaultValue={lesson?.slug} required placeholder="e.g. audience-and-positioning" className="rounded-xl border border-[#cbd6cf] px-3 py-3 font-normal" /></label>
        <label className="grid gap-1 text-sm font-semibold">English title<input name="title" defaultValue={lesson?.title} required placeholder="e.g. Audience and Positioning" onChange={(event) => setPreview((current) => ({ ...current, title: event.target.value }))} className="rounded-xl border border-[#cbd6cf] px-3 py-3 font-normal" /></label>
        <label className="grid gap-1 text-sm font-semibold">Swahili title<input name="titleSw" defaultValue={lesson?.title_sw ?? ""} placeholder="e.g. Hadhira na Mkao" className="rounded-xl border border-[#cbd6cf] px-3 py-3 font-normal" /></label>
        <label className="grid gap-1 text-sm font-semibold">English introduction<textarea name="content" defaultValue={lesson?.content} required rows={5} placeholder="e.g. Learn how to define..." onChange={(event) => setPreview((current) => ({ ...current, content: event.target.value }))} className="rounded-xl border border-[#cbd6cf] px-3 py-3 font-normal" /></label>
        <label className="grid gap-1 text-sm font-semibold">Swahili introduction<textarea name="contentSw" defaultValue={lesson?.content_sw ?? ""} rows={4} placeholder="e.g. Jifunze jinsi ya..." className="rounded-xl border border-[#cbd6cf] px-3 py-3 font-normal" /></label>
        <label className="grid gap-1 text-sm font-semibold">English benefits<textarea name="benefits" defaultValue={lesson?.benefits ?? '["Apply the idea to a real campaign"]'} required rows={3} placeholder='["Apply the idea to a real campaign"]' className="rounded-xl border border-[#cbd6cf] px-3 py-3 font-normal" /></label>
        <label className="grid gap-1 text-sm font-semibold">Swahili benefits<textarea name="benefitsSw" defaultValue={lesson?.benefits_sw ?? '["Tumia wazo kwenye kampeni halisi"]'} required rows={3} placeholder='["Tumia wazo kwenye kampeni halisi"]' className="rounded-xl border border-[#cbd6cf] px-3 py-3 font-normal" /></label>
        <label className="grid gap-1 text-sm font-semibold">Video URL<input name="videoUrl" defaultValue={lesson?.video_url ?? ""} placeholder="https://www.youtube.com/watch?v=..." className="rounded-xl border border-[#cbd6cf] px-3 py-3 font-normal" /></label>
        <label className="grid gap-1 text-sm font-semibold">Duration in minutes<input name="durationMinutes" type="number" defaultValue={lesson?.duration_minutes ?? 15} required onChange={(event) => setPreview((current) => ({ ...current, duration: Number(event.target.value) }))} className="rounded-xl border border-[#cbd6cf] px-3 py-3 font-normal" /></label>
        <label className="grid gap-1 text-sm font-semibold">Lesson order<input name="orderIndex" type="number" defaultValue={lesson?.order_index ?? 1} required className="rounded-xl border border-[#cbd6cf] px-3 py-3 font-normal" /></label>
        <SubmitButton editing={Boolean(lesson)} />
      </form>
      <section className="rounded-2xl border border-[#dce6df] bg-[#f4f7f4] p-5"><p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#65736b]">Student preview</p><article className="mt-3 rounded-2xl border border-[#dce6df] bg-white p-5 shadow-sm"><p className="text-sm font-semibold text-[#196c4b]">{preview.duration || 15} min lesson</p><h2 className="mt-2 text-2xl font-bold">{preview.title || "Lesson title"}</h2><p className="mt-3 leading-7 text-[#65736b]">{preview.content || "Lesson introduction appears here."}</p><div className="mt-5 rounded-xl border border-[#196c4b] px-4 py-3 text-center font-semibold text-[#196c4b]">Take quiz</div></article></section>
    </div>
  );
}
