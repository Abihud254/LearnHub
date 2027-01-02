export default function PlaceholderPage({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="px-4 py-8 sm:px-6 lg:px-8">
      <section className="mx-auto max-w-5xl rounded-2xl border border-[#dce6df] bg-white p-6 shadow-sm sm:p-8">
        <p className="text-sm font-semibold text-[#111111]">LearnHub</p>
        <h1 className="mt-2 text-3xl font-bold">{title}</h1>
        <p className="mt-3 max-w-2xl leading-7 text-[#65736b]">
          {description}
        </p>
        <div className="mt-6 rounded-xl border border-dashed border-[#bdc9c1] bg-[transparent] px-4 py-8 text-center text-sm text-[#65736b]">
          This page is ready for content in the next phase.
        </div>
      </section>
    </div>
  );
}
