import { siteConfig as site } from "@/config/site";
import serializeJsonLd from "../../../../blog/src/lib/serialize-json-ld.cjs";
import pricing from "../../../content/home/pricing.json";
import React from "react";
import Head from "next/head";
import settings from "../../../content/settings/seo.json";

export interface SeoData {
  title: string;
  description: string;
  keywords?: string[];
  author: string;
  siteUrl: string;
  slug: string;
  articleUrl?: string;
  featuredImage?: string;
  imageAlt?: string;
  brandCardImage?: string;
  topology?: "post" | "page";
  bookTitle?: string;
  faq?: { question: string; answer: string }[];
  appName?: string;
  noindex?: boolean;
  datePublished?: string;
  dateModified?: string;
  themeColor?: string;
  fbAppID?: string;
  adsAccount?: string;
  twitterHandle?: string;
  locale?: string;
}

interface SeoProps {
  children?: React.ReactNode;
  data?: SeoData | null;
}

export default function Seo({ children, data }: SeoProps) {
  if (!data) return <Head><title>NO SEO DATA</title></Head>;

  const { title, description, author, keywords, siteUrl, slug, topology, datePublished,
    dateModified, bookTitle, fbAppID, adsAccount, twitterHandle, locale = "pt_BR" } = data;
  const canonical = new URL(slug, siteUrl).href;
  const home = new URL("/", siteUrl).href;
  const isSchool = home === new URL("/", site.url).href;
  const siteName = isSchool ? settings.organization.name : author;
  const publisher = { "@id": home + "#publisher" };
  const website = { "@id": home + "#website" };
  const page = { "@id": canonical + "#webpage" };
  const book = { "@id": home + "#manual" };
  const image = new URL(isSchool && (bookTitle || !data.featuredImage) ? "/blog/social/manual-impresso.png" : data.featuredImage || data.brandCardImage || settings.defaultImage, siteUrl).href;
  const imageAlt = data.imageAlt || (data.featuredImage || data.brandCardImage ? title : "Capa do manual Arte-Final para Designers");
  const language = locale.replace("_", "-");
  const plan = pricing.pricingSection.plans.find(p => slug === "/catalogo/" + p.slug + "/");
  const price = plan?.ctaLabel.match(/^R\$\s*(\d+),(\d{2})$/);
  const nodes = [
    {
      ...publisher,
      "@type": isSchool ? "Organization" : "Person",
      name: siteName, url: home,
      ...(isSchool && { logo: new URL(settings.organization.logo, home).href }),
    },
    { ...website, "@type": "WebSite", name: siteName, url: home, inLanguage: language, publisher },
    {
      ...page, "@type": "WebPage", url: canonical, name: title, description,
      isPartOf: website, inLanguage: language,
      ...(bookTitle && { mainEntity: book }),
    },
    ...(bookTitle ? [{
      ...book, "@type": "Book", name: bookTitle, image, url: home + "#inicio",
      inLanguage: language, mainEntityOfPage: page,
    }] : []),
    ...(topology === "post" ? [{
      "@type": "BlogPosting", "@id": canonical + "#article",
      headline: title, description, image, datePublished, dateModified,
      author: author === siteName ? publisher : { "@type": "Person", name: author },
      publisher, mainEntityOfPage: page, keywords: keywords?.join(", "),
    }] : []),
    ...(plan && price && !plan.business ? [{
      "@type": "Product", "@id": canonical + "#produto", name: plan.name,
      description: plan.tagline, image, url: canonical, mainEntityOfPage: page,
      offers: { "@type": "Offer", priceCurrency: "BRL", price: price[1] + "." + price[2], url: canonical },
    }] : []),
    ...(data.appName ? [{
      "@type": "WebApplication", "@id": canonical + "#app", name: data.appName,
      applicationCategory: "EducationalApplication", operatingSystem: "Web", inLanguage: language,
      description, url: canonical, publisher, mainEntityOfPage: page,
    }] : []),
    ...(data.faq?.length ? [{
      "@type": "FAQPage", "@id": canonical + "#duvidas", isPartOf: page,
      mainEntity: data.faq.map(({ question, answer }) => ({
        "@type": "Question", name: question, acceptedAnswer: { "@type": "Answer", text: answer },
      })),
    }] : []),
    ...(canonical !== home ? [{
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Início", item: home },
        ...(topology === "post" ? [{ "@type": "ListItem", position: 2, name: "Blog", item: home + "blog/" }] : []),
        { "@type": "ListItem", position: topology === "post" ? 3 : 2, name: title, item: canonical },
      ],
    }] : []),
  ];

  return (
    <Head>
      <title>{title}</title>
      <meta name="robots" content={data.noindex ? "noindex, follow" : "index, follow, max-image-preview:large"} />
      <meta name="description" content={description} />
      <meta name="author" content={author} />
      <meta name="image" content={image} />
      {!!keywords?.length && <meta name="keywords" content={keywords.join(", ")} />}
      <link rel="canonical" href={canonical} />
      <meta name="theme-color" content={data.themeColor || settings.themeColor} />
      <meta key="og:type" property="og:type" content={topology === "post" ? "article" : "website"} />
      <meta key="og:locale" property="og:locale" content={locale} />
      <meta key="og:site_name" property="og:site_name" content={siteName} />
      <meta property="og:url" content={canonical} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={image} />
      <meta property="og:image:alt" content={imageAlt} />
      {topology === "post" && <meta property="article:author" content={author} />}
      {topology === "post" && <meta property="article:publisher" content={home} />}
      {datePublished && <meta property="article:published_time" content={datePublished} />}
      {dateModified && <meta property="article:modified_time" content={dateModified} />}
      {fbAppID && <meta property="fb:app_id" content={fbAppID} />}
      <meta key="twitter:card" name="twitter:card" content="summary_large_image" />
      {twitterHandle && <meta name="twitter:site" content={twitterHandle} />}
      {twitterHandle && <meta name="twitter:creator" content={twitterHandle} />}
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={image} />
      <meta name="twitter:image:alt" content={imageAlt} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{
        __html: serializeJsonLd({ "@context": "https://schema.org", "@graph": nodes }),
      }} />
      {adsAccount && <meta name="google-adsense-account" content={adsAccount} />}
      {children}
    </Head>
  );
}
