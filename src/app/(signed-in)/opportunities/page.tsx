import { getOpportunities } from "@/lib/db";

export default async function OpportunitiesPage() {
  const opportunities = await getOpportunities();
  return (
    <div className="px-4 py-8 sm:px-6 lg:px-8"><div className="mx-auto max-w-5xl"><h1 className="text-3xl font-bold">Opportunities</h1><p className="mt-2 text-[#65736b]">Discover learning, project, and career opportunities.</p><div className="mt-6 grid gap-4">{opportunities.map((item) => <article key={item.id} className="rounded-2xl border border-[#dce6df] bg-white p-5"><p className="text-sm font-semibold text-[#196c4b]">{item.organization}</p><h2 className="mt-2 text-xl font-bold">{item.title}</h2><p className="mt-2 text-[#65736b]">{item.description}</p>{item.deadline ? <p className="mt-3 text-sm font-semibold">Deadline: {item.deadline}</p> : null}{item.link ? <a href={item.link} target="_blank" className="mt-4 inline-flex rounded-xl bg-[#196c4b] px-4 py-2 font-semibold text-white">View opportunity</a> : null}</article>)}</div></div></div>
  );
}
