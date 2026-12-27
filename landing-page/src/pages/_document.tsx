import React from "react";
import { Html, Head, Main, NextScript } from "next/document";

export default function Document() {
  return (
    <Html lang="pt-BR">
      <Head>
        {/* Metatags essenciais */}
        <meta charSet="utf-8" />
        <link rel="icon" href="/favicon.svg" />

        {process.env.PORTAL_PRIMARY_FONT && <link rel="preload" as="font" type="font/woff2"
            href={process.env.PORTAL_PRIMARY_FONT} crossOrigin="anonymous" />}
          <style data-portal-fonts="">{process.env.PORTAL_FONT_CSS}</style>

      </Head>
      <body className="bg-white text-zinc-900 selection:bg-[#d4af37] selection:text-black">
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}
