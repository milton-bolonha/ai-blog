const test = require("node:test");
const assert = require("node:assert/strict");
const { readingDirectory } = require("../src/lib/reading-directory.cjs");
const { siteUrl } = require("../src/lib/blog-settings.cjs");
const { LEVELS } = require("../src/lib/reading-trail.cjs");

const entry = (slug, title, level, tutorial = false) => ({ slug, title, level, tutorial });
const entries = [
  entry("sangria", "O que é sangria", "basico"),
  entry("imposicao", "Conferir imposição", "basico", true),
  entry("dobra-a4", "Dobra em papel", "intermediario", true),
  entry("verniz", "Verniz localizado", "intermediario", true),
  entry("capa", "Capa com lombada", "intermediario", true),
  entry("impressao", "Ganho de ponto na impressão", "avancado"),
].map((item, index) => Object.freeze({ ...item, position: index + 1, relatedSlugs: ["oculto"] }));

test("the directory tool follows the published order and only returns five public summaries", () => {
  const { tool } = readingDirectory(entries, LEVELS, false);
  assert.equal(tool.name, "localizar_leitura");
  assert.equal(tool.inputSchema.additionalProperties, false);
  assert.deepEqual(tool.execute({}), {
    leituras: entries.slice(0, 5).map(({ title, level, slug }) => ({
      titulo: title, nivel: level, url: siteUrl + "/" + slug + "/",
    })),
  });
  assert.deepEqual(tool.execute({ nivel: "avancado", assunto: "ganho de ponto" }).leituras, [
    { titulo: "Ganho de ponto na impressão", nivel: "avancado", url: siteUrl + "/impressao/" },
  ]);
  assert.equal(tool.execute({ assunto: "IMPOSICAO" }).leituras[0].titulo, "Conferir imposição");
  assert.equal(tool.execute({ assunto: "a4 dobra" }).leituras[0].titulo, "Dobra em papel");
  assert.deepEqual(tool.execute({ assunto: "verniz", nivel: "basico" }), { leituras: [] });
});

test("tutorials share the same visible entries, active levels and numbering as the page", () => {
  const { articles, activeLevels, tool } = readingDirectory(entries, LEVELS, true);
  assert.deepEqual(articles.map(post => post.position), [1, 2, 3, 4]);
  assert.deepEqual(activeLevels.map(level => level.slug), ["basico", "intermediario"]);
  assert.deepEqual(tool.inputSchema.properties.nivel.enum, ["basico", "intermediario"]);
  assert.deepEqual(tool.execute({}).leituras.map(item => item.titulo), articles.map(post => post.title));
  assert.deepEqual(tool.execute({ assunto: "sangria" }), { leituras: [] });
  assert.throws(() => tool.execute({ nivel: "avancado" }), TypeError);
  assert.equal(readingDirectory([entries[0]], LEVELS, true).tool, null);
  assert.equal(readingDirectory([], LEVELS, false).tool, null);
});

test("invalid arguments are rejected without echoing input or accepting navigation targets", () => {
  const { tool } = readingDirectory(entries, LEVELS, false);
  for (const input of [
    undefined, null, false, [], "basico", { nivel: "todos" }, { nivel: ["basico"] },
    { assunto: "" }, { assunto: "   " }, { assunto: "a".repeat(61) }, { assunto: "x@y.invalid" },
    { assunto: "https://example.invalid/" }, { assunto: { term: "dobra" } },
    { nivel: "basico", extra: 1 }, { slug: "oculto" }, { constructor: "x" }, Object.create({ nivel: "basico" }),
  ]) {
    assert.throws(() => tool.execute(input), error => error instanceof TypeError && !error.message.includes("invalid"));
  }
  const malformed = ["..", "../login", "/painel", "//example.invalid", "folder?query", "link#anchor"];
  const invalid = malformed.map(slug => entry(slug, "Título", "basico"));
  assert.deepEqual(readingDirectory(invalid, LEVELS, false).tool.execute({}), { leituras: [] });
});
