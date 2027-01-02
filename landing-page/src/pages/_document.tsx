import React from "react";
import { Html, Head, Main, NextScript } from "next/document";

export default function Document() {
  return (
    <Html lang="pt-BR">
      <Head>
        <script id="identity-redirect" dangerouslySetInnerHTML={{
          __html: `window.__identityRedirect=location.pathname==='/' && /(?:^#|&)(?:invite|recovery|confirmation|access|email_change)_token=/.test(location.hash);
if(window.__identityRedirect){const fragment=location.hash;history.replaceState(null,'','/');location.replace('/login'+fragment)}`,
        }} />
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
