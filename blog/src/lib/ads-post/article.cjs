const path = require("node:path");
const yaml = require("js-yaml");
const { check, line, content } = require("./settings.cjs");
const { readMDFiles } = require("../read-editorial-files.mjs");
const { key, related } = require("./selection.cjs");
const { renderEditorialHtml } = require("../markdownToHtml.mjs");

const categories = ["Fundamentos", "Pré-impressão", "Produção gráfica", "Acabamento", "Imposição"];

function catalog(now) {
  const known = [];
  for (const [folder, type] of [["posts", "post"], ["pages", "page"]]) {
    for (const entry of readMDFiles(path.join(content, folder), type)) {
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
    !["admin", "trilha", "tutoriais", "workshop", "draft", "amp", "posts", "page"].includes(slug) &&
    !categories.map(key).includes(key(title)) && !inventory.some(p => p.slug === slug), "Slug reservado ou em uso.");
  const { category, tags, sections, faq } = article;
  check(categories.includes(category) && Array.isArray(tags) && tags.length >= 1 && tags.length <= 6 &&
    Array.isArray(sections) && sections.length >= 2 && sections.length <= 7 &&
    Array.isArray(faq) && faq.length > 0 && faq.length <= 4, "Artigo incompleto ou categoria desconhecida.");
  const { image, alt } = cover;
  check(image === "/blog/posts/capas/" + slug + ".jpg", "Imagem editorial inválida.");
  const meta = {
    title: line(title, 140), description: prose(article.description, 200, 40), date: date.toISOString(),
    author: "Redação Arte-Final", authorType: "Organization", categories: [category],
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
  const links = language.startsWith("pt-") ? inventory.filter(p => p.available && /^[a-z0-9-]+$/.test(p.slug) &&
    related(title, [p.title, ...(p.tags || [])].join(" "))).slice(0, 2) : [];
  if (links.length) paragraphs.push("Continue a leitura com " + links.map(p =>
    "[" + prose(p.title, 200) + "](/blog/" + p.slug + "/)").join(" e ") + ".");
  const workshop = /livro|lombada|capa dura|encadernacao/.test(key(title))
    ? "[workshop de capa dura](/blog/workshop/capa-dura/)"
    : "[workshop de fechamento de PDF](/blog/workshop/)";
  if (language.startsWith("pt-")) paragraphs.push("Para praticar, faça o " + workshop + " da escola.");
  else if (language.startsWith("en-")) paragraphs.push("[Practice with the school’s PDF workshop in Portuguese](/blog/workshop/).");
  else paragraphs.push("[Practica con el taller de PDF de la escuela en portugués](/blog/workshop/).");
  const body = paragraphs.join("\n\n");
  check(body.length >= 500 && renderEditorialHtml(body).includes("<h2"), "Conteúdo incompleto.");
  return "---\n" + yaml.dump(meta, { lineWidth: -1, noRefs: true }) + "---\n\n" + body + "\n";
}

module.exports = { categories, catalog, draft };
