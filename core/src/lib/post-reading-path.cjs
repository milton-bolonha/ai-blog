const { LEVELS, buildReadingTrail } = require("./reading-trail.cjs");

const levelTitles = Object.fromEntries(LEVELS.map(level => [level.slug, level.title]));

function destination(post) {
  return post ? { slug: post.slug, title: post.title, level: levelTitles[post.level] } : null;
}

function sequenceAt(posts, index) {
  return {
    position: index + 1,
    total: posts.length,
    previous: destination(posts[index - 1]),
    next: destination(posts[index + 1]),
  };
}

function getPostReadingPath(publicPosts, slug) {
  const posts = buildReadingTrail(publicPosts);
  const index = posts.findIndex(post => post.slug === slug);
  if (index < 0) return null;

  const post = posts[index];
  const tutorials = posts.filter(item => item.tutorial);
  const bySlug = new Map(posts.map(item => [item.slug, item]));
  return {
    slug,
    level: levelTitles[post.level],
    trail: sequenceAt(posts, index),
    tutorials: post.tutorial ? sequenceAt(tutorials, tutorials.indexOf(post)) : null,
    resources: post.resources,
    related: post.relatedSlugs.map(other => destination(bySlug.get(other))).filter(Boolean),
  };
}

module.exports = { getPostReadingPath };
