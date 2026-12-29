const fs = require("node:fs");
const path = require("node:path");
const yaml = require("js-yaml");
const webScraping = require("./web-scraping");
const chatGPT = require("../services/gpt-completions");
const slugify = require("../utils/slugify");
const { prompts, selectAuthor } = require("./prompts");

const allowedCategories = new Set(["Fundamentos", "Pré-impressão", "Produção gráfica", "Imposição", "Acabamento"]);

function destination(folder, title) {
  const slug = slugify(title);
  if (!slug || slug.length > 180) throw new Error("Título inválido para o nome do artigo.");
  const posts = path.join(folder, "posts");
  const target = path.join(posts, slug + ".md");
  if (fs.existsSync(target) || fs.readdirSync(posts, { recursive: true }).some(file =>
    path.extname(file) === ".md" && slugify(path.basename(file, ".md")) === slug)) {
    throw new Error("Já existe um artigo com esse nome. O original e a pauta foram preservados.");
  }
  return target;
}

async function referenceFor(frontmatter, settings, autoPost) {
  const sources = settings.aiUrlSource || [];
  const urls = autoPost
    ? [sources[Math.floor(Math.random() * sources.length)]?.href]
    : frontmatter.linkAiDraft || [];
  if (!urls.length) return null;
  for (const item of urls) {
    const url = URL.parse(item?.linkUrl || item);
    if (!url || url.protocol !== "https:" || url.username || url.password) {
      throw new Error("Referência editorial indisponível.");
    }
  }
  const reference = await webScraping(urls, autoPost);
  if (!reference?.content) throw new Error("Referência editorial indisponível.");
  return reference;
}

function prepareArticle(frontmatter, author, response) {
  const title = frontmatter.title?.trim() || response.title?.trim();
  const date = frontmatter.date || new Date().toISOString();
  const categories = frontmatter.category ? [frontmatter.category] : response.categories;
  if (!title || !response.body?.trim() || !Number.isFinite(new Date(date).getTime())) {
    throw new Error("Artigo com título, texto ou data inválida.");
  }
  if (!categories?.length || !categories.every(category => allowedCategories.has(category))) {
    throw new Error("Categoria incompatível com o blog.");
  }
  const name = author.frontmatter.title;
  const fields = {
    title,
    author: name,
    authorType: name === "Redação Arte-Final" ? "Organization" : "Person",
    description: response.description,
    categories,
    tags: response.tags,
    date,
    image: frontmatter.image || "/box-5.jpg",
    imageAlt: frontmatter.imageAlt || "",
    faq: response.faq,
    draft: true,
    featuredPost: false,
    layout: "post",
  };
  return { title, text: `---\n${yaml.dump(fields)}---\n\n${response.body.trim()}\n` };
}

async function generatePostContent(folder, draft, settings, autoSettings, authors, apiKey, automatic, debug) {
  const { frontmatter } = draft;
  if (frontmatter.title) destination(folder, frontmatter.title);
  const author = selectAuthor(authors, frontmatter.author, automatic);
  const reference = await referenceFor(frontmatter, autoSettings, automatic);
  const prompt = prompts(settings, draft, author, reference);
  const response = await chatGPT(settings.gptModel, prompt, apiKey, debug);
  const article = prepareArticle(frontmatter, author, response);
  const file = destination(folder, article.title);
  // A criação exclusiva também evita corrida com outro processo. Nunca remover a pauta.
  fs.writeFileSync(file, article.text, { encoding: "utf8", flag: "wx" });
  console.log("Rascunho gerado para revisão:", path.basename(file));
}

module.exports = generatePostContent;
