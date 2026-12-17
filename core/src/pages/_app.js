import React from "react";
import Head from "next/head";
import Script from "next/script";
import serializeJsonLd from "../lib/serialize-json-ld.cjs";
import "@fontsource-variable/inter";
import { usePathname } from "next/navigation";
import { ThemeProvider } from "next-themes";

import "../styles/styles.scss";
import { favicon } from "../lib/blog-brand";
// import postsData from "@/content/cache/allPostsData.json";
import general from "@/content/settings/general.json";
import googleIntegration from "@/src/lib/public-google-settings";
// import CookieConsent from "react-cookie-consent";
import { CampaignProvider } from "@/services/context";
function App({ Component, pageProps }) {
  const location = usePathname();
  return (
    <ThemeProvider forcedTheme={general.darkModeSwitcher === false ? "light" : undefined} enableColorScheme={false}>
      <Head>
        <link rel="icon" href={favicon} sizes="any" />
      </Head>
      {googleIntegration.gaID ? (
        <>
          <Script
            id="googletagmanager"
            crossOrigin="anonymous"
            strategy="afterInteractive"
            src={`https://www.googletagmanager.com/gtag/js?id=${googleIntegration?.gaID}`}
          />
          <Script
            id="gtag"
            async
            crossOrigin="anonymous"
            dangerouslySetInnerHTML={{
              __html: `
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                
                gtag('config', ${JSON.stringify(googleIntegration.gaID).replace(/</g, '\\u003c')}, {
                  page_path: window.location.pathname,
                });
              `,
            }}
          />
        </>
      ) : null}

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
      <CampaignProvider>
        <Component {...pageProps} />
      </CampaignProvider>
      {/* {!general.cookieConsent || (
        <CookieConsent
          cookieName="mtcookie"
          overlay
          location="bottom"
          buttonText="OK"
          style={{ background: "#2B373B" }}
          buttonStyle={{ color: "#4e503b", fontSize: "13px" }}
        >
          This website collect data to enhance the user experience.{" "}
        </CookieConsent>
      )} */}
    </ThemeProvider>
  );
}

export default App;
