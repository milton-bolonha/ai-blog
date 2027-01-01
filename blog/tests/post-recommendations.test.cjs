const assert = require("node:assert/strict");
const path = require("node:path");
const test = require("node:test");
const { parse } = require("node-html-parser");
const { getArchiveLabels } = require("../src/lib/category-groups.cjs");
const { siteUrl } = require("../src/lib/blog-settings.cjs");
const { renderEditorialHtml } = require("../src/lib/markdownToHtml.mjs");
const { readMDFiles } = require("../src/lib/read-editorial-files.mjs");
const { getPostReadingPath } = require("../src/lib/post-reading-path.cjs");
const { prepareRecommendations } = require("../src/lib/post-recommendations.cjs");

test("a coluna respeita a categoria pública, o texto, os dois modos de leitura e a rotação", () => {
  const posts = [...readMDFiles(path.resolve(__dirname, "../../content/posts"), "post")]
    .filter(post => !post.draftMode && new Date(post.date) <= new Date());
  const bySlug = new Map(posts.map(post => [post.slug, post]));
  const destinations = new Set();
  const inTrail = [];
  for (const post of posts) {
    const path = getPostReadingPath(posts, post.slug);
    const { relatedPosts, articleParts, readingPath } = prepareRecommendations(posts, post, renderEditorialHtml(post.content), path);
    const body = parse(articleParts.join("")).querySelectorAll("a[href]").map(link => link.getAttribute("href"));
    const links = body.map(href => href.match(/^\/blog\/([^/?#]+)\//)?.[1]).filter(slug => bySlug.has(slug));
    const slugs = relatedPosts.map(card => card.slug);
    const categories = getArchiveLabels(post.frontmatter.categories);
    assert.ok(slugs.length > 0 && slugs.length <= 5, post.slug);
    for (const slug of slugs) {
      assert.ok(getArchiveLabels(bySlug.get(slug).frontmatter.categories).some(label => categories.includes(label)), post.slug);
    }
    const images = relatedPosts.map(card => card.image).filter(Boolean);
    assert.equal(new Set(images).size, images.length);
    assert.ok(!images.includes(post.frontmatter.image));
    if (!path) continue;
    inTrail.push(post.slug);
    assert.ok(links.some(slug => slug !== post.slug), `Sem saída no texto de ${post.slug}`);
    for (const slug of links) if (slug !== post.slug) destinations.add(slug);
    assert.deepEqual(readingPath.trail, path.trail);
    assert.deepEqual(readingPath.tutorials, path.tutorials);
    assert.deepEqual(readingPath.related, path.related);
    assert.ok(readingPath.recommendationSlugs.length >= 2, post.slug);
    for (const sequence of [path.trail, path.tutorials].filter(Boolean)) {
      const targets = [post.slug, ...links, ...slugs, ...readingPath.recommendationSlugs,
        sequence.previous?.slug, sequence.next?.slug].filter(Boolean);
      assert.equal(new Set(targets).size, targets.length, post.slug);
    }
  }
  assert.deepEqual(inTrail.filter(slug => !destinations.has(slug)), [], "Artigos sem link no texto de outra leitura");
});

test("um único destino elegível basta. Subcategorias, repetidos, artigos ocultos e links absolutos são tratados", () => {
  const make = (slug, category) => ({ slug, frontmatter: { title: slug, categories: [category] } });
  const first = make("primeiro", "Fundamentos");
  const other = make("outro", "Imposição");
  const published = [first, other, other, make("texto", "Fundamentos"), make("outros", "Produção gráfica"), make("oculto", "Hide")];
  const content = `<p><a href="${siteUrl}/texto/?origem=blog#tutorial">Texto</a></p>`;
  const article = prepareRecommendations(published, first, content, null);
  assert.deepEqual(article.relatedPosts, [{ slug: "outro", title: "outro" }]);
  assert.equal(article.articleParts.join(""), content);
  assert.deepEqual(prepareRecommendations([first], first, "", null).relatedPosts, []);
});

test("links que repetem a trilha preservam a redação, a ênfase e os links externos", () => {
  const post = { slug: "a", frontmatter: { categories: [] } };
  const html = '<a href="/blog/b/"><em>Leia</em> o artigo</a> <a href="https://example.org/blog/b/">Fonte</a>';
  const path = { trail: { next: { slug: "b" } }, related: [] };
  const data = prepareRecommendations([post, { slug: "b" }], post, html, path);
  assert.equal(data.articleParts.join(""), '<em>Leia</em> o artigo <a href="https://example.org/blog/b/">Fonte</a>');
});
