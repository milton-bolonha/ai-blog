const test = require("node:test");
const assert = require("node:assert/strict");
const { getCategoryArchive } = require("../src/lib/category-archive.cjs");
const { getCategoryLinks, subcategories } = require("../src/lib/category-groups.cjs");

function post(slug, categories, featuredPost = false) {
  return {
    slug, content: "Full article",
    frontmatter: { title: slug, categories, featuredPost, image: "cover.jpg" },
  };
}

test("category highlights prefer editorial picks, fill vacancies in trail order and leave each article in one place", () => {
  const category = ["Fundamentos"];
  const { featured, articles } = getCategoryArchive([
    post("novo", category),
    post("o-que-e-rgb-e-cmyk", category),
    post("outro", ["Pré-impressão"], true),
    post("como-funcionam-offset-e-digital", category),
    post("o-que-e-arte-final", category),
    post("escolha-editorial", ["Produção gráfica", ...category], true),
  ], "fundamentos");

  assert.deepEqual(featured.map(card => card.slug), [
    "escolha-editorial", "o-que-e-arte-final", "como-funcionam-offset-e-digital",
  ]);
  assert.deepEqual(articles.map(card => card.slug), ["o-que-e-rgb-e-cmyk", "novo"]);
  assert.equal(featured[1].level, "Básico");
  assert.equal(featured[1].image, "/blog/posts/cover.jpg");
  assert.equal(featured[0].level, null);
  assert.equal(Object.hasOwn(featured[0], "content"), false);
});

test("small categories show every available article even without featured flags", () => {
  const posts = [post("papel", ["Pré-impressão", "Imposição"]), post("chapa", ["Pré-impressão"])];
  const archive = getCategoryArchive(posts, "pre-impressao");
  assert.equal(archive.category, "Pré-impressão");
  assert.deepEqual(archive.featured.map(card => card.slug), ["papel", "chapa"]);
  assert.deepEqual(archive.articles, []);
  assert.equal(getCategoryArchive(posts, "imposicao").featured.length, 1);
  assert.equal(getCategoryArchive(posts, "acabamento"), null);
});

test("Fundamentos includes its two subjects once per post and preserves their separate archives", () => {
  const posts = [
    post("lombada", ["Acabamento"]), post("cadernos", ["Imposição"]),
    post("dobra", ["Fundamentos", "Imposição", "Acabamento"]), post("raster", ["Pré-impressão"]),
    post("oculto", ["Hide", "Acabamento"]),
  ];
  const all = getCategoryArchive(posts, "fundamentos");
  assert.equal(all.category, "Fundamentos");
  assert.equal(all.parentCategory, null);
  assert.deepEqual(all.featured.map(p => p.slug), ["lombada", "cadernos", "dobra"]);
  assert.deepEqual(all.articles, []);
  assert.deepEqual(all.topics.map(({ label, count }) => [label, count]), [["Acabamento", 2], ["Imposição", 2]]);
  const links = getCategoryLinks(posts);
  assert.equal(links.find(link => link.href === "fundamentos").count, all.featured.length);
  assert.deepEqual(links.filter(link => !subcategories.has(link.href)).map(link => link.href), ["fundamentos", "pre-impressao"]);
  const imposition = getCategoryArchive(posts, "imposicao");
  assert.deepEqual(imposition.featured.map(post => post.slug), ["cadernos", "dobra"]);
  assert.deepEqual(imposition.parentCategory, { label: "Fundamentos", href: "fundamentos" });
  assert.deepEqual(getCategoryArchive(posts, "acabamento").featured.map(post => post.slug), ["lombada", "dobra"]);
  const childOnly = [posts[1]];
  assert.ok(getCategoryLinks(childOnly).some(({ href }) => href === "fundamentos"));
  assert.equal(getCategoryArchive(childOnly, "fundamentos").category, "Fundamentos");
});
