const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");
const { campaignSignals } = require("../../.workspace/scripts/ads-to-ads.cjs");
const { run } = require("../../.workspace/scripts/radar.cjs");

const site = "https://escola.example";
const now = new Date("2030-01-08T12:00:00Z");
const config = { market: "BR", language: "pt-BR", timezone: "America/Sao_Paulo" };
const segment = { name: "Gráficas rápidas", buyer: "Coordenação", keyword: "impressão",
  question: "Qual o problema?", offer: "Manual", creative: { terms: ["pré-impressão", "capa dura", "cartão"] } };
const catalog = { ...config, site, profiles: [], segments: [segment] };

function fixture(t) {
  const project = fs.mkdtempSync(path.join(os.tmpdir(), "radar-criacao-"));
  t.after(() => fs.rmSync(project, { recursive: true, force: true }));
  const save = (name, content) => {
    const file = path.join(project, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(content));
  };
  const settings = (name, content) => save("content/settings/" + name + ".json", content);
  const history = (name, data) => save(".build/ads/BR/" + name + "/relatorio.json", {
    ...config, site, started: now.toISOString(), source: "meta", matches: [], request: { theme: "livros" }, ...data,
  });
  settings("adsPost", config);
  settings("competitors", { competitors: [] });
  const file = name => path.join(project, ".build/radar/BR", name);
  const read = name => JSON.parse(fs.readFileSync(file(name), "utf8"));
  const execute = () => run([], { project, now, log() {}, collect: () => assert.fail("Consulta externa") });
  return { settings, execute, history, read, exists: () => fs.existsSync(file("sinais.json")) };
}

test("sinais · preserva relatório e exporta só contagens de peças completas da edição", async t => {
  const { settings, execute, history, read } = fixture(t);
  settings("business", { siteUrl: site });
  settings("marketResearch", catalog);
  const ad = { fonte: "meta", id: "123", title: "Pré-impressão rápida por R$ 89", text: "Qualidade e rapidez",
    advertiser: "Gráfica Teste", url: "https://example.org/original" };
  const partial = { ...ad, id: "456", title: "Cartão personalizado" };
  history("a", { matches: [ad, ad], other: [partial] });
  history("b", { matches: [ad, { fonte: "linkedin", id: "123", title: "Qualidade" }],
    request: { theme: "LIVRO de CAPA DURA!" } });
  history("c", { matches: [partial], site: "https://outra.example" });
  history("d", { matches: [partial], language: "es-BR" });
  const report = await execute();
  assert.deepEqual(read("relatorio.json"), report);
  assert.equal(report.ads.length, 2);
  assert.equal(report.partial.length, 1);
  assert.deepEqual(read("sinais.json"), {
    site, market: config.market, generatedAt: now.toISOString(),
    segments: [{ name: segment.name, total: 2, angles: [
      { value: "qualidade", total: 2 }, { value: "rapidez", total: 1 },
    ] }],
  });
});

test("sinais · consulta, título, termos e texto respeitam palavras inteiras e uma ocorrência por peça", () => {
  const report = { site, market: "BR", generatedAt: now.toISOString(), ads: [
    { key: "a", queries: ["pre IMPRESSAO"], arguments: ["rapidez", "rapidez", "frete grátis", "texto livre"] },
    { key: "a", terms: ["cartao"], arguments: ["suporte"] },
    { key: "b", terms: ["CARTÃO"], arguments: ["experiência", "R$ 10"] },
    { key: "c", text: "Novo: capa-dura!", arguments: ["garantia", "https://example.org"] },
    { key: "d", title: "Cartão de visita", arguments: ["rapidez"] },
    { key: "e", title: "supercartão", text: "cartãozinho", queries: ["capa", "dura"], partialQueries: ["cartão"] },
  ] };
  const other = { ...segment, name: "Agências", creative: { terms: ["folders"] } };
  const signals = campaignSignals(report, { ...catalog, segments: [segment, other] }, config);
  assert.deepEqual(signals.segments, [
    { name: segment.name, total: 4, angles: [
      { value: "rapidez", total: 2 }, { value: "experiência", total: 1 }, { value: "garantia", total: 1 },
    ] },
    { name: "Agências", total: 0, angles: [] },
  ]);
});

test("sinais · não cria arquivo sem origem, fora do mercado ou para cadastros antigos", async t => {
  const { settings, execute, exists } = fixture(t);
  settings("marketResearch", catalog);
  await execute();
  assert.equal(exists(), false);
  settings("business", { siteUrl: site });
  for (const changes of [
    { site: "https://outra.example" }, { market: "PT" }, { language: "en" },
    { segments: [{ ...segment, creative: undefined }] }, { segments: [{ ...segment, creative: { terms: ["   "] } }] },
  ]) {
    settings("marketResearch", { ...catalog, ...changes });
    await execute();
    assert.equal(exists(), false);
  }
});
