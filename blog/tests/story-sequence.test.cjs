const assert = require("node:assert/strict");
const test = require("node:test");
const { parse } = require("node-html-parser");
const { storyHash, storyPosition } = require("../src/lib/story-position.cjs");
const { storyDurationMs } = require("../src/lib/story-duration.cjs");
const { latestStories, homeStories, categoryStories, STORY_LIMIT } = require("../src/lib/story-sequence.cjs");
const { getCategoryArchive } = require("../src/lib/category-archive.cjs");
const { generateAmpStories } = require("../src/lib/prompt-digestion/lib/ampStory");
const siteUrl = "https://example.invalid/blog";
const { levels } = require("../../content/trilha-arte-final.json");

function post(slug, date = "2020-01-01", category = "Acabamento") {
  return { slug, date, content: "## Dica\n\nUm exemplo prático.",
    frontmatter: { title: slug, categories: [category], tags: ["papel"], image: "/box-3.jpg" } };
}
const slugs = list => list.map(item => item.slug);
const collection = Array.from({ length: 32 }, (_, i) => post("item-" + i));

test("o tempo considera título e texto, com limites de 6 e 15 segundos", () => {
  assert.equal(storyDurationMs({ title: "Só um título", text: "" }), 6000);
  assert.equal(storyDurationMs({ title: "Veja a prova", text: " papel\n".repeat(18) }), 8000);
  assert.equal(storyDurationMs({ title: "Veja a prova", text: " papel ".repeat(19) }), 9000);
  assert.equal(storyDurationMs({ title: "Veja a prova", text: " papel ".repeat(18) }, "Como conferir a cor"), 10000);
  assert.equal(storyDurationMs({ title: "", text: "Texto ".repeat(90) }), 15000);
});

test("a home escolhe até 20 stories após reservar todos os cartões e desempata pela trilha", () => {
  const [first, second] = levels[0].posts;
  const posts = [post("hero"), post(second.slug), post(first.slug), post("recente", "2024-01-01"),
    post("reservado", undefined, "Pré-impressão"), post("fechamento", undefined, "Produção gráfica"),
    post("oculto", undefined, "Hide"), post(first.slug), ...collection];
  const sections = { featured: [posts[0]], popular: [posts[4]], selected: [posts[5]] };
  const stories = homeStories(posts, sections);
  assert.equal(stories.length, 20);
  assert.deepEqual(slugs(stories.slice(0, 3)), ["recente", first.slug, second.slug]);
  assert.equal(stories[0].caption, "Papel");
  const all = [...Object.values(sections).flat(), ...stories];
  assert.equal(new Set(slugs(all)).size, all.length);
  assert.ok(!slugs(stories).includes("oculto"));
  assert.ok(!JSON.stringify(stories).includes("exemplo prático"));
  assert.deepEqual(homeStories([], {}), []);
  assert.deepEqual(latestStories([{...post("rascunho"), draftMode: true}]), []);
});

test("cada categoria fica completa e sem repetição com listas curtas e longas", () => {
  for (const size of [1, 2, 3, 4, 5, 10, 32]) {
    const posts = collection.slice(0, size);
    const archive = getCategoryArchive([...posts, posts[0], post("fora", undefined, "Pré-impressão")], "acabamento");
    const { featured, stories, articles } = categoryStories(archive);
    assert.deepEqual(slugs([...featured, ...articles]), slugs(posts));
    assert.deepEqual(slugs(stories), slugs(articles.slice(0, STORY_LIMIT)));
    assert.equal(stories.length > 0, size > 1);
    assert.ok(!stories.some(item => "excerpt" in item));
  }
});

test("a faixa distingue títulos com a mesma imagem e tag sem substituir legendas editoriais", () => {
  const shared = [post("a"), post("b"), post("c"), post("d")];
  shared[0].frontmatter.tags = ["RGB", "CMYK", "cor"];
  shared[1].frontmatter.tags = ["rgb", "CMYK", "perfil ICC"];
  shared[2].frontmatter.tags = ["RGB", "CMYK"];
  shared[3].frontmatter.storyCaption = "Tintas";
  const archive = getCategoryArchive([post("um"), post("dois"), post("três"), ...shared], "acabamento");
  for (const stories of [homeStories(shared, {}), categoryStories(archive).stories]) {
    assert.deepEqual(slugs(stories), slugs(shared));
    assert.deepEqual(stories.map(item => item.caption), ["RGB", "Perfil ICC", "C", "Tintas"]);
    assert.ok(stories.every(item => item.image === "/box-3.jpg"));
  }
});

test("a posição usa o slug da própria faixa e recusa destinos externos, ausentes ou inválidos", () => {
  const list = [post("um"), post("dois")];
  assert.deepEqual(storyPosition(list, storyHash("dois", 3)), {index: 1, slide: 3});
  assert.deepEqual(storyPosition(list.toReversed(), storyHash("dois", 3)), {index: 0, slide: 3});
  for (const hash of ["#tutorial", "#story=um&slide=0", "#story=um&slide=-1", "#story=um&slide=1e22",
    "#story=..%2Foutro", "#story=https://example.org", "#story=fora", "#story=um&slide=5a", null]) {
    assert.equal(storyPosition(list, hash), null);
  }
});

test("a versão AMP avança até o blog sem ciclo e o leitor recebe as mesmas telas públicas", async () => {
  const posts = [post("antigo"), post("recente", "2025-01-01"), post("meio", "2024-01-01")];
  posts[2].frontmatter.storyTitle = 'Papel "couchê" & formato <aberto>';
  const stories = await generateAmpStories([], posts, siteUrl, "/logo.png", "Marca", "/capa.png");
  const queue = latestStories(posts);
  for (const { slug, reader, ampAssembleContent } of stories) {
    const doc = parse(ampAssembleContent);
    const next = queue[slugs(queue).indexOf(slug) + 1];
    const finish = doc.querySelector("amp-story-page.finish");
    const primary = finish.querySelector('amp-story-page-outlink[layout="nodisplay"] a');
    const secondary = finish.querySelector("amp-story-grid-layer a");
    const articleUrl = siteUrl + "/" + slug + "/";
    const nextTitle = next?.frontmatter.storyTitle || next?.frontmatter.title;
    assert.equal(finish.getAttribute("auto-advance-after"),
      next ? storyDurationMs(reader.pages.at(-1), nextTitle) / 1000 + "s" : undefined);
    assert.equal(primary.getAttribute("href"), next ? siteUrl + "/amp/" + next.slug + ".stories.amp.html" : articleUrl);
    assert.equal(primary.text, next ? "Próximo story" : "Ler o artigo completo");
    assert.equal(primary.getAttribute("title"), nextTitle || primary.text);
    assert.equal(secondary.getAttribute("href"), next ? articleUrl : siteUrl + "/");
    assert.equal(secondary.getAttribute("data-tooltip-text"), next ? "Ler o artigo completo" : "Voltar ao blog");
    assert.equal(finish.querySelector(".up-next")?.text, next ? "A seguir " + nextTitle : undefined);
    assert.equal(reader.slug, slug);
    assert.deepEqual(reader.pages.map(page => page.title), doc.querySelectorAll("h1, h2").map(node => node.text));
    assert.equal(reader.pages[0].image, "/box-3.jpg");
    assert.ok(!("frontmatter" in reader));
  }
});
