const fs = require("node:fs");
const path = require("node:path");
const { directory, save } = require("./editorial-output.cjs");
const { isPublicArticle } = require("./public-article.cjs");
const { readMDFiles } = require("../../blog/src/lib/read-editorial-files.mjs");
const { buildReadingTrail } = require("../../blog/src/lib/reading-trail.cjs");
const { campaign, newsletter, socialCopy } = require("./multicanal-editorial.cjs");

const root = path.resolve(__dirname, "../..");
const reserved = /^(?:con|prn|aux|nul|com\d|lpt\d|admin|trilha|tutoriais|workshop|draft|amp|posts|page)$/i;

function checkSlug(slug) {
  if (typeof slug !== "string" || !/^[\p{L}\p{N}]+(?:[-_][\p{L}\p{N}]+)*$/u.test(slug) || reserved.test(slug)) {
    throw new Error("Informe o slug do artigo, sem URL, caminho ou extensão.");
  }
}

function publicArticles(posts, slug, now) {
  const entries = [];
  const seen = new Set();
  for (const post of posts) {
    if (slug !== undefined && post.slug !== slug) continue;
    if (!isPublicArticle(post, now)) continue;
    checkSlug(post.slug);
    const key = post.slug.normalize("NFC").toLowerCase();
    if (seen.has(key)) throw new Error("Dois artigos usam o mesmo slug. Revise o acervo.");
    seen.add(key);
    entries.push(post);
  }
  if (slug !== undefined && !entries.length) throw new Error("Artigo público não encontrado.");
  return entries.sort((a, b) => a.slug.localeCompare(b.slug, "pt-BR"));
}

function generate({ slug, project = root, now = Date.now() } = {}) {
  if (slug !== undefined) checkSlug(slug);
  const content = path.join(project, "content");
  const business = JSON.parse(fs.readFileSync(path.join(content, "settings/business.json"), "utf8"));
  const site = new URL(business.siteUrl);
  if (site.protocol !== "https:" || site.origin !== business.siteUrl || !business.brandName?.trim()) {
    throw new Error("Confira a marca e a origem HTTPS em content/settings/business.json.");
  }
  const posts = publicArticles(readMDFiles(path.join(content, "posts"), "post"), slug, now);
  const trail = new Map(buildReadingTrail(posts).map(item => [item.slug, item]));
  const folder = directory(directory(project, ".build"), "multicanal");
  const articles = [];
  for (const post of posts) {
    const issue = campaign(post, business, trail.get(post.slug));
    const { html, text } = newsletter(issue);
    const output = directory(folder, post.slug);
    save(output, "newsletter.html", html);
    save(output, "newsletter.txt", text);
    save(output, "canais.json", issue);
    save(output, "canais.md", socialCopy(issue));
    articles.push({ slug: post.slug, title: issue.title, url: issue.url });
  }
  save(folder, "rodada.json", { site: site.origin, generatedAt: new Date(now).toISOString(), articles });
  return { folder, articles };
}

function main(args) {
  if (args.length > 1) throw new Error("Escolha um slug por vez ou omita-o para gerar todo o acervo.");
  if (args[0] === "--help" || args[0] === "-h") {
    return console.log("npm run multicanal [-- slug] · prepara newsletter e redes sociais locais, sem envio.");
  }
  const { articles, folder } = generate({ slug: args[0] });
  console.log("Multicanal · " + articles.length + " artigo(s) · arquivos para revisão, sem publicação ou envio.");
  console.log(path.relative(root, path.join(folder, args[0] || "", args[0] ? "canais.md" : "rodada.json")));
}

if (require.main === module) {
  try { main(process.argv.slice(2)); }
  catch (error) {
    console.error(error.name === "Error" && !error.code ? error.message : "Confira o cadastro, os artigos e a pasta de saída.");
    process.exitCode = 1;
  }
}

module.exports = { generate, publicArticles };
