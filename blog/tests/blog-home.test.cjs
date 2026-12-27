const assert = require("node:assert/strict");
const test = require("node:test");
const { buildBlogHome } = require("../src/lib/blog-home.cjs");
const { getCategoryArchive } = require("../src/lib/category-archive.cjs");
const { categoryStories, homeStories, storyPosts } = require("../src/lib/story-sequence.cjs");

function post(slug, categories, featuredPost = false) {
  return {
    slug, content: "Body", relativePath: "internal.md",
    frontmatter: { title: slug, categories, featuredPost, tags: ["cor"], image: "foto.jpg" },
  };
}

test("a home mantém a ordem da escola, sem duplicar os artigos na faixa de stories", () => {
  const posts = Array.from({ length: 36 }, (_, index) =>
    post("artigo-" + index, ["Imposição", "Produção gráfica"], index < 4));
  const unpublished = post("rascunho", ["Fundamentos"], true);
  unpublished.draftMode = true;
  const publicPosts = storyPosts([unpublished, posts[0], ...posts, post("privado", ["Hide"])]);
  const sections = buildBlogHome(publicPosts, "Fundamentos", "Produção gráfica");
  const stories = homeStories(publicPosts, sections);
  assert.deepEqual(Object.values(sections).map(group => group.length), [4, 4, 6]);
  assert.equal(sections.featured.filter(post => post.frontmatter.image).length, 1);
  assert.equal(posts[1].frontmatter.image, "foto.jpg");
  assert.equal(stories.length, 20);
  const summaries = [...Object.values(sections).flat(), ...stories];
  assert.equal(new Set(summaries.map(card => card.slug)).size, summaries.length);
  for (const card of summaries) {
    assert.match(card.slug, /^artigo-/);
    assert.ok(!("content" in card) && !("relativePath" in card));
  }
});

test("o leitor preserva as subcategorias, os atalhos e as legendas da CMYK", () => {
  const posts = [post("cores", ["Fundamentos"], true), post("dobras", ["Acabamento"]), post("folha", ["Imposição"])];
  const page = categoryStories(getCategoryArchive(posts, "fundamentos"));
  assert.deepEqual(page.topics.map(item => item.href).sort(), ["acabamento", "imposicao"]);
  assert.equal(page.featured[0].slug, "cores");
  assert.deepEqual(page.stories.map(item => item.slug), ["dobras", "folha"]);
  assert.equal(page.stories[0].caption, "Cor");
  assert.equal(page.stories[0].image, "/blog/posts/foto.jpg");
  assert.equal(getCategoryArchive(posts, "acabamento").parentCategory.href, "fundamentos");
});
