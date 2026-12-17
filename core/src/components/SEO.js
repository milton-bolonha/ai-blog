import React from "react";
import Head from "next/head";
import serializeJsonLd from "../lib/serialize-json-ld.cjs";

export default function SEO({ data, children }) {
  const image = data.featuredImage || data.brandImage;
  const schemas = {
    Article: data.article,
    BreadcrumbList: data.breadcrumb,
    WebSite: data.website,
    Organization: data.organization,
  };
  return (
    <Head>
      <title>{data.title}</title>
      <meta name="robots" content={data.noindex ? "noindex, follow" : "index, follow"} />
      <meta name="description" content={data.description} />
      <meta name="author" content={data.author} />
      <meta name="image" content={image} />
      {!data.article && data.keywords?.length > 0 && (
        <meta name="keywords" content={data.keywords.toString()} />
      )}
      <link rel="canonical" href={data.canonical} />
      <meta property="og:type" content={data.article ? "article" : "website"} />
      <meta property="og:url" content={data.canonical} />
      <meta property="og:locale" content={data.locale} />
      <meta property="og:site_name" content={data.organization.name} />
      <meta property="og:title" content={data.title} />
      <meta property="og:description" content={data.description} />
      <meta property="og:image" content={image} />
      {data.article && <meta property="article:published_time" content={data.datePublished} />}
      <meta name="theme-color" content={data.themeColor} />
      {data.fbAppID && <meta property="fb:app_id" content={data.fbAppID} />}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={data.title} />
      <meta name="twitter:description" content={data.description} />
      <meta name="twitter:image" content={image} />
      {Object.entries(schemas).filter(([, schema]) => schema).map(([name, schema]) => (
        <script key={name} type="application/ld+json" data-schema={name}
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(schema) }} />
      ))}
      {data.adsAccount && <meta name="google-adsense-account" content={data.adsAccount} />}
      {children}
    </Head>
  );
}
