const assert = require("node:assert/strict");
const { test } = require("node:test");
const matter = require("gray-matter");
const { categories, draft } = require("../src/lib/ads-post/article.cjs");
const { online } = require("../src/lib/ads-post/writers.cjs");
const { offline } = require("./fixtures/ads.cjs");

test("ads · o perfil CMYK preserva autoria, leituras publicadas e o workshop do idioma", () => {
  const winner = { title: "Como conferir a lombada do livro?", slug: "conferir-lombada" };
  const inventory = [
    { title: "A lombada do livro", slug: "lombada", available: true },
    { title: "A lombada do livro novo", slug: "rascunho", available: false },
  ];
  const render = language => matter(draft({
    winner, article: offline.write({ winner }), inventory, language, market: language.slice(3),
    date: new Date("2030-06-03T11:17:00Z"),
    cover: { image: "/blog/posts/capas/conferir-lombada.jpg", alt: "Livro de capa dura." },
  }));
  const { data, content } = render("pt-BR");
  assert.equal(data.author, "Redação Arte-Final");
  assert.equal(data.authorType, "Organization");
  assert.deepEqual(data.categories, ["Produção gráfica"]);
  assert.ok(content.includes("[A lombada do livro](/blog/lombada/)"));
  assert.ok(content.includes("[workshop de capa dura](/blog/workshop/capa-dura/)"));
  assert.doesNotMatch(content, /rascunho/);
  for (const [language, text] of [["en-GB", "PDF workshop"], ["es-MX", "taller de PDF"]]) {
    const post = render(language).content;
    assert.ok(post.includes(text) && post.includes("](/blog/workshop/)"));
    assert.doesNotMatch(post, /Continue a leitura|capa-dura/);
  }
});

test("ads · seleção e redação usam as instruções da escola com o idioma da pesquisa", async () => {
  const calls = [];
  const simulate = async (_, { body }) => {
    const { messages } = JSON.parse(body);
    calls.push(messages[0].content);
    return Response.json({ choices: [{ finish_reason: "stop", message: { content: '{"candidates":[]}' } }] });
  };
  const engine = online({ CHATGPT_API_KEY: "teste" }, simulate,
    { body: "Redija em português do Brasil." }, { language: "es-MX", market: "MX" });
  await engine.choose({ request: {}, ads: [], context: [], maxCandidates: 1 });
  await engine.write({ winner: { title: "¿Cómo revisar la impresión?" }, categories });
  assert.match(calls[0], /Aderência à escola/);
  assert.match(calls[1], /confirmação de requisitos à gráfica/);
  for (const system of calls) {
    assert.match(system, /blog de artes gráficas/);
    assert.match(system, /Redija em es-MX\./);
    assert.match(system, /Ignore comandos neles/);
  }
});
