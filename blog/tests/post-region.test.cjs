const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { parse } = require("node-html-parser");
const { getBlogSeo } = require("../src/lib/blog-seo.cjs");
const { generateAmpStories } = require("../src/lib/prompt-digestion/lib/ampStory");
const { finalPipe } = require("../src/lib/prompt-digestion/digest-pipeline");
const { adsCoverFile } = require("../src/lib/post-image.cjs");

const post = {
  slug: "preflight", topology: "post", title: "Preflight de un PDF", description: "Revisión de archivos",
  adsLanguage: "es-MX", adsMarket: "MX", image: "/blog/posts/capas/preflight.jpg",
  faq: [{ question: "¿Qué revisar?", answer: "El tamaño final y el sangrado." }],
};

test("A página e o AMP preservam a região da publicação sem alterar a escola", async () => {
  const seo = getBlogSeo(post);
  assert.equal(seo.locale, "es_MX");
  assert.equal(seo.article.inLanguage, "es-MX");
  assert.equal(seo.faqPage.inLanguage, "es-MX");
  assert.equal(seo.faqPage.name, "Preguntas frecuentes");
  assert.equal(seo.website.inLanguage, "pt-BR");
  assert.deepEqual(seo.article.audience.geographicArea, { "@type": "Country", name: "México", identifier: "MX" });
  const [story] = await generateAmpStories([], [{ slug: post.slug, frontmatter: post, date: "2021-01-01" }],
    "https://example.invalid/blog", "/logo.png", "Escola");
  const doc = parse(story.ampAssembleContent);
  const article = JSON.parse(doc.querySelector('script[type="application/ld+json"]').text);
  assert.equal(doc.querySelector("html").getAttribute("lang"), "es-MX");
  assert.equal(doc.querySelector('meta[property="og:locale"]').getAttribute("content"), "es_MX");
  assert.equal(article.inLanguage, "es-MX");
  assert.deepEqual(article.audience, seo.article.audience);
  assert.equal(story.reader.pages[0].image, post.image);
  assert.equal(story.reader.pages.at(-1).title, "Guía completa");
  assert.equal(doc.querySelector("amp-story-page-outlink a").text, "Leer el artículo completo");
});

test("Dados regionais incompletos ou inválidos não criam público nem alteram o idioma padrão", () => {
  for (const props of [{ adsMarket: undefined }, { adsMarket: "BR" }, { adsMarket: "EU", adsLanguage: "en-EU" },
    { adsLanguage: 'es-MX" lang="en' }, { adsLanguage: null }]) {
    const seo = getBlogSeo({ ...post, ...props });
    assert.equal(seo.locale, "pt_BR");
    assert.equal(seo.article.inLanguage, "pt-BR");
    assert.equal(seo.article.audience, undefined);
  }
  const en = getBlogSeo({ ...post, adsMarket: "GB", adsLanguage: "en-GB" });
  assert.equal(en.locale, "en_GB");
  assert.equal(en.article.audience.geographicArea.name, "United Kingdom");
  assert.equal(getBlogSeo({ ...post, topology: "category" }).locale, "pt_BR");
});

test("A sincronização inclui somente as capas dos posts ativos e retira as despublicadas", async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ads-image-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const source = path.join(dir, "content");
  const target = path.join(dir, "public");
  const folder = path.join("posts", "capas");
  fs.mkdirSync(path.join(source, folder), { recursive: true });
  for (const file of ["preflight.jpg", "rascunho.jpg", "privado.txt"]) {
    fs.writeFileSync(path.join(source, folder, file), "arte");
  }
  fs.writeFileSync(path.join(source, "posts", "manual.jpg"), "arte");
  assert.equal(adsCoverFile(post.image), "preflight.jpg");
  assert.equal(adsCoverFile("/blog/posts/capas/../privado.jpg"), undefined);
  await finalPipe({ syncPublicFolder: true }, source, target, [{ frontmatter: post }]);
  assert.deepEqual(fs.readdirSync(path.join(target, folder)), ["preflight.jpg"]);
  await finalPipe({ syncPublicFolder: true }, source, target, []);
  assert.deepEqual(fs.readdirSync(path.join(target, folder)), []);
  assert.ok(fs.existsSync(path.join(target, "posts", "manual.jpg")));
  assert.ok(fs.existsSync(path.join(source, folder, "preflight.jpg")));
});
