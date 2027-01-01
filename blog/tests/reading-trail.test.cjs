const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { readMDFiles } = require("../src/lib/read-editorial-files.mjs");
const { LEVELS, buildReadingTrail } = require("../src/lib/reading-trail.cjs");

const postDirectory = path.resolve(__dirname, "../../content/posts");
const publicPosts = [...readMDFiles(postDirectory, "post")].filter(post => !post.draftMode);
const trail = buildReadingTrail(publicPosts);

test("the approved reading path contains 44 distinct articles and 21 tutorials", () => {
  assert.equal(trail.length, 44);
  assert.equal(new Set(trail.map(post => post.slug)).size, trail.length);
  assert.deepEqual(LEVELS.map(level => trail.filter(post => post.level === level.slug).length), [16, 18, 10]);
  assert.equal(trail.filter(post => post.tutorial).length, 21);
  assert.deepEqual(trail.map(post => post.position), Array.from({ length: trail.length }, (_, index) => index + 1));
  assert.equal(trail[0].slug, "o-que-e-arte-final");
  assert.equal(trail[16].slug, "ordem-de-producao-grafica");
  assert.equal(trail[34].slug, "sobreimpressao-e-reserva");
  assert.equal(trail.at(-1).slug, "faca-de-corte-e-vinco-embalagem");
  assert.ok(trail.every(post => post.title && post.description));
});

test("each related pool offers distinct topic choices beyond the immediately adjacent articles", () => {
  const slugs = trail.map(post => post.slug);
  for (const [i, post] of trail.entries()) {
    const candidates = new Set(post.relatedSlugs);
    assert.equal(candidates.size, post.relatedSlugs.length, post.slug);
    assert.ok(candidates.size >= 2, post.slug);
    for (const slug of candidates) {
      assert.ok(slugs.includes(slug), slug);
      assert.ok(Math.abs(slugs.indexOf(slug) - i) > 1, post.slug + " -> " + slug);
    }
  }
  assert.deepEqual(new Set(trail.flatMap(post => post.resources.map(resource => {
    assert.ok(resource.title.trim());
    return resource.href;
  }))), new Set(["/#inicio", "/#planos", "/apps/op/", "/apps/modelagem/", "/apps/imposicao/", "/apps/livro/", "/apps/preflight/"]));
  const exercisesWithTemplates = trail.filter(post => post.resources.some(resource => resource.href === "/#planos"));
  assert.deepEqual(exercisesWithTemplates.map(post => [post.slug, ...post.resources.map(r => r.href)]), [
    ["sangria-corte-margem-de-seguranca", "/apps/modelagem/", "/#planos"],
    ["imposicao-quantas-pecas-cabem-na-folha", "/apps/imposicao/", "/#planos"],
  ]);
});

test("a partial public collection has continuous numbering and offers only available related posts", () => {
  const first = trail[0];
  const related = first.relatedSlugs[0];
  const second = { slug: related, title: "Título editorial atualizado", description: "Resumo." };
  const partial = buildReadingTrail([
    second,
    { slug: "outside-the-trail", title: "Outro artigo" },
    { slug: first.slug, frontmatter: { title: first.title, description: first.description } },
  ]);
  assert.deepEqual(partial.map(({ slug, position }) => [slug, position]), [[first.slug, 1], [related, 2]]);
  assert.deepEqual(partial[0].relatedSlugs, [related]);
  assert.equal(partial[1].title, second.title);
  assert.deepEqual(buildReadingTrail([]), []);
});
