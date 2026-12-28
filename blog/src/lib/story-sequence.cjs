const { buildReadingTrail } = require("./reading-trail.cjs");
const { postImagePath } = require("./post-image.cjs");

const STORY_LIMIT = 20;

// A mesma lista alimenta os dois leitores e o sitemap, inclusive em uma geração avulsa.
function storyPosts(posts, excluded = []) {
  const seen = new Set(excluded.map(post => post.slug));
  const now = Date.now();
  return posts.filter(({ slug, date, frontmatter: meta, draftMode }) => {
    const published = date ?? meta.date;
    if (published != null && !(new Date(published).getTime() <= now)) return false;
    if (seen.has(slug) || draftMode || meta.draft || meta.public === false ||
        meta.published === false || meta.categories?.[0] === "Hide") return false;
    seen.add(slug);
    return true;
  });
}

// Quando as datas coincidem, a ordem da trilha dá sequência à leitura.
function latestStories(posts, excluded = []) {
  const available = storyPosts(posts, excluded);
  const trail = new Map(buildReadingTrail(available).map(post => [post.slug, post.position]));
  const rank = post => trail.get(post.slug) ?? Infinity;
  const time = post => Date.parse(post.date || post.frontmatter.date) || 0;
  return available.sort((a, b) => time(b) - time(a) || rank(a) - rank(b) || a.slug.localeCompare(b.slug, "pt-BR"));
}

function storyThumbnail(meta) {
  const tag = Array.isArray(meta.tags) ? meta.tags[0] : "";
  const text = String(meta.storyCaption || tag || "").trim();
  return {
    caption: text.charAt(0).toLocaleUpperCase("pt-BR") + text.slice(1),
    icon: meta.storyIcon || null,
  };
}

function homeStories(publicPosts, sections) {
  return latestStories(publicPosts, Object.values(sections).flat())
    .filter(post => post.frontmatter.categories?.length)
    .slice(0, STORY_LIMIT).map(({ slug, frontmatter: meta }) => ({
      slug, title: meta.storyTitle || meta.title, image: postImagePath(meta.image), ...storyThumbnail(meta),
    }));
}

// Stories são uma leitura alternativa. O limite da faixa nunca reduz o índice
// de artigos e não altera a ordem dos títulos na página da categoria.
function categoryStories({ featured, articles, ...archive }) {
  const unique = new Map();
  for (const post of [...featured, ...articles]) {
    if (!unique.has(post.slug)) unique.set(post.slug, post);
  }
  const entries = [...unique.values()];
  const leadCount = entries.length < 5 ? 1 : new Set(featured.map(post => post.slug)).size;
  const rest = entries.slice(leadCount);
  return {
    ...archive,
    featured: entries.slice(0, leadCount),
    stories: rest.slice(0, STORY_LIMIT).map(({ slug, title, image, caption = "", icon = null }) => ({ slug, title, image, caption, icon })),
    articles: rest.map(({ slug, title, image, level }) => ({ slug, title, image, level })),
  };
}

module.exports = { STORY_LIMIT, storyPosts, latestStories, homeStories, categoryStories, storyThumbnail };
