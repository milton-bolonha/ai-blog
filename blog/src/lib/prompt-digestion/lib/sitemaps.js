const fs = require("node:fs");
const path = require("node:path");
const { escapeMarkup, webUrl } = require("./markup");
const { postImagePath, storyPosterUrl } = require("../../post-image.cjs");
const { storyPosts } = require("../../story-sequence.cjs");
const { getCategoryLinks } = require("../../category-groups.cjs");
const workshopSlugs = require("../../../workshop/sitemap-slugs.cjs");

const namespace = 'xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"';
const images = 'xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"';

function blogDirectory(siteUrl, scope) {
  return [siteUrl, scope].filter(Boolean).map(part => part.replace(/^\/+|\/+$/g, "")).join("/") + "/";
}

function sitemapDocument(base, tag, entries) {
  const stylesheet = escapeMarkup(webUrl("template.xsl", base));
  return `<?xml version="1.0" encoding="UTF-8"?>
<?xml-stylesheet type="text/xsl" href="${stylesheet}"?>
<${tag} ${namespace} ${images}>
${entries.join("\n")}
</${tag}>\n`;
}

function urlEntry(loc, date, imageUrls = []) {
  const imageElements = [...new Set(imageUrls.filter(Boolean))].map(image =>
    `<image:image><image:loc>${escapeMarkup(image)}</image:loc></image:image>`
  );
  const lastmod = date ? `<lastmod>${new Date(date).toISOString()}</lastmod>` : "";
  return `<url><loc>${escapeMarkup(loc)}</loc>${lastmod}${imageElements.join("")}</url>`;
}

function contentSitemap(items, base, stories) {
  const entries = items.map(item => {
    const slug = item.slug.split("/").map(encodeURIComponent).join("/");
    const relativeUrl = stories ? "amp/" + slug + ".stories.amp.html" : (slug ? slug + "/" : "./");
    const cover = postImagePath(item.featuredImage || item.frontmatter?.image);
    const images = [cover, ...(item.innerImgs || []).map(postImagePath)]
      .filter(Boolean).map(image => webUrl(image, base));
    if (stories) images.unshift(storyPosterUrl(item.slug, base));
    return urlEntry(webUrl(relativeUrl, base), item.frontmatter?.dateModified || item.date, images);
  });
  return sitemapDocument(base, "urlset", entries);
}

function generatePostsSitemap(postsDatas, siteUrl, scope, directory) {
  const base = blogDirectory(siteUrl, scope);
  fs.writeFileSync(path.join(directory, "post-sitemap.xml"), contentSitemap(postsDatas, base, false));
  fs.writeFileSync(path.join(directory, "stories-sitemap.xml"), contentSitemap(storyPosts(postsDatas), base, true));
}

function generatePagesSitemap(pagesDatas, siteUrl, scope, directory, publicPosts = []) {
  const base = blogDirectory(siteUrl, scope);
  // O prefixo workshop é reservado aos programas e às suas aulas.
  const pages = new Map(pagesDatas.filter(page => !/^workshop(?:\/|$)/.test(page.slug))
    .map(page => [page.slug, page]));
  const archiveSlugs = getCategoryLinks(publicPosts).map(({ href }) => href);
  for (const slug of ["", "trilha", "tutoriais", ...workshopSlugs, ...archiveSlugs]) {
    if (!pages.has(slug)) pages.set(slug, { slug });
  }
  fs.writeFileSync(path.join(directory, "page-sitemap.xml"), contentSitemap([...pages.values()], base, false));
}

function generateIndexSitemap(directory, siteUrl, scope) {
  const base = blogDirectory(siteUrl, scope);
  // Feeds are discovered via <link rel="alternate">. Only canonical pages belong in this index.
  const entries = ["page-sitemap.xml", "post-sitemap.xml", "stories-sitemap.xml"].map(file =>
    `<sitemap><loc>${escapeMarkup(webUrl(file, base))}</loc></sitemap>`
  );
  fs.writeFileSync(path.join(directory, "sitemaps.xml"), sitemapDocument(base, "sitemapindex", entries));
}

function generateFeedsSitemap(cardLogo, siteUrl, scope, directory) {
  const base = blogDirectory(siteUrl, scope);
  // Keep the legacy feed directory accessible to existing subscribers.
  const entries = ["atom-feed.xml", "rss-feed.xml"].map(file =>
    urlEntry(webUrl(file, base))
  );
  fs.writeFileSync(path.join(directory, "feed-sitemap.xml"), sitemapDocument(base, "urlset", entries));
}

module.exports = { generatePostsSitemap, generatePagesSitemap, generateIndexSitemap, generateFeedsSitemap };
