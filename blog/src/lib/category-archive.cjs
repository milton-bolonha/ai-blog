const { categorySlug: slugFor, fundamentals, subcategories, getArchiveLabels, getCategoryLinks } = require("./category-groups.cjs");
const { buildReadingTrail, LEVELS } = require("./reading-trail.cjs");
const { postImagePath } = require("./post-image.cjs");

const levelTitles = new Map(LEVELS.map(level => [level.slug, level.title]));
const maxFeatured = 3;

// The public cache is already filtered for drafts, scheduled dates and visibility.
function getCategoryArchive(publicPosts, categorySlug) {
  const matches = label => slugFor(label) === categorySlug;
  const posts = publicPosts.filter(({ frontmatter }) => getArchiveLabels(frontmatter.categories).some(matches));
  if (!posts.length) return null;

  const category = getArchiveLabels(posts[0].frontmatter.categories).find(matches);
  const topics = categorySlug === slugFor(fundamentals)
    ? getCategoryLinks(posts).filter(({ href }) => subcategories.has(href))
    : [];
  const trail = new Map(buildReadingTrail(posts).map(entry => [entry.slug, entry]));
  // New articles outside the trail keep the cache's publication order.
  const rank = post => trail.get(post.slug)?.position ?? posts.length + 1;
  posts.sort((a, b) => rank(a) - rank(b));

  const prioritized = [
    ...posts.filter(post => post.frontmatter.featuredPost),
    ...posts.filter(post => !post.frontmatter.featuredPost),
  ];
  const featured = prioritized.slice(0, maxFeatured);
  const featuredSlugs = new Set(featured.map(post => post.slug));
  const card = ({ slug, frontmatter, excerpt }) => ({
    slug,
    title: frontmatter.title,
    image: postImagePath(frontmatter.image),
    tags: frontmatter.tags,
    storyCaption: frontmatter.storyCaption,
    storyIcon: frontmatter.storyIcon,
    excerpt: frontmatter.description || excerpt || "",
    level: levelTitles.get(trail.get(slug)?.level) ?? null,
  });
  return {
    categorySlug,
    category,
    topics,
    parentCategory: subcategories.has(categorySlug) ? { label: fundamentals, href: slugFor(fundamentals) } : null,
    featured: featured.map(card),
    articles: posts.filter(post => !featuredSlugs.has(post.slug)).map(card),
  };
}

module.exports = { getCategoryArchive };
