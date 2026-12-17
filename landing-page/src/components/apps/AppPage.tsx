import Head from 'next/head';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { graphicApps, type GraphicAppSlug } from './catalog';

export default function AppPage({ slug, children }: { slug: GraphicAppSlug; children: ReactNode }) {
  const app = graphicApps.find((item) => item.slug === slug)!;
  return (
    <div className={`graphic-app graphic-app-${slug}`}>
      {['bold', 'fill', 'duotone', 'regular'].map((weight) => (
        <link key={weight} rel="stylesheet" precedence="apps" href={`https://cdn.jsdelivr.net/npm/@phosphor-icons/web@2.1.1/src/${weight}/style.css`} />
      ))}
      <Head>
        <title>{`${app.name} | Escola de Artes Gráficas e Design`}</title>
        <meta name="description" content={app.description} />
      </Head>
      <header className="flex shrink-0 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 py-3 md:px-8">
        <Link href="/#apps" className="flex items-center text-sm font-semibold text-slate-600 hover:text-teal-700">← Voltar à escola</Link>
        <h1 className="app-page-title text-right">{app.name}</h1>
      </header>
      {slug === 'preflight' && <p className="m-0 bg-purple-50 px-4 py-2 text-center text-sm text-purple-800">Protótipo demonstrativo: os diagnósticos são simulados, sem análise técnica do arquivo.</p>}
      {slug === 'op' && <p className="m-0 bg-slate-100 px-4 py-2 text-center text-sm text-slate-600">Protótipo de preenchimento: rascunho e emissão ainda não estão conectados a um sistema de produção.</p>}
      <div className="app-workspace min-h-0 flex-1 relative overflow-hidden">{children}</div>
    </div>
  );
}
