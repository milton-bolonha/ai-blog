const { getArchiveLabels } = require("./category-groups.cjs");

// Reserve each article once. The story shelf excludes all three sections.
function buildBlogHome(publicPosts, popularCategory, homeCategory) {
  const available = new Map();
  for (const { slug, frontmatter, firstParagraph } of publicPosts) {
    const { title, categories, description, image, featuredPost } = frontmatter;
    if (!categories?.length || categories[0] === "Hide" || available.has(slug)) continue;
    available.set(slug, {
      slug,
      frontmatter: {
        title, categories, description: description || firstParagraph || "",
        featuredPost: Boolean(featuredPost), image: image || null,
      },
    });
  }

  function take(limit, matches) {
    const result = [];
    for (const [slug, post] of available) {
      if (!matches(post.frontmatter)) continue;
      result.push(post);
      available.delete(slug);
      if (result.length === limit) break;
    }
    return result;
  }

  const inCategory = label => post => getArchiveLabels(post.categories).includes(label);
  const featured = take(4, post => post.featuredPost);
  if (!featured.length) featured.push(...take(1, () => true));
  const covers = new Set();
  for (const { frontmatter } of featured) {
    if (covers.has(frontmatter.image)) frontmatter.image = null;
    else covers.add(frontmatter.image);
  }
  const popular = take(4, inCategory(popularCategory));
  const selected = take(6, inCategory(homeCategory));
  return { featured, popular, selected };
}

module.exports = { buildBlogHome };
