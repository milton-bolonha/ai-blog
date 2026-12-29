const { categorySlug } = require("./category-groups.cjs");
const { socialCard } = require("./post-image.cjs");
const { postRegion, faqHeading } = require("./post-region.cjs");
const general = require("./blog-settings.cjs");
const business = require("../../../content/settings/business.json");
const logos = require("../../../content/settings/logos.json");

const blogUrl = general.siteUrl + "/";
const home = new URL("/", blogUrl).href;
const language = Intl.getCanonicalLocales(general.i18n)[0];
const schema = type => ({ "@context": "https://schema.org", "@type": type });
const organization = {
  "@context": "https://schema.org",
  "@type": "EducationalOrganization",
  "@id": home + "#publisher",
  name: business.brandName,
  url: home,
  logo: new URL(logos.postAuthorLogo, home).href,
};
const website = {
  ...schema("WebSite"),
  "@id": home + "#website",
  name: business.brandName,
  url: home,
  inLanguage: language,
  publisher: { "@id": organization["@id"] },
};

function getBlogSeo(data) {
  const path = (data.slug || "").replace(/^\/+|\/+$/g, "");
  const canonical = new URL(path ? path + "/" : "", blogUrl).href;
  const isPost = data.topology === "post";
  const region = postRegion(isPost ? data : {}, language);
  const headline = data.headline || data.title;
  const cardSlug = isPost ? path : (data.lessons?.length || data.parentCourse) && data.socialImage;
  const image = !data.noindex && cardSlug
    ? socialCard(cardSlug, data.parentCourse?.title || headline, blogUrl)
    : socialCard("manual-impresso", business.brandName, blogUrl);
  const article = isPost && {
    ...schema("BlogPosting"),
    "@id": canonical + "#article",
    mainEntityOfPage: canonical,
    url: canonical,
    headline,
    description: data.description,
    articleSection: data.category,
    inLanguage: region.language,
    ...(region.audience && { audience: region.audience }),
    datePublished: data.datePublished,
    ...(data.dateModified && { dateModified: data.dateModified }),
    author: {
      "@type": data.authorType === "Organization" || data.author === business.brandName ? "Organization" : "Person",
      name: data.author,
      ...(data.authorType === "Organization" && { url: home }),
    },
    publisher: { "@id": organization["@id"], "@type": "Organization", name: organization.name, logo: organization.logo },
    keywords: Array.isArray(data.keywords) ? data.keywords.join(", ") : data.keywords,
    image: image.card,
  };
  const crumbs = [{ name: "Blog", item: blogUrl }];
  if (isPost && data.category && data.category !== "Hide") {
    crumbs.push({ name: data.category, item: blogUrl + categorySlug(data.category) + "/" });
  }
  const courseUrl = data.parentCourse && blogUrl + data.parentCourse.slug + "/";
  if (courseUrl) crumbs.push({ name: data.parentCourse.title, item: courseUrl });
  crumbs.push({ name: headline, item: canonical });
  const collection = Array.isArray(data.items);
  const lesson = !data.noindex && courseUrl ? {
    ...schema("LearningResource"),
    "@id": canonical + "#aula", url: canonical, name: headline,
    description: data.description, learningResourceType: "Aula", position: data.position,
    inLanguage: language, mainEntityOfPage: { "@id": canonical + "#webpage" },
    isPartOf: { "@type": "Course", "@id": courseUrl + "#course", url: courseUrl, name: data.parentCourse.title },
  } : null;
  const course = !data.noindex && data.lessons?.length ? {
    ...schema("Course"),
    "@id": canonical + "#course", name: headline, url: canonical, description: data.description,
    inLanguage: language, provider: { "@id": organization["@id"], name: organization.name },
    educationalCredentialAwarded: "Certificado de participação",
    hasPart: data.lessons.map(({ slug, title, summary }, index) => ({
      "@type": "LearningResource", "@id": canonical + slug + "/#aula", name: title, url: canonical + slug + "/",
      position: index + 1, description: summary, learningResourceType: "Aula",
    })),
  } : null;
  const webpage = !data.noindex && !isPost && {
    ...schema(collection ? "CollectionPage" : "WebPage"),
    "@id": canonical + "#webpage",
    name: headline,
    url: canonical,
    image: image.card,
    description: data.description,
    inLanguage: language,
    isPartOf: { "@id": website["@id"] },
    ...(course && { mainEntity: { "@id": course["@id"] } }),
    ...(lesson && { mainEntity: { "@id": lesson["@id"] } }),
    ...(collection && {
      mainEntity: {
        "@type": "ItemList",
        numberOfItems: data.items.length,
        itemListElement: data.items.map(({ slug, title, story }, index) => ({
          "@type": "ListItem", position: index + 1, name: title,
          url: story ? blogUrl + "amp/" + encodeURIComponent(slug) + ".stories.amp.html" : blogUrl + slug + "/",
        })),
      },
    }),
  };
  const faqPage = !data.noindex && data.faq?.length ? {
    ...schema("FAQPage"),
    "@id": canonical + "#duvidas",
    url: canonical + "#duvidas",
    name: faqHeading(region.language),
    inLanguage: region.language,
    isPartOf: { "@id": (article || webpage)["@id"] },
    mainEntity: data.faq.map(({ question, answer }) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  } : null;
  const breadcrumb = !data.noindex && path && {
    ...schema("BreadcrumbList"),
    itemListElement: crumbs.map((crumb, i) => ({ "@type": "ListItem", position: i + 1, ...crumb })),
  };

  return {
    ...data,
    canonical, blogUrl, organization, website, article, webpage, breadcrumb, image, faqPage, course, lesson,
    locale: region.locale,
  };
}

module.exports = { getBlogSeo };
