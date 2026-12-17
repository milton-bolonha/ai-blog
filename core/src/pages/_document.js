import React from "react";
import Document, { Html, Head, Main, NextScript } from "next/document";

import theme from "@/content/settings/theme.json";
import general from "@/content/settings/general.json";

export default class MyDocument extends Document {
  static async getInitialProps(ctx) {
    const originalRenderPage = ctx.renderPage;

    ctx.renderPage = () =>
      originalRenderPage({
        enhanceApp: (App) => (props) => <App {...props} />,
      });

    const initialProps = await Document.getInitialProps(ctx);
    return {
      ...initialProps,
    };
  }

  render() {
    return (
      <Html lang={Intl.getCanonicalLocales(general.i18n)[0]}>
        <Head>
          <link rel="preconnect" href="https://fonts.googleapis.com" />
          <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
          <link href="https://fonts.googleapis.com/css2?family=Federo&family=Tenor+Sans&display=swap" rel="stylesheet" />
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
