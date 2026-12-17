import React from "react";
import Head from "next/head";
import slugify from "slugify";
import SEO from "@/components/SEO";
import googleIntegration from "@/src/lib/public-google-settings";
import general from "@/content/settings/general.json";
import theme from "@/content/settings/theme.json";
import business from "@/content/settings/business.json";
import logos from "@/content/settings/logos.json";
import { devMode } from "../lib/devMode";

const blogUrl = general.siteUrl.replace(/\/+$/, "") + "/";
const language = Intl.getCanonicalLocales(general.i18n)[0];
const organization = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: business.brandName,
  url: new URL("/", blogUrl).href,
  email: business.brandEmail,
  description: business.brandDescription,
  logo: new URL(logos.postAuthorLogo, blogUrl).href,
};
const website = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: business.brandName,
  description: business.brandDescription,
  url: blogUrl,
  inLanguage: language,
};
const brandImage = new URL(logos.cardLogo, blogUrl).href;

export default function SeoContainer({ data, killSeo = true, children }) {
  if (killSeo || devMode) {
    return (
      <Head>
        <title>{data?.title || "Prévia editorial"}</title>
        <meta name="robots" content="noindex, nofollow" />
      </Head>
    );
  }

  const path = (data.slug || "").replace(/^\/+|\/+$/g, "");
  const canonical = new URL(path ? path + "/" : "", blogUrl).href;
  const isPost = data.topology === "post";
  const headline = data.headline || data.title;
  const article = isPost && {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    mainEntityOfPage: canonical,
    url: canonical,
    headline,
    description: data.description,
    articleSection: data.category,
    inLanguage: language,
    datePublished: data.datePublished,
    author: { "@type": data.authorType === "Organization" ? "Organization" : "Person", name: data.author },
    publisher: { "@type": "Organization", name: organization.name, url: organization.url, logo: organization.logo },
    articleBody: data.articleBody?.toString(),
    image: data.featuredImage,
  };
  const crumbs = [{ name: "Blog", item: blogUrl }];
  if (isPost && data.category) {
    const categoryPath = slugify(data.category).toLowerCase();
    crumbs.push({ name: data.category, item: new URL(categoryPath + "/", blogUrl).href });
  }
  crumbs.push({ name: headline, item: canonical });

  return (
    <SEO data={{
      ...data,
      canonical,
      organization,
      website,
      article,
      breadcrumb: isPost && {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: crumbs.map((crumb, i) => ({ "@type": "ListItem", position: i + 1, ...crumb })),
      },
      brandImage,
      locale: language.replace("-", "_"),
      themeColor: theme.themeColors?.brand_color || "#FF0081",
      adsAccount: googleIntegration.adsAccount,
    }}>
      {children}
    </SEO>
  );
}
