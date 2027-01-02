import { getDigitalTools } from "@/lib/db";

export default async function DigitalToolsPage() {
  const tools = await getDigitalTools();
  return (
    <div className="px-4 py-8 sm:px-6 lg:px-8"><div className="mx-auto max-w-5xl"><h1 className="text-3xl font-bold">Digital Tools</h1><p className="mt-2 text-[#65736b]">Explore practical digital marketing tools and templates.</p><div className="mt-6 grid gap-4 sm:grid-cols-2">{tools.map((item) => <article key={item.id} className="rounded-2xl border border-[#dce6df] bg-white p-5"><p className="text-xs font-semibold uppercase text-[#111111]">{item.category}</p><h2 className="mt-2 text-xl font-bold">{item.title}</h2><p className="mt-2 text-[#65736b]">{item.description}</p>{item.link ? <a href={item.link} target="_blank" className="mt-4 inline-flex rounded-xl border border-[#111111] px-4 py-2 font-semibold text-[#111111]">Open tool</a> : null}</article>)}</div></div></div>
  );
}
