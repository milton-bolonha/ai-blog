const { parse } = require("node-html-parser");
const { siteUrl } = require("./blog-settings.cjs");
const { categorySlug, getArchiveLabels } = require("./category-groups.cjs");
const { postImagePath } = require("./post-image.cjs");
const { getArticleParts } = require("./inline-ad-parts.cjs");

const blog = new URL(siteUrl + "/");

function articleLink(href, slug) {
  try {
    const url = new URL(href, new URL(slug + "/", blog));
    if (url.origin !== blog.origin || !url.pathname.startsWith(blog.pathname)) return null;
    const path = url.pathname.slice(blog.pathname.length).replace(/\/$/, "");
    return !path.includes("/") ? decodeURIComponent(path) : null;
  } catch {
    return null;
  }
}

// Reserve the destinations of both sequences: #tutorial can change without a page load.
function prepareRecommendations(publicPosts, post, content, path) {
  const { slug, frontmatter } = post;
  const unavailable = new Set([slug]);
  for (const sequence of [path?.trail, path?.tutorials]) {
    if (sequence?.previous) unavailable.add(sequence.previous.slug);
    if (sequence?.next) unavailable.add(sequence.next.slug);
  }
  for (const resource of path?.resources ?? []) unavailable.add(articleLink(resource.href, slug));

  const html = parse(content);
  const publicSlugs = new Set(publicPosts.map(item => item.slug));
  for (const anchor of html.querySelectorAll("a[href]")) {
    const href = anchor.getAttribute("href");
    const target = articleLink(href, slug);
    if (!publicSlugs.has(target) || href.startsWith("#")) continue;
    // Preserve the wording and formatting, as well as deep links into a specific section.
    if (unavailable.has(target) && !href.includes("#") && !href.includes("?")) {
      anchor.replaceWith(...anchor.childNodes);
    }
    unavailable.add(target);
  }

  const groups = new Set(getArchiveLabels(frontmatter.categories).map(categorySlug));
  const pool = new Map();
  for (const item of publicPosts) {
    if (!groups.size || unavailable.has(item.slug) || pool.has(item.slug)) continue;
    const labels = getArchiveLabels(item.frontmatter.categories);
    if (labels.some(label => groups.has(categorySlug(label)))) pool.set(item.slug, item);
  }

  const rotation = (path?.related ?? []).filter(item => !unavailable.has(item.slug));
  const reserved = new Set(rotation.map(item => item.slug));
  // In small categories one candidate can belong to the sidebar instead of the rotation.
  if (pool.size && rotation.length > 1 && [...pool.keys()].every(key => reserved.has(key))) {
    const index = rotation.findIndex(item => pool.has(item.slug));
    reserved.delete(rotation[index].slug);
    rotation.splice(index, 1);
  }

  const byDate = (a, b) => Date.parse(b.frontmatter.date) - Date.parse(a.frontmatter.date);
  const candidates = [...pool.values()].filter(item => !reserved.has(item.slug)).sort(byDate);
  const images = new Set([postImagePath(frontmatter.image)]);
  const limit = path ? 5 : 9;
  const cards = [];
  const textOnly = [];
  for (const item of candidates) {
    const image = postImagePath(item.frontmatter.image);
    const card = { slug: item.slug, title: item.frontmatter.title };
    if (!image || images.has(image)) textOnly.push(card);
    else {
      images.add(image);
      cards.push({ ...card, image });
    }
    if (cards.length === limit) break;
  }
  // The sanitized document is already in memory. Only send plain data and one copy of the HTML.
  const sections = html.querySelectorAll("h2");
  const headings = sections.length ? sections : html.querySelectorAll("h3");
  return {
    articleParts: getArticleParts(html, true),
    excerpt: html.querySelector("p")?.text || "",
    postHeadings: headings.filter(heading => heading.id).map(({ id, textContent }) => ({ id, textContent })),
    timeToRead: Math.max(1, Math.ceil((html.text.match(/\S+/g)?.length ?? 0) / 200)),
    relatedPosts: cards.concat(textOnly).slice(0, limit),
    // Web Stories keep the original sequence, independently of the text recommendation.
    readingPath: path && { ...path, recommendationSlugs: rotation.map(item => item.slug) },
  };
}

module.exports = { prepareRecommendations };
