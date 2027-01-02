import { getWebinars } from "@/lib/db";

export default async function WebinarsPage() {
  const webinars = await getWebinars();
  return (
    <div className="px-4 py-8 sm:px-6 lg:px-8"><div className="mx-auto max-w-5xl"><h1 className="text-3xl font-bold">Webinars</h1><p className="mt-2 text-[#65736b]">Join upcoming sessions and revisit recorded webinars.</p><div className="mt-6 grid gap-4">{webinars.map((item) => <article key={item.id} className="rounded-2xl border border-[#dce6df] bg-white p-5"><p className="text-xs font-semibold uppercase text-[#111111]">{item.status}</p><h2 className="mt-2 text-xl font-bold">{item.title}</h2><p className="mt-2 text-[#65736b]">{item.description}</p>{item.date_at ? <p className="mt-3 text-sm font-semibold">{new Date(item.date_at).toLocaleString()}</p> : null}{item.link ? <a href={item.link} target="_blank" className="mt-4 inline-flex rounded-xl bg-[#111111] px-4 py-2 font-semibold text-white">Open webinar</a> : null}</article>)}</div></div></div>
  );
}
