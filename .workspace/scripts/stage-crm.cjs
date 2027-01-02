const fs = require("node:fs");
const path = require("node:path");
const { parse } = require("node-html-parser");
const { assertCrmShell } = require("./crm-seo.cjs");
const { socialIndex } = require("./social-index.cjs");
const { loadPolicy, verifyPublicExport } = require("./verify-public-export.cjs");

// Keep the site's index, robots.txt, sitemap and public contact pages intact.
// Only compiled browser assets can cross from the private package to the site.
const repo = fs.realpathSync(path.join(__dirname, "../.."));
const site = path.join(repo, ".build/cmyk/landing-page/out");
const dist = path.join(repo, "crm/dist");
for (const dir of [site, dist, path.join(dist, "assets")]) {
  if (fs.realpathSync(dir) !== dir) throw new Error("Diretório de publicação inválido.");
}
const page = fs.readFileSync(path.join(dist, "index.html"), "utf8");
assertCrmShell(parse(page));
const files = ["index.html", "marca.svg"];
for (const file of fs.readdirSync(path.join(dist, "assets"))) {
  if (!/^[\w.-]+\.(?:js|css|woff2|svg)$/.test(file)) throw new Error("Artefato inesperado no CRM.");
  files.push("assets/" + file);
}
for (const file of files) {
  const source = path.join(dist, file);
  if (!fs.lstatSync(source).isFile()) throw new Error("Arquivo de publicação inválido.");
  if (!file.endsWith(".woff2") && /mongodb(?:\+srv)?:\/\/|MONGODB_URI|DRAFT_PREVIEW_PASSWORD/i.test(fs.readFileSync(source, "utf8"))) {
    throw new Error("Possível configuração privada no cliente do CRM.");
  }
}

const assets = path.join(site, "_crm");
fs.mkdirSync(assets);
fs.mkdirSync(path.join(assets, "assets"));
for (const file of files.slice(1)) fs.copyFileSync(path.join(dist, file), path.join(assets, file));
for (const route of ["login", "dashboard"]) {
  fs.mkdirSync(path.join(site, route));
  fs.writeFileSync(path.join(site, route, "index.html"), page, { flag: "wx" });
}
const stories = path.join(site, "blog", "amp");
const articles = socialIndex(stories);
if (!articles.length) throw new Error("Nenhum artigo disponível para as artes.");
fs.writeFileSync(path.join(stories, "indice-social.json"), JSON.stringify(articles), {flag: "wx"});
verifyPublicExport(site, loadPolicy());
console.log("Login e dashboard integrados ao site. Exportação pública verificada.");
