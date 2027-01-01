export default function FAQPage() {
  const items = [
    ["How do I start a course?", "Open My Learning, choose an unlocked course, and select Continue course."],
    ["Why is a course or lesson locked?", "Complete the prerequisite course or lesson shown in the locked message."],
    ["How do quizzes work?", "Complete the lesson, start the quiz, answer every question, and submit. A passing score completes the lesson."],
    ["How do I get a certificate?", "Pass every lesson in a course. Your certificate will appear under Certificates."],
    ["How can I get help?", "Call or WhatsApp 0707160892 for account or learning support."],
  ];
  return (
    <div className="px-4 py-8 sm:px-6 lg:px-8"><div className="mx-auto max-w-3xl"><h1 className="text-3xl font-bold">Frequently Asked Questions</h1><div className="mt-6 grid gap-4">{items.map(([q,a]) => <details key={q} className="rounded-2xl border border-[#dce6df] bg-white p-5"><summary className="cursor-pointer font-bold">{q}</summary><p className="mt-3 leading-7 text-[#65736b]">{a}</p></details>)}</div></div></div>
  );
}
