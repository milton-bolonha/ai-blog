import React from "react";
import Head from "next/head";
import { getBlogSeo } from "../lib/blog-seo.cjs";
import SEO from "@/components/SEO";
import googleIntegration from "@/src/lib/public-google-settings";
import theme from "@/content/settings/theme.json";
import { devMode } from "../lib/devMode";

export default function SeoContainer({ data, killSeo = true, children }) {
  if (killSeo || devMode) {
    return (
      <Head>
        <title>{data?.title || "Prévia editorial"}</title>
        <meta name="robots" content="noindex, nofollow" />
      </Head>
    );
  }

  return (
    <SEO data={{
      ...getBlogSeo(data),
      themeColor: theme.themeColors?.brand_color || "#09090b",
      adsAccount: googleIntegration.adsAccount,
    }}>
      {children}
    </SEO>
  );
}
