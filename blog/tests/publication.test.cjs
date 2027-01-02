const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { loadPolicy, removePrivateExportFiles, verifyPublicExport } = require("../../.workspace/scripts/verify-public-export.cjs");


if (!process.features.typescript) require("tsx/cjs");
const { buildPublicPostIndex } = require("../../landing-page/src/lib/posts.ts");

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "editorial-test-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const write = (name, content) => {
    const file = path.join(root, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, content);
  };
  const article = (visibility, body) =>
    "---\ntitle: Matéria\nauthor: Escola\ndate: 2020-05-05\n" + visibility + "\n---\n" + body;
  write("content/posts/interno.md", article("draft: true", "Este marcador pertence exclusivamente ao texto do rascunho."));
  write("content/pages/futura.md", "---\ndate: 2099-05-05\n---\nEsta publicação agendada só deve aparecer na data editorial.");
  write("landing-page/content/posts/membros.md", article("public: false\npublished: true", "O corpo desse material pertence somente aos membros da escola."));
  write("landing-page/content/posts/edicao.md", article("public: true\npublished: false", "Este item em edição ainda não faz parte do catálogo público."));
  write("landing-page/content/posts/aberto.md", article("public: true\npublished: true\neditorNote: Marcador interno", "O corpo público está disponível na página de detalhe."));
  write("out/index.html", "<title>Escola</title>");
  return { root, write, directory: path.join(root, "out") };
}

test("índice público omite corpo e campos internos das listas e exclui itens restritos dos detalhes", (t) => {
  const { root } = fixture(t);
  const index = buildPublicPostIndex(path.join(root, "landing-page/content/posts"));
  assert.deepEqual(index.summaries.map(post => post.slug), ["aberto"]);
  assert.ok(!Object.hasOwn(index.summaries[0], "content"));
  assert.ok(!Object.hasOwn(index.summaries[0], "editorNote"));
  assert.match(index.bySlug.get("aberto").content, /corpo público/);
  assert.ok(!index.bySlug.has("membros"));
  assert.ok(!index.bySlug.has("edicao"));
});

test("export limpo passa e regressões de rota, dados Next e texto embutido no JS falham", (t) => {
  const { root, write, directory } = fixture(t);
  const policy = loadPolicy(root);
  assert.equal(verifyPublicExport(directory, policy), 1);
  write("out/interno/index.html", "<title>Uma rota independente da landing</title>");
  assert.doesNotThrow(() => verifyPublicExport(directory, policy));
  assert.throws(() => verifyPublicExport(directory, policy, true));
  fs.unlinkSync(path.join(directory, "interno/index.html"));
  for (const [name, body] of [
    ["blog/draft/interno/index.html", "<title>Restrito</title>"],
    ["blog/draft/amostra.png", "imagem"],
    ["_next/data/id/catalogo/membros.json", "{}"],
    ["blog/amp/futura.stories.amp.html", "<title>Prévia</title>"],
    ["blog/amp/interno.stories.json", "{}"],
    ["blog/social/futura.png", "imagem"],
    ["blog/social/interno-vertical.png", "imagem"],
    ["blog/cache/prompts.json", "[]"],
    ["blog/.workspace/scripts/guia.cjs", "interno"],
    ["blog/docs/update.md", "interno"],
    ["llms.txt", "[Rascunho](/blog/amp/interno.stories.json)"],
    ["blog/stories-sitemap.xml", "<url><image:image><image:loc>https://example.org/blog/social/futura-vertical.png</image:loc></image:image></url>"],
    ["rss-feed.xml", "<rss><item><link>https://example.org/blog/interno</link></item></rss>"],
    ["_next/static/chunks/app.js", JSON.stringify("Este marcador pertence exclusivamente ao texto do rascunho.")],
  ]) {
    write("out/" + name, body);
    assert.throws(() => verifyPublicExport(directory, policy));
    fs.unlinkSync(path.join(directory, name));
  }
});

test("o export isolado do blog também protege cartões e Stories, inclusive slugs com acentos", t => {
  const { root, write, directory } = fixture(t);
  write("content/posts/edição.md", "---\npublic: false\n---\nRestrito");
  const policy = loadPolicy(root);
  write("out/amp/publico.stories.json", "{}");
  write("out/social/publico-vertical.png", "imagem");
  write("out/social/interno-publico.png", "imagem");
  assert.equal(verifyPublicExport(directory, policy, true), 2);
  for (const file of ["social/interno.png", "social/edição-vertical.png", "amp/edi%C3%A7%C3%A3o.stories.json"]) {
    write("out/" + file, "");
    assert.throws(() => verifyPublicExport(directory, policy, true), /rota reservada/);
    fs.unlinkSync(path.join(directory, file));
  }
});

test("arquivos de ambiente são removidos apenas do export novo e cópias remanescentes bloqueiam a publicação", t => {
  const { root, write, directory } = fixture(t);
  const policy = loadPolicy(root);
  for (const name of [".env", "games/pixel/.env", "games/pixel/.ENV.production.local", "blog/.env.example"]) {
    write("public/" + name, "entrada de teste");
    write("referencia/out/" + name, "referência de teste");
    write("out/" + name, "cópia de teste");
    assert.throws(() => verifyPublicExport(directory, policy), /arquivo de ambiente/);
    removePrivateExportFiles(root);
    assert.equal(fs.existsSync(path.join(directory, name)), false);
    assert.equal(fs.existsSync(path.join(root, "public", name)), true);
    assert.equal(fs.existsSync(path.join(root, "referencia/out", name)), true);
  }
  write("out/games/pixel/.environment", "asset de teste");
  removePrivateExportFiles(root);
  assert.equal(fs.existsSync(path.join(directory, "games/pixel/.environment")), true);
  assert.equal(verifyPublicExport(directory, policy), 1);
});

