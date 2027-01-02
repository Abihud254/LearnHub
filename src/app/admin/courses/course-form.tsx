"use client";

import { useFormStatus } from "react-dom";
import { useState } from "react";

function SubmitButton({ editing }: { editing: boolean }) {
  const { pending } = useFormStatus();
  return <button disabled={pending} className="rounded-xl bg-[#111111] px-5 py-3 font-semibold text-white transition hover:-translate-y-0.5 hover:bg-[#000000] active:translate-y-0 disabled:opacity-60">{pending ? "Saving..." : editing ? "Save course" : "Create course"}</button>;
}

export default function CourseForm({ action, course }: { action: (formData: FormData) => void | Promise<void>; course?: { id: number; slug: string; title: string; description: string; level: string; order_index: number } }) {
  const [preview, setPreview] = useState({ slug: course?.slug ?? "", title: course?.title ?? "", description: course?.description ?? "", level: course?.level ?? "Beginner", orderIndex: course?.order_index ?? 1 });
  const update = (name: keyof typeof preview, value: string | number) => setPreview((current) => ({ ...current, [name]: value }));
  return (
    <div className="grid min-w-0 gap-5 xl:grid-cols-2">
      <form action={action} className="grid min-w-0 gap-4 rounded-2xl border border-[#dce6df] bg-white p-5">
        <label className="grid min-w-0 gap-1 text-sm font-semibold">Course slug<input name="slug" defaultValue={course?.slug} required placeholder="e.g. digital-marketing-foundations" onChange={(event) => update("slug", event.target.value)} className="min-w-0 w-full rounded-xl border border-[#cbd6cf] px-3 py-3 font-normal" /></label>
        <label className="grid min-w-0 gap-1 text-sm font-semibold">Course title<input name="title" defaultValue={course?.title} required placeholder="e.g. Digital Marketing Foundations" onChange={(event) => update("title", event.target.value)} className="min-w-0 w-full rounded-xl border border-[#cbd6cf] px-3 py-3 font-normal" /></label>
        <label className="grid min-w-0 gap-1 text-sm font-semibold">Description<textarea name="description" defaultValue={course?.description} required rows={4} placeholder="e.g. Build a practical foundation..." onChange={(event) => update("description", event.target.value)} className="min-w-0 w-full rounded-xl border border-[#cbd6cf] px-3 py-3 font-normal" /></label>
        <label className="grid min-w-0 gap-1 text-sm font-semibold">Level<input name="level" defaultValue={course?.level ?? "Beginner"} required placeholder="e.g. Beginner" onChange={(event) => update("level", event.target.value)} className="min-w-0 w-full rounded-xl border border-[#cbd6cf] px-3 py-3 font-normal" /></label>
        <label className="grid min-w-0 gap-1 text-sm font-semibold">Course order<input name="orderIndex" type="number" defaultValue={course?.order_index ?? 1} required onChange={(event) => update("orderIndex", Number(event.target.value))} className="min-w-0 w-full rounded-xl border border-[#cbd6cf] px-3 py-3 font-normal" /></label>
        <SubmitButton editing={Boolean(course)} />
      </form>
      <section className="min-w-0 rounded-2xl border border-[#dce6df] bg-[transparent] p-5">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#65736b]">Student preview</p>
        <article className="mt-3 rounded-2xl border border-[#dce6df] bg-white p-5 shadow-sm"><span className="rounded-full bg-[#eeeeee] px-3 py-1 text-xs font-semibold text-[#111111]">{preview.level || "Beginner"}</span><h2 className="mt-3 text-xl font-bold">{preview.title || "Course title"}</h2><p className="mt-2 leading-7 text-[#65736b]">{preview.description || "Course description appears here."}</p><div className="mt-5 rounded-xl bg-[#111111] px-4 py-3 text-center font-semibold text-white">Start course</div></article>
      </section>
    </div>
  );
}
