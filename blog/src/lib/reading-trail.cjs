const { levels, resources } = require("../../../content/trilha-arte-final.json");

const LEVELS = levels.map(({ slug, title, description }) => ({ slug, title, description }));

// Callers supply the public post collection so scheduling and draft rules stay
// with the publishing pipeline. Unlisted articles remain available in the blog.
function buildReadingTrail(publicPosts) {
  const postsBySlug = new Map(publicPosts.map(post => [post.slug, post]));
  const trail = [];
  for (const level of levels) {
    for (const entry of level.posts) {
      const post = postsBySlug.get(entry.slug);
      if (!post) continue;
      const { title, description } = post.frontmatter ?? post;
      trail.push({
        slug: entry.slug,
        title,
        description,
        level: level.slug,
        position: trail.length + 1,
        tutorial: entry.tutorial === true,
        resources: (entry.resources ?? []).map(key => resources[key]),
        relatedSlugs: entry.related.filter(slug => postsBySlug.has(slug)),
      });
    }
  }
  return trail;
}

module.exports = { LEVELS, buildReadingTrail };