test("os registros de atualização não podem sair no site, mesmo copiados fora da pasta interna", t => {
  const { root, write, directory } = fixture(t);
  const policy = loadPolicy(root);
  for (const file of [".workspace/updates/cmyk/mudanca.json", "blog/privado.LOG", "update-01-2027.md", "blog/update-cmyk-historico.md"]) {
    write("out/" + file, "interno");
    assert.throws(() => verifyPublicExport(directory, policy), /instruções internas/);
    fs.unlinkSync(path.join(directory, file));
  }
  assert.equal(verifyPublicExport(directory, policy), 1);
});

test("instruções de módulos ficam nas fontes e a página continua disponível no export", t => {
  const { root, write, directory } = fixture(t);
  const policy = loadPolicy(root);
  const note = "modules/demonstracao/instrucoes.md";
  write("public/" + note, "fonte");
  write("out/" + note, "instruções");
  write("out/modules/demonstracao/index.html", "página");
  assert.throws(() => verifyPublicExport(directory, policy), /instruções internas/);
  removePrivateExportFiles(root);
  assert.equal(fs.existsSync(path.join(directory, note)), false);
  assert.equal(fs.readFileSync(path.join(root, "public", note), "utf8"), "fonte");
  assert.equal(verifyPublicExport(directory, policy), 2);
});

test("aliases de feeds e robots usam somente o blog atual e preservam os demais arquivos", (t) => {
  const { refreshBlogAliases } = require("../../.workspace/scripts/refresh-blog-aliases.cjs");
  const { write, directory } = fixture(t);
  write("out/blog/rss-feed.xml", "<rss>escola</rss>");
  write("out/blog/robots.txt", "Sitemap: /blog/sitemaps.xml");
  write("out/helpers/rss-feed.xml", "antigo");
  write("out/helpers/robots.txt", "antigo");
  write("out/helpers/atom-feed.xml", "removido do blog");
  write("out/helpers/asset.txt", "preservar");
  refreshBlogAliases(directory);
  refreshBlogAliases(directory);
  const readAlias = name => fs.readFileSync(path.join(directory, "helpers", name), "utf8");
  assert.equal(readAlias("rss-feed.xml"), "<rss>escola</rss>");
  assert.equal(readAlias("robots.txt"), "Sitemap: /blog/sitemaps.xml");
  assert.equal(readAlias("asset.txt"), "preservar");
  assert.equal(fs.existsSync(path.join(directory, "helpers/atom-feed.xml")), false);
});

test("a cópia do blog remove a história despublicada e mantém assets próprios do destino", async (t) => {
  const { syncPublicFiles } = require("../src/lib/prompt-digestion/lib/syncPublic");
  const { root, write } = fixture(t);
  const source = path.join(root, "input"), target = path.join(root, "target");
  write("input/amp/primeira.stories.amp.html", "Primeira edição");
  write("target/amp/icone.svg", "<svg/>");
  await syncPublicFiles(source, target);
  fs.unlinkSync(path.join(source, "amp/primeira.stories.amp.html"));
  write("input/amp/segunda.stories.amp.html", "Segunda edição");
  await syncPublicFiles(source, target);
  assert.deepEqual(fs.readdirSync(path.join(target, "amp")).sort(), ["icone.svg", "segunda.stories.amp.html"]);
});

test("a entrada antiga de feeds usa os mesmos escritores e preserva mídias no AMP", async t => {
  const writers = require("../src/lib/build-lib/feed");
  const { root, write } = fixture(t);
  const input = path.join(root, "content");
  const save = (file, value) => write("content/" + file, JSON.stringify(value));
  save("settings/general.json", { siteUrl: "https://example.org/blog", i18n: "pt" });
  save("settings/business.json", { brandName: "Escola", brandEmail: "e@example.org", brandDescription: "Conteúdo" });
  save("settings/logos.json", { favicon: "/logo.png", cardLogo: "/logo.png", postAuthorLogo: "/logo.png" });
  const post = { slug: "teste", date: "2020-01-01", frontmatter: { title: "Matéria" }, content: "Texto <script>textoInterno()</script>" };
  save("cache/postsDatas.json", [post]);
  save("cache/allPagesData.json", { allPages: [] });
  save("cache/allPostsData.json", { categories: [] });
  write("content/public/amp/icone.png", "manter");
  write("content/public/amp/antiga.stories.amp.html", "despublicada");
  await writers.writeAtom(input);
  await writers.writeRSS(input);
  await writers.writeAmpStories(input);
  for (const name of ["rss-feed.xml", "atom-feed.xml"]) {
    const feed = fs.readFileSync(path.join(input, "public", name), "utf8");
    assert.match(feed, /example\.org\/blog\/teste/);
    assert.doesNotMatch(feed, /textoInterno/);
  }
  assert.deepEqual(fs.readdirSync(path.join(input, "public/amp")).sort(), ["icone.png", "teste.stories.amp.html", "teste.stories.json"]);
});
