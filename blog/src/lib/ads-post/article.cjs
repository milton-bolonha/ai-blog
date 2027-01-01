const path = require("node:path");
const yaml = require("js-yaml");
const { check, line, content } = require("./settings.cjs");
const { readEditorialFiles, markdownToHtml } = require("./host.cjs");
const { key, related } = require("./selection.cjs");
const {
  blogPath, coverPath, categories, author, authorType, reservedSlugs, relatedReading, articleFooter,
} = require("./profile.cjs");

function catalog(now) {
  const known = [];
  for (const [folder, type] of [["posts", "post"], ["pages", "page"]]) {
    for (const entry of readEditorialFiles(path.join(content, folder), type)) {
      const { title, tags, adsRequest } = entry.frontmatter;
      known.push({ title, tags, slug: entry.slug, adsRequest,
        available: type === "post" && !entry.draftMode && new Date(entry.date) <= now });
    }
  }
  return known;
}

// Só a aplicação cria links. O modelo fornece campos de texto simples.
function prose(value, max = 900, min = 1) {
  const text = line(value, max);
  check(text.length >= min && !/[\[\]\x60]|^(?:#|---|!\[)|(?:javascript|data|file):/i.test(text),
    "Texto inválido na resposta editorial.");
  return text;
}

function draft({ winner, article, inventory, date, requestId, cover, market, language, publish = false }) {
  const { title, slug } = winner;
  check(slug && slug.length <= 140 && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) &&
    !reservedSlugs.includes(slug) &&
    !categories.map(key).includes(key(title)) && !inventory.some(p => p.slug === slug), "Slug reservado ou em uso.");
  const { category, tags, sections, faq } = article;
  check(categories.includes(category) && Array.isArray(tags) && tags.length >= 1 && tags.length <= 6 &&
    Array.isArray(sections) && sections.length >= 2 && sections.length <= 7 &&
    Array.isArray(faq) && faq.length > 0 && faq.length <= 4, "Artigo incompleto ou categoria desconhecida.");
  const { image, alt } = cover;
  check(image === coverPath + slug + ".jpg", "Imagem editorial inválida.");
  const meta = {
    title: line(title, 140), description: prose(article.description, 200, 40), date: date.toISOString(),
    author, authorType, categories: [category],
    tags: [...new Set(tags.map(t => prose(t, 55)))], layout: "post", image, imageAlt: prose(alt, 240),
    featuredPost: false, draft: !publish, adsMarket: market, adsLanguage: language,
    faq: faq.map(f => ({ question: prose(f.question, 220, 8), answer: prose(f.answer, 700, 15) })),
    ...(requestId ? { adsRequest: requestId } : {}),
  };
  const paragraphs = [prose(article.intro, 850, 50)];
  for (const section of sections) {
    check(Array.isArray(section.paragraphs) && section.paragraphs.length && section.paragraphs.length < 7,
      "Seção vazia ou extensa demais.");
    paragraphs.push("## " + prose(section.heading, 110, 5), ...section.paragraphs.map(p => prose(p, 1100, 16)));
  }
  const reading = relatedReading[language.split("-")[0]];
  if (reading) {
    const links = inventory.filter(p => p.available && /^[a-z0-9-]+$/.test(p.slug) &&
      related(title, [p.title, ...(p.tags || [])].join(" "))).slice(0, 2)
      .map(p => "[" + prose(p.title, 200) + "](" + blogPath + p.slug + "/)");
    if (links.length) paragraphs.push(reading(links));
  }
  const footer = articleFooter(key(title), language);
  if (footer) paragraphs.push(footer);
  const body = paragraphs.join("\n\n");
  check(body.length >= 500 && markdownToHtml(body).includes("<h2"), "Conteúdo incompleto.");
  return "---\n" + yaml.dump(meta, { lineWidth: -1, noRefs: true }) + "---\n\n" + body + "\n";
}

module.exports = { categories, catalog, draft };
