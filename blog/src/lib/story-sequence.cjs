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

// A primeira tag costuma ser o assunto geral. Se a legenda já apareceu nesta
// faixa, prefira uma tag específica que diferencie a leitura da anterior.
function createStoryThumbnail() {
  const topics = new Set();
  const captions = new Set();
  const normalize = text => text.trim().toLocaleLowerCase("pt-BR");
  return meta => {
    const tags = Array.isArray(meta.tags) ? meta.tags.filter(tag => typeof tag === "string" && tag.trim()) : [];
    const explicit = String(meta.storyCaption || "").trim();
    let text = explicit || tags[0] || meta.title || "";
    if (!explicit && captions.has(normalize(text))) {
      text = tags.find(tag => !topics.has(normalize(tag)) && !captions.has(normalize(tag))) || meta.title || text;
    }
    tags.forEach(tag => topics.add(normalize(tag)));
    captions.add(normalize(text));
    text = text.trim();
    return { caption: text.charAt(0).toLocaleUpperCase("pt-BR") + text.slice(1), icon: meta.storyIcon || null };
  };
}

function homeStories(publicPosts, sections) {
  const thumbnail = createStoryThumbnail();
  return latestStories(publicPosts, Object.values(sections).flat())
    .filter(post => post.frontmatter.categories?.length)
    .slice(0, STORY_LIMIT).map(({ slug, frontmatter: meta }) => ({
      slug, title: meta.storyTitle || meta.title, image: postImagePath(meta.image), ...thumbnail(meta),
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
  const thumbnail = createStoryThumbnail();
  return {
    ...archive,
    featured: entries.slice(0, leadCount).map(({ slug, title, image, level, excerpt }) => ({ slug, title, image, level, excerpt })),
    stories: rest.slice(0, STORY_LIMIT).map(post => ({
      slug: post.slug, title: post.title, image: post.image, ...thumbnail(post),
    })),
    articles: rest.map(({ slug, title, image, level }) => ({ slug, title, image, level })),
  };
}

module.exports = { STORY_LIMIT, storyPosts, latestStories, homeStories, categoryStories };
