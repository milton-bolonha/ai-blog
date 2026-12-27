import Head from "next/head";
import { useEffect } from "react";
import settings from "../../../../content/settings/business.json";

export default function StaticRedirect({ href, label }: { href: string; label: string }) {
  const target = new URL(href, settings.siteUrl);
  const canonical = new URL(target.pathname, settings.siteUrl).href;

  useEffect(() => { window.location.replace(href); }, [href]);

  return (
    <>
      <Head>
        <title>{label} | Escola de Artes Gráficas e Design</title>
        <meta name="robots" content="noindex, follow" />
        <link rel="canonical" href={canonical} />
        <meta httpEquiv="refresh" content={`0;url=${href}`} />
      </Head>
      <p className="mx-auto my-12 max-w-xl px-6">
        <a href={href} className="underline">{label}</a>
      </p>
    </>
  );
}
