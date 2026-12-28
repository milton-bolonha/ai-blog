import React from "react";
import Head from "next/head";
import serializeJsonLd from "../lib/serialize-json-ld.cjs";

export default function SEO({ data, children }) {
  const { card: image, width, height } = data.image;
  const imageAlt = data.image.alt || data.headline || data.title;
  const schemas = {
    Article: data.article,
    FAQPage: data.faqPage,
    Course: data.course,
    LearningResource: data.lesson,
    BreadcrumbList: data.breadcrumb,
    WebSite: data.website,
    [data.webpage?.["@type"] || "WebPage"]: data.webpage,
    Organization: data.organization,
  };
  return (
    <Head>
      <title>{data.title}</title>
      <meta name="robots" content={data.noindex ? "noindex, follow" : "index, follow, max-image-preview:large"} />
      <meta name="description" content={data.description} />
      <meta name="author" content={data.author} />
      <meta name="image" content={image} />
      {!data.article && data.keywords?.length > 0 && (
        <meta name="keywords" content={data.keywords.toString()} />
      )}
      <link rel="canonical" href={data.canonical} />
      {!data.noindex && <link rel="describedby" href="/llms.txt" type="text/plain" />}
      <link rel="alternate" type="application/rss+xml" title={data.website.name} href={data.blogUrl + "rss-feed.xml"} />
      <link rel="alternate" type="application/atom+xml" title={data.website.name} href={data.blogUrl + "atom-feed.xml"} />
      <meta property="og:type" content={data.article ? "article" : "website"} />
      <meta property="og:url" content={data.canonical} />
      <meta property="og:locale" content={data.locale} />
      <meta property="og:site_name" content={data.organization.name} />
      <meta property="og:title" content={data.title} />
      <meta property="og:description" content={data.description} />
      <meta property="og:image" content={image} />
      <meta property="og:image:alt" content={imageAlt} />
      {width && <meta property="og:image:width" content={width} />}
      {height && <meta property="og:image:height" content={height} />}
      {data.article && <meta property="article:section" content={data.category} />}
      {data.article && <meta property="article:published_time" content={data.datePublished} />}
      {data.article?.dateModified && <meta property="article:modified_time" content={data.article.dateModified} />}
      <meta name="theme-color" content={data.themeColor} />
      {data.fbAppID && <meta property="fb:app_id" content={data.fbAppID} />}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={data.title} />
      <meta name="twitter:description" content={data.description} />
      <meta name="twitter:image" content={image} />
      <meta name="twitter:image:alt" content={imageAlt} />
      {Object.entries(schemas).filter(([, schema]) => schema).map(([name, schema]) => (
        <script key={name} type="application/ld+json" data-schema={name}
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(schema) }} />
      ))}
      {data.adsAccount && <meta name="google-adsense-account" content={data.adsAccount} />}
      {children}
    </Head>
  );
}
