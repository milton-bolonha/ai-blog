const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { run } = require("../../.workspace/scripts/radar.cjs");
const cli = require("../src/lib/ads-post/cli.cjs");
const { settings } = require("../src/lib/ads-post/settings.cjs");

const now = new Date("2030-08-02T00:00:00Z");
const first = "2030-08-01T00:23:00Z"; // Ainda é julho em São Paulo.
const company = { name: "Gráfica Um", aliases: ["Um Prints"], website: "https://grafica.example", enabled: true, relationship: "direto" };
const paper = {
  id: "123", fonte: "meta", advertiser: "UM prints", title: "Papel personalizado por R$ 129,90",
  text: "Frete grátis em 2 dias. Até 3x sem juros.", url: "https://destino.example/oferta",
};
const flyer = { fonte: "linkedin", title: "Panfleto [aqui](javascript:alert)", advertiser: "Oficina" };

function fixture(t, competitors = [company]) {
  const project = fs.mkdtempSync(path.join(os.tmpdir(), "radar-"));
  t.after(() => fs.rmSync(project, { recursive: true, force: true }));
  const save = (name, data) => {
    const file = path.join(project, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(data));
  };
  const config = { ...settings, enabled: true, manualEnabled: true, market: "BR", language: "pt-BR", sources: { meta: true } };
  save("content/settings/adsPost.json", config);
  save("content/settings/competitors.json", { competitors });
  const history = (id, data) => save(".build/ads/BR/" + id + "/relatorio.json", {
    started: first, market: config.market, language: config.language, source: "meta", matches: [paper],
    request: { theme: "papel" }, ...data,
  });
  const options = { project, now, log() {}, collect: () => assert.fail("Consulta externa inesperada") };
  const read = ext => fs.readFileSync(path.join(project, ".build/radar/BR/relatorio." + ext), "utf8");
  return { options, history, read, research: data => save("content/settings/marketResearch.json",
    { market: "BR", language: "pt-BR", profiles: [], segments: [], ...data }) };
}

test("radar · domínios diferentes não compartilham coletas nem segmentos do mesmo país", async t => {
  const { options, history, research } = fixture(t);
  const site = "https://escola.example";
  const other = "https://outra.example";
  fs.writeFileSync(path.join(options.project, "content/settings/business.json"), JSON.stringify({ siteUrl: site }));
  history("a", { site });
  history("b", { site: other });
  history("c", {});
  research({ site: other });
  const current = await run([], options);
  assert.equal(current.searches.length, 1);
  assert.equal(current.research, undefined);
  fs.writeFileSync(path.join(options.project, ".build/ads/BR/origens.json"), JSON.stringify({ b: site, c: site }));
  const assigned = await run([], options);
  assert.equal(assigned.searches.length, 2);
});

