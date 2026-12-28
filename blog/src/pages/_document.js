import React from "react";
import Document, { Html, Head, Main, NextScript } from "next/document";

import theme from "@/content/settings/theme.json";
import general from "@/content/settings/general.json";

export default class MyDocument extends Document {
  render() {
    return (
      <Html lang={Intl.getCanonicalLocales(general.i18n)[0]} data-scroll-behavior="smooth">
        <Head>
          {process.env.PORTAL_PRIMARY_FONT && <link rel="preload" as="font" type="font/woff2"
            href={process.env.PORTAL_PRIMARY_FONT} crossOrigin="anonymous" />}
          <style data-portal-fonts="">{process.env.PORTAL_FONT_CSS}</style>
          <meta name="theme-color" content={theme.themeColors?.brand_color || "#ff0081"} />
        </Head>
        <body
          className={`boilerplate-times theme-${theme.generalThemeSettings.themeStyle}`}
        >
          <Main />
          <NextScript />
        </body>
      </Html>
    );
  }
}
