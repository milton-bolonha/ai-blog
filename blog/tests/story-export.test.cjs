const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { parse } = require("node-html-parser");
const { readMDFiles } = require("../src/lib/read-editorial-files.mjs");
const { generateAmpStories, writeAmpStories } = require("../src/lib/prompt-digestion/lib/ampStory");
const { generatePostsSitemap, generateIndexSitemap } = require("../src/lib/prompt-digestion/lib/sitemaps");
const { syncPublicFiles } = require("../src/lib/prompt-digestion/lib/syncPublic");
const { brandName } = require("../../content/settings/business.json");
const { postAuthorLogo, cardLogo } = require("../../content/settings/logos.json");
const siteUrl = "https://example.invalid/blog";

test("os artigos da escola geram AMP e JSON consistentes com capas, metadados e conteúdo de cada seção", async () => {
  const posts = [...readMDFiles(path.resolve(__dirname, "../../content/posts"), "post")];
  const visible = posts.filter(p => !p.draftMode && p.frontmatter.categories?.[0] !== "Hide" && new Date(p.date) <= Date.now());
  const stories = await generateAmpStories([], posts, siteUrl, postAuthorLogo, brandName, cardLogo);
  assert.deepEqual(stories.map(s => s.slug), visible.map(p => p.slug));
  assert.ok(stories.length > 0);
  for (const { slug, reader, ampAssembleContent: html } of stories) {
    const doc = parse(html);
    const story = doc.querySelector("amp-story[standalone]");
    const canonical = siteUrl + "/amp/" + slug + ".stories.amp.html";
    const poster = siteUrl + "/social/" + slug + "-vertical.png";
    const card = siteUrl + "/social/" + slug + ".png";
    assert.doesNotMatch(html, /!important|amp-story-cta-layer|\uFFFC/);
    assert.equal(doc.querySelector("[style]"), null);
    assert.equal(doc.querySelectorAll("h1").length, 1);
    assert.equal(doc.querySelector('link[rel="canonical"]').getAttribute("href"), canonical);
    assert.equal(doc.querySelector('meta[property="og:image"]').getAttribute("content"), card);
    assert.equal(doc.querySelector('meta[name="twitter:image"]').getAttribute("content"), card);
    assert.equal(story.getAttribute("publisher"), brandName);
    assert.equal(story.getAttribute("publisher-logo-src"), new URL(postAuthorLogo, siteUrl).href);
    assert.equal(story.getAttribute("poster-portrait-src"), poster);
    const schema = JSON.parse(doc.querySelector('script[type="application/ld+json"]').text);
    assert.equal(schema.url, canonical);
    assert.equal(schema.isBasedOn, siteUrl + "/" + slug + "/");
    assert.equal(schema.publisher.name, brandName);
    assert.deepEqual(schema.image, [poster, card]);
    assert.equal(story.querySelectorAll('amp-story-page-outlink[layout="nodisplay"]').length, 1);
    const frames = story.querySelectorAll("amp-story-page");
    assert.equal(frames.length, reader.pages.length);
    assert.deepEqual(Object.keys(reader).sort(), ["category", "pages", "slug"]);
    frames.forEach((frame, index) => {
      const data = reader.pages[index];
      const image = frame.querySelector(".art amp-img");
      assert.equal(image.getAttribute("src"), new URL(data.image, siteUrl).href);
      assert.equal(image.getAttribute("alt"), data.alt);
      assert.equal(frame.querySelector(".detail")?.text, data.text, slug);
      assert.ok(data.text && data.title, slug);
    });
  }
  const boneco = stories.find(s => s.slug === "boneco-de-papel-ordem-das-paginas");
  assert.equal(boneco.reader.pages.length, 4);
  assert.ok(boneco.reader.pages.every(p => p.image === "/box-3.jpg"));
});

test("a sincronização retira HTML, JSON e capas de posts que deixam de ser públicos", async t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "cmyk-stories-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const source = path.join(root, "source");
  const target = path.join(root, "target");
  const post = { slug: "impresso", date: "2020-01-01", frontmatter: { title: "Impresso", image: "livro.jpg" } };
  const posts = [post,
    { ...post, slug: "privado", frontmatter: { public: false } },
    { ...post, slug: "agendado", date: "2100-01-01" },
    { ...post, slug: "rascunho", draftMode: true },
    { ...post, slug: "oculto", frontmatter: { categories: ["Hide"] } },
    post,
  ];
  for (const dir of [source, target]) {
    fs.mkdirSync(path.join(dir, "social"), { recursive: true });
    fs.mkdirSync(path.join(dir, "amp"));
    for (const extension of ["json", "amp.html"]) fs.writeFileSync(path.join(dir, "amp", "antigo.stories." + extension), "");
    fs.writeFileSync(path.join(dir, "amp", "outro.json"), "outro");
  }
  fs.writeFileSync(path.join(source, "social", "impresso.png"), "");
  for (const file of ["antigo.png", "antigo-vertical.png", "manual.jpg"]) fs.writeFileSync(path.join(target, "social", file), "");
  await writeAmpStories({ postsDatas: posts, publicSourceFolder: source, siteUrl, postAuthorLogo, brandName, cardLogo });
  generatePostsSitemap(posts, siteUrl, "", source);
  generateIndexSitemap(source, siteUrl, "");
  await syncPublicFiles(source, target);
  assert.deepEqual(fs.readdirSync(path.join(target, "amp")).sort(),
    ["impresso.stories.amp.html", "impresso.stories.json", "outro.json"]);
  assert.deepEqual(fs.readdirSync(path.join(target, "social")).sort(), ["impresso.png", "manual.jpg"]);
  const xml = fs.readFileSync(path.join(target, "stories-sitemap.xml"), "utf8");
  assert.doesNotMatch(xml, /privado|agendado|rascunho|oculto|\.stories\.json/);
  assert.equal((xml.match(/<url>/g) || []).length, 1);
  assert.ok(xml.includes(siteUrl + "/social/impresso-vertical.png"));
  assert.ok(xml.includes(siteUrl + "/amp/impresso.stories.amp.html"));
  assert.ok(fs.readFileSync(path.join(target, "sitemaps.xml"), "utf8").includes(siteUrl + "/stories-sitemap.xml"));
});
