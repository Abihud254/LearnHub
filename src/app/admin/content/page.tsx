import { savePortalItemAction } from "../_actions";
import { getDigitalTools, getOpportunities, getWebinars } from "@/lib/db";

function ItemForm({ table, item }: { table: "webinars" | "digital_tools" | "opportunities"; item?: { id: number; title: string; description: string; link: string | null; date_at?: string | null; status?: string; category?: string; organization?: string; deadline?: string | null } }) {
  const action = savePortalItemAction.bind(null, table, item?.id ?? null);
  return (
    <form action={action} className="grid gap-3 rounded-2xl border border-[#dce6df] bg-white p-5">
      <label className="grid gap-1 text-sm font-semibold">Title<input name="title" defaultValue={item?.title} required placeholder="e.g. Content Strategy Live" className="rounded-xl border border-[#cbd6cf] px-3 py-3 font-normal" /></label>
      <label className="grid gap-1 text-sm font-semibold">Description<textarea name="description" defaultValue={item?.description} required rows={3} placeholder="e.g. A practical session..." className="rounded-xl border border-[#cbd6cf] px-3 py-3 font-normal" /></label>
      {table === "webinars" ? <>
        <label className="grid gap-1 text-sm font-semibold">Date<input name="dateAt" type="datetime-local" defaultValue={item?.date_at?.slice(0, 16)} className="rounded-xl border border-[#cbd6cf] px-3 py-3 font-normal" /></label>
        <label className="grid gap-1 text-sm font-semibold">Status<select name="status" defaultValue={item?.status ?? "upcoming"} className="rounded-xl border border-[#cbd6cf] px-3 py-3 font-normal"><option>upcoming</option><option>recorded</option></select></label>
      </> : null}
      {table === "digital_tools" ? <label className="grid gap-1 text-sm font-semibold">Category<input name="category" defaultValue={item?.category} placeholder="e.g. Analytics" className="rounded-xl border border-[#cbd6cf] px-3 py-3 font-normal" /></label> : null}
      {table === "opportunities" ? <>
        <label className="grid gap-1 text-sm font-semibold">Organization<input name="organization" defaultValue={item?.organization} placeholder="e.g. LearnHub Partner" className="rounded-xl border border-[#cbd6cf] px-3 py-3 font-normal" /></label>
        <label className="grid gap-1 text-sm font-semibold">Deadline<input name="deadline" defaultValue={item?.deadline ?? ""} placeholder="e.g. 30 June 2027" className="rounded-xl border border-[#cbd6cf] px-3 py-3 font-normal" /></label>
      </> : null}
      <label className="grid gap-1 text-sm font-semibold">Link<input name="link" defaultValue={item?.link ?? ""} placeholder="https://..." className="rounded-xl border border-[#cbd6cf] px-3 py-3 font-normal" /></label>
      <button className="rounded-xl bg-[#111111] px-4 py-3 font-semibold text-white transition hover:-translate-y-0.5 hover:bg-[#000000] active:translate-y-0">Save {table.replace("_", " ")}</button>
    </form>
  );
}

export default async function AdminContentPage({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const { type } = await searchParams;
  const [webinars, tools, opportunities] = await Promise.all([getWebinars(), getDigitalTools(), getOpportunities()]);
  const table = type === "digital_tools" ? "digital_tools" : type === "opportunities" ? "opportunities" : "webinars";
  const items = table === "webinars" ? webinars : table === "digital_tools" ? tools : opportunities;
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_2fr]">
      <section><h1 className="text-3xl font-bold">Portal Content</h1><p className="mt-2 text-[#65736b]">Update webinars, digital tools, and opportunities shown to students.</p>
        <div className="mt-5 flex flex-wrap gap-2"><a href="?type=webinars" className="rounded-xl border px-3 py-2 font-semibold">Webinars</a><a href="?type=digital_tools" className="rounded-xl border px-3 py-2 font-semibold">Digital Tools</a><a href="?type=opportunities" className="rounded-xl border px-3 py-2 font-semibold">Opportunities</a></div>
        <div className="mt-5"><ItemForm table={table} /></div>
      </section>
      <section><h2 className="text-2xl font-bold">Edit {table.replace("_", " ")}</h2><div className="mt-4 grid gap-4">{items.map((item) => <ItemForm key={item.id} table={table} item={item} />)}</div></section>
    </div>
  );
}
