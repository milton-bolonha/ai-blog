const fs = require("node:fs");
const path = require("node:path");
const { escapeMarkup, webUrl } = require("./markup");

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
  return `<url><loc>${escapeMarkup(loc)}</loc><lastmod>${new Date(date).toISOString()}</lastmod>${imageElements.join("")}</url>`;
}

function contentSitemap(items, base, stories) {
  const entries = items.map(item => {
    const slug = encodeURIComponent(item.slug);
    const relativeUrl = stories ? "amp/" + slug + ".stories.amp.html" : slug + "/";
    const images = [item.featuredImage || item.frontmatter?.image, ...(item.innerImgs || [])]
      .filter(Boolean).map(image => webUrl(image, base + "brandimages/"));
    return urlEntry(webUrl(relativeUrl, base), item.date, images);
  });
  return sitemapDocument(base, "urlset", entries);
}

function generatePostsSitemap(postsDatas, siteUrl, scope, directory) {
  const base = blogDirectory(siteUrl, scope);
  fs.writeFileSync(path.join(directory, "post-sitemap.xml"), contentSitemap(postsDatas, base, false));
  fs.writeFileSync(path.join(directory, "stories-sitemap.xml"), contentSitemap(postsDatas, base, true));
}

function generatePagesSitemap(pagesDatas, siteUrl, scope, directory) {
  const base = blogDirectory(siteUrl, scope);
  fs.writeFileSync(path.join(directory, "page-sitemap.xml"), contentSitemap(pagesDatas, base, false));
}

function generateIndexSitemap(directory, siteUrl, scope) {
  const base = blogDirectory(siteUrl, scope);
  const entries = ["page-sitemap.xml", "post-sitemap.xml", "stories-sitemap.xml", "feed-sitemap.xml"].map(file =>
    `<sitemap><loc>${escapeMarkup(webUrl(file, base))}</loc><lastmod>${new Date().toISOString()}</lastmod></sitemap>`
  );
  fs.writeFileSync(path.join(directory, "sitemaps.xml"), sitemapDocument(base, "sitemapindex", entries));
}

function generateFeedsSitemap(cardLogo, siteUrl, scope, directory) {
  const base = blogDirectory(siteUrl, scope);
  const entries = ["atom-feed.xml", "rss-feed.xml", "robots.txt"].map(file =>
    urlEntry(webUrl(file, base), new Date(), [webUrl(cardLogo, base)])
  );
  fs.writeFileSync(path.join(directory, "feed-sitemap.xml"), sitemapDocument(base, "urlset", entries));
}

module.exports = { generatePostsSitemap, generatePagesSitemap, generateIndexSitemap, generateFeedsSitemap };
