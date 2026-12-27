import questions from "../../../content/home/faq.json";

export function BookQuestions() {
  return (
    <section aria-labelledby="titulo-duvidas" id="duvidas" className="bg-zinc-950 px-6 py-14 text-white md:py-20">
      <div className="mx-auto max-w-4xl">
        <h2 id="titulo-duvidas" className="mb-7 text-3xl font-bold tracking-tight sm:text-4xl">Dúvidas sobre o livro e os kits</h2>
        {questions.map(({ question, answer }) => (
          <details key={question} className="group border-t border-zinc-700 last:border-b">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-lg font-semibold hover:text-[#ffd400]">
              {question}
              <span aria-hidden="true" className="text-2xl text-[#ffd400] transition-transform group-open:rotate-45 motion-reduce:transition-none">+</span>
            </summary>
            <p className="max-w-prose pb-6 text-base leading-relaxed text-zinc-200">{answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
