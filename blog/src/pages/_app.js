import React from "react";
import Head from "next/head";
import Script from "next/script";
import { usePathname } from "next/navigation";
import { ThemeProvider } from "next-themes";

import "../styles/styles.scss";
import { favicon } from "../lib/blog-brand";
import general from "@/content/settings/general.json";
import Measurement from "../../../content/measurement/Measurement";

function App({ Component, pageProps }) {
  const location = usePathname();
  return (
    <ThemeProvider forcedTheme={general.darkModeSwitcher === false ? "light" : undefined} enableColorScheme={false}>
      <Head>
        <link rel="icon" href={favicon} sizes="any" />
      </Head>
      {process.env.PUBLIC_MEASUREMENT_ID && !/^\/(?:blog\/)?(?:admin|draft|404)(?:\/|$)/.test(location || "") &&
        <Measurement article={pageProps.parentFolder?.includes("posts") ? pageProps.slug : ""} />}

      {location === "/admin/" ? (
        <>
          <Script
            id="netlifyIdentity"
            async
            dangerouslySetInnerHTML={{
              __html: `
              if (window.netlifyIdentity) {
                window.netlifyIdentity.on("init", (user) => {
                  if (!user) {
                    window.netlifyIdentity.on("login", () => {
                      document.location.href = "/admin/";
                    });
                  }
                });
              }
        `,
            }}
          />
          <Script
            async
            strategy="afterInteractive"
            crossOrigin="anonymous"
            src="https://identity.netlify.com/v1/netlify-identity-widget.js"
          />
        </>
      ) : null}
      <Component {...pageProps} />
    </ThemeProvider>
  );
}

export default App;