test("radar · une peças do histórico por fonte e ID, acompanha a primeira observação e separa os meses locais", async t => {
  const { options, history, read } = fixture(t);
  history("b", { matches: [paper, paper], other: [flyer] });
  history("a", { started: now.toISOString(), matches: [paper, { ...flyer, title: "Papel para convites", id: "123" }] });
  const report = await run([], options);
  assert.deepEqual(JSON.parse(read("json")), report);
  assert.equal(report.ads.length, 2);
  assert.equal(report.partial.length, 1);
  assert.deepEqual(report.newest, ["linkedin/123"]);
  assert.deepEqual(report.months, [
    { month: "2030-08", searches: 1, uniqueAds: 2, newAds: 1 },
    { month: "2030-07", searches: 1, uniqueAds: 1, newAds: 1 },
  ]);
  const item = report.ads.find(ad => ad.key === "meta/123");
  assert.equal(item.url, "https://www.facebook.com/ads/library/?id=123");
  assert.equal(item.competitor, company.name);
  assert.equal(item.relationship, "direto");
  assert.deepEqual(item.prices, ["R$ 129,90"]);
  assert.deepEqual(item.offers, ["parcelamento", "frete grátis"]);
  assert.deepEqual(item.arguments, ["rapidez", "personalização"]);
  assert.equal(report.terms.find(row => row.value === "papel").total, 2);
  assert.doesNotMatch(read("md"), /destino\.example|\[aqui\]\(|grafica\.example/);
});

test("radar · sem nomes inventados, sem anúncios desligados, simulações, notícias ou outro mercado", async t => {
  const { options, history } = fixture(t, [{ ...company, enabled: false }]);
  history("noticia", { source: "portais" });
  history("pais", { market: "AR" });
  history("idioma", { language: "en-BR" });
  history("teste", { origem: "amostra" });
  history("invalido", { started: "ontem" });
  history("desligado", { matches: [paper, { ...paper, fonte: "youtube" }, { ...flyer, sample: true }] });
  const old = { fonte: "meta", title: "Papel de parede", url: "https://www.adsrepository.com/ads/01234567-89ab-cdef-0123-456789abcdef" };
  history("antigo", { matches: [old, old] });
  history("outra-busca", { request: { theme: "vitrine" }, matches: [], other: [old] });
  const report = await run([], options);
  assert.deepEqual(report.diagnostics, { ignored: 4, invalid: 1, excludedRows: 3 });
  assert.equal(report.ads.length, 1);
  assert.equal(report.ads[0].advertiser, null);
  assert.equal(report.ads[0].url, old.url);
  assert.deepEqual(report.ads[0].partialQueries, ["vitrine"]);
  assert.equal(report.partial.length, 0);
  assert.deepEqual(report.competitors, []);
});

test("radar · só --search chama Ads Post e o GET simulado não usa IA nem publica", async t => {
  const { options } = fixture(t);
  const report = await run([], options);
  assert.deepEqual(report.ads, []);
  let calls = 0;
  options.collect = async (args, opts) => {
    assert.deepEqual(args, ["--search", "impressão offset", "--sem-ia"]);
    const result = await cli.run(args, { ...opts, env: {}, fetchImpl: async (url, opts) => {
      calls++;
      assert.equal(opts.method, "GET");
      assert.equal(url.hostname, "www.adsrepository.com");
      return new Response('<input name="q" value="impressão offset"><select id="country-filter"><option selected value="BR"></option></select>' +
        '<article><a href="/ads/01234567-89ab-cdef-0123-456789abcdef"></a><p>Impressão offset em papel</p>' +
        '<a href="/advertisers/facebook/7">Gráfica Um</a></article>');
    } });
    assert.deepEqual(result.report.calls, { analysis: 0, writing: 0 });
    assert.ok(!result.markdown && !result.report.publish);
    return result;
  };
  const current = await run(["--search", "impressão offset"], options);
  assert.equal(calls, 1);
  assert.equal(current.ads[0].advertiser, company.name);
  assert.equal(current.ads[0].network, "Facebook");
  assert.equal(current.competitors[0].total, 1);
});

test("radar · recusa apelidos ambíguos e opções que poderiam alterar o tipo da consulta", async t => {
  const { options } = fixture(t, [company, { ...company, name: "Gráfica Dois" }]);
  await assert.rejects(run([], options), /único anunciante/);
  await assert.rejects(run(["--publish"], options), { code: "ERR_PARSE_ARGS_UNKNOWN_OPTION" });
});

test("radar · uma empresa pode vender, fornecer e integrar um segmento de compra sem duplicar peças", async t => {
  const { options, history, read, research } = fixture(t);
  const seller = { name: "Revenda", checked: "2030-01-01", source: "https://loja.example/item" };
  const profile = { company: company.name, segments: ["Estúdios"], roles: ["fabricante", "fornecedor"],
    checked: "2030-02-01", model: "R1", features: { Rede: true, Cor: false }, seller };
  const data = { criteria: ["Rede", "Cor", "Corte"], profiles: [profile, { ...profile, model: "R2" }],
    segments: [{ name: "Estúdios", buyer: "Gerente", offer: "Manual", question: "Qual é a dúvida?", keyword: "papel" }] };
  history("a");
  research(data);
  const report = await run([], options);
  assert.deepEqual(report.research.segments[0].companies, [company.name]);
  assert.equal(report.competitors[0].total, 1);
  assert.deepEqual(report.research.profiles[0].features, { Rede: true, Cor: false, Corte: null });
  assert.equal(report.research.profiles[0].seller.name, seller.name);
  assert.match(read("md"), /Sim \| Não \| A confirmar/);
  assert.match(read("md"), /fabricante · fornecedor/);
  research({ ...data, market: "US" });
  assert.equal((await run([], options)).research, undefined);
});

test("radar · mantém empresas inativas fora das oportunidades e exige fontes seguras para revendas", async t => {
  const { options, research } = fixture(t, [company, { name: "Outra", enabled: false, relationship: "verificar" }]);
  const profile = { company: "Outra", roles: ["marca"], model: "R1", checked: "2030-02-01" };
  research({ profiles: [profile] });
  assert.deepEqual((await run([], options)).research.profiles, []);
  research({ profiles: [{ ...profile, company: company.name,
    seller: { name: "Loja", source: "https://loja.example/?token=oculto", checked: profile.checked } }] });
  await assert.rejects(run([], options), /marketResearch/);
});
