// Exportação local por lista explícita. Nunca espelhar a raiz ou content/settings.
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "../..");
const lib = "blog/src/lib/";
const engine = lib + "ads-post/";
const modules = [
  "article", "check", "cli", "cover", "host", "index", "local-entry", "meta-library", "metrics",
  "public-ads", "public-research", "results", "selection", "settings", "source-catalog", "source-records",
  "sources-import", "sources", "usage", "writers",
];
const helpers = [
  "post-region.cjs", "prompt-digestion/utils/slugify.js", "read-editorial-files.mjs",
  "parse-frontmatter.mjs", "markdownToHtml.mjs", "reWriteCloudinary.mjs",
];
const files = [
  ...modules.map(name => engine + name + ".cjs"), ...helpers.map(file => lib + file),
  "blog/tests/ads-sources.test.cjs", "blog/tests/ads-settings.test.cjs", "blog/tests/ads-get.test.cjs",
];

function manifest() {
  const { packages } = require("../../package-lock.json");
  const names = [
    "gray-matter", "he", "js-yaml", "luxon", "node-html-parser", "sanitize-html", "sharp", "unified", "unist-util-visit",
    "rehype-autolink-headings", "rehype-external-links", "rehype-raw", "rehype-sanitize", "rehype-slug",
    "rehype-stringify", "remark-autolink-headings", "remark-parse", "remark-rehype", "remark-supersub",
  ];
  const dependencies = Object.fromEntries(names.map(name => [name, packages["node_modules/" + name].version]));
  const { scripts } = require("../../package.json");
  return {
    name: "ads-post", private: true, engines: { node: ">=26.15.1" },
    scripts: { "ads:post": scripts["ads:post"], "ads:titulos": scripts["ads:titulos"], "ads:check": scripts["ads:check"],
      "ads:noticias": scripts["ads:noticias"],
      "test:ads": "node --test blog/tests/ads-*.test.cjs" },
    dependencies,
  };
}

function starter() {
  const { sources } = require(path.join(root, engine, "source-catalog.cjs"));
  return {
    enabled: false, manualEnabled: false, scheduleEnabled: false, autoPublish: false, publishEnabled: false,
    timezone: "America/Sao_Paulo", frequency: "weekly", weekday: "monday", time: "08:17",
    intervalDays: 3, intervalStart: "", mode: "auto", theme: "", title: "", market: "BR", language: "pt-BR",
    maxThemes: 1, maxCandidates: 3, maxDraftsPerRun: 1, maxDaily: 1, maxMonthly: 4, output: "draft",
    themes: ["Defina o primeiro tema do projeto"],
    sources: Object.fromEntries(sources.map(name => [name, true])),
  };
}

function makeKit() {
  const build = path.join(root, ".build");
  fs.mkdirSync(build, { recursive: true });
  if (fs.realpathSync(build) !== path.join(fs.realpathSync(root), ".build")) throw new Error("Destino de build inválido.");
  const folder = fs.mkdtempSync(path.join(build, "ads-kit-"));
  const realRoot = fs.realpathSync(root);
  const write = (name, content) => {
    const target = path.join(folder, name);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, content, { flag: "wx" });
  };
  const json = (name, value) => write(name, JSON.stringify(value, null, 2) + "\n");
  const copy = (source, destination = source) => {
    const file = path.join(root, source);
    if (!fs.lstatSync(file).isFile() || fs.realpathSync(file) !== path.join(realRoot, source)) {
      throw new Error("A origem precisa ser um arquivo do projeto.");
    }
    write(destination, fs.readFileSync(file));
  };
  for (const file of files) copy(file);
  copy(".workspace/scripts/ads-profile-template.cjs", engine + "profile.cjs");
  for (const directory of ["content/posts", "content/pages", "assets"]) write(directory + "/.gitkeep", "");
  json("content/settings/adsPost.json", starter());
  json("content/settings/business.json", { siteUrl: "", brandName: "", brandDescription: "", brandKeywords: [] });
  json("content/settings/ai.json", { gptModel: "", body: "" });
  json("package.json", manifest());
  write(".gitignore", ".build/\nnode_modules/\n.env*\n");
  write("README.md", [
    "# Ads Post", "", "## Sumário", "", "- [Preparar](#preparar)", "- [Usar](#usar)", "",
    "## Preparar", "",
    "Use Node 26.15.1. Em projeto existente, mescle scripts e dependências. Preserve os cadastros do destino.",
    "Em pasta nova, rode `npm install` e `npm run test:ads`. O kit começa desativado.",
    "Preencha business.json, ai.json e adsPost.json em content/settings. Troque o tema e ajuste os limites.",
    "Em business.json, informe em siteUrl a origem HTTPS da edição sem barra final para identificar as pesquisas.",
    "Em blog/src/lib/ads-post/profile.cjs, defina terms, categories, author e o texto alternativo da capa.",
    "Forneça assets/ads-cover.png do negócio. Adapte host.cjs se os caminhos ou o leitor de Markdown forem diferentes.",
    "Rode npm run ads:check. Confirme que o acervo lido é o do destino.", "",
    "## Usar", "",
    "Para geração local, habilite enabled e manualEnabled em adsPost.json. Mantenha a agenda desligada.",
    "Comece com npm run ads:post -- --search \"seu tema\" --sem-ia para consultar sem gerar artigo. Sem integração, o GET do Ad Repository consulta uma página pública por rodada.",
    "Se a IA falhar, confira relatorio.json e resultados.txt na pasta da rodada local. A reserva de IA é mantida.",
    "A seleção vazia habilita todas as fontes. As exclusões da rodada prevalecem. Notícias permanecem separadas.",
    "META_AD_LIBRARY_TOKEN e ADS_PROVIDER_URL são opcionais para consultas autorizadas. O GET público não habilita publicação remota.",
    "Com CHATGPT_API_KEY, a IA pode gerar cobrança. npm run ads:titulos avalia títulos. npm run ads:post inclui o artigo no acervo local com capa. Para manter só a cópia em .build/ads/, use npm run ads:post -- --rascunho.",
    "O kit não instala automações, publicação, CMS ou portais de notícias.",
    "A consulta separada npm run ads:noticias exige configurar press no perfil e habilitar sources.portais.", "",
  ].join("\n"));
  return folder;
}

if (require.main === module) console.log("Ads Post · kit local criado em " + path.relative(root, makeKit()));
module.exports = { makeKit };
