import Link from 'next/link';
import { graphicApps } from '@/components/apps/catalog';

export function AppsSection() {
  return (
    <div className="w-full bg-[#09090b] px-6 py-20 text-white md:px-12">
      <div className="mx-auto max-w-6xl">
        <p className="mb-4 font-mono text-xs uppercase tracking-[0.25em] text-[#ffd400]">Ferramentas para a prática</p>
        <h2 className="mb-5 text-3xl md:text-5xl">Apps de produção gráfica</h2>
        <p className="mb-10 max-w-2xl text-zinc-400">Do formato da peça às medidas do livro. Abra a ferramenta que você precisa e experimente os protótipos.</p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {graphicApps.map((app) => (
            <Link key={app.slug} href={`/apps/${app.slug}/`} className="group rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6 transition-colors hover:border-[#ffd400] focus-visible:outline-2 focus-visible:outline-[#ffd400]">
              <span className="font-mono text-xs text-[#ffd400]">{app.number}</span>
              <h3 className="my-4 text-xl font-bold text-white">{app.name}</h3>
              <p className="mb-6 text-sm leading-relaxed text-zinc-400">{app.description}</p>
              <span className="text-sm font-semibold text-[#ffd400]">Abrir app <span aria-hidden>↗</span></span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
