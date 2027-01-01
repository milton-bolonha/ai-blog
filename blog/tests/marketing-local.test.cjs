const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const yaml = require("js-yaml");
const { analyze, markdown } = require("../../.workspace/scripts/marketing/local.cjs");
const { run } = require("../../.workspace/scripts/marketing.cjs");

const now = new Date("2030-04-01T12:00:00Z");
const radar = {
  searches: [{ term: "impressão offset" }, { term: "produção gráfica" }],
  ads: [{ queries: ["impressão offset", "impressao offset"], offers: ["frete grátis"], title: "Texto confidencial" }],
  partial: [{ queries: ["produção gráfica"] }],
};

function fixture(t) {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), "cmyk-marketing-"));
  t.after(() => fs.rmSync(base, { recursive: true, force: true }));
  const write = (name, content) => {
    const filename = path.join(base, name);
    fs.mkdirSync(path.dirname(filename), { recursive: true });
    fs.writeFileSync(filename, typeof content === "string" ? content : JSON.stringify(content));
  };
  function post(slug, body, extra = {}) {
    const meta = { title: slug, description: "Resumo " + slug, layout: "post", draft: false,
      date: "2030-03-01", faq: [{ question: "O que medir?", answer: "A folha." }], ...extra };
    write("content/posts/" + slug + ".md", "---\n" + yaml.dump(meta) + "---\n\n" + body);
  }
  write("content/settings/business.json", { siteUrl: "https://exemplo.test" });
  write("content/settings/adsPost.json", { market: "BR", timezone: "America/Sao_Paulo",
    language: "pt-BR", themes: ["papel couché", "programação web"] });
  write("content/settings/competitors.json", { competitors: [] });
  return { base, write, post };
}

test("diagnóstico local usa só artigos públicos e conta os vínculos entre pares uma vez", t => {
  const { base, post } = fixture(t);
  post("primeiro", "## Introdução\n[Leia](/blog/segundo/) e [reveja](https://exemplo.test/blog/segundo/?x=1).");
  post("segundo", "## Impressão offset\n[Externo](https://externo.test/blog/primeiro/)\n\n~~~\n[A](/blog/primeiro/)\n~~~");
  for (const [index, meta] of [{ public: false }, { published: false }, { draft: true }, { date: "2030-05-01" },
    { categories: ["Hide"] }, { layout: "page" }].entries()) {
    post("privado-" + index, "[Oculto](/blog/primeiro/)", meta);
  }
  const report = analyze(base, now, radar);
  assert.equal(report.articles, 2);
  assert.equal(report.missingOutgoing, 1);
  assert.equal(report.missingIncoming, 1);
  assert.equal(report.metadata, 0);
  assert.equal(report.pages[1].incoming, 1);
  assert.doesNotMatch(JSON.stringify(report), /privado|confidencial/);
  const topic = term => report.topics.find(item => item.term === term);
  assert.equal(topic("impressão offset").ads, 1);
  assert.deepEqual(topic("impressão offset").direct, ["/blog/segundo/"]);
  assert.equal(topic("produção gráfica").ads, 0);
  assert.equal(topic("papel couché").ads, null);
  assert.match(markdown(report), /impressão offset \| 1 \| 1/);
});

test("revisão distingue texto disperso, descrição repetida, FAQ ausente e condições de envio", t => {
  const { base, write, post } = fixture(t);
  post("um", "Uma impressão nítida.\n\n## Conferir o papel\nUse uma folha de offset.", { description: "Uma prova" });
  post("dois", "Revisar.", { description: "Uma prova!", faq: [] });
  write("landing-page/content/home/hero.json", { hero: { cta: { primary: "Conhecer" } } });
  write("landing-page/content/home/faq.json", [{ question: "Como comprar?", answer: "Fale com a escola." }]);
  write("landing-page/content/home/pricing.json", { pricingSection: { plans: [] } });
  write("landing-page/content/cities.json", { cities: [{ id: "teste", name: "Teste" }], services: [] });
  const report = analyze(base, now, radar);
  assert.equal(report.metadata, 2);
  assert.equal(report.landing.indexedCandidates, 0);
  assert.deepEqual(report.topics[0].scattered, ["/blog/um/"]);
  assert.deepEqual(report.topics[0].direct, []);
  assert.match(markdown(report), /frete ou prazo/);
  assert.match(markdown(report), /descrição repetida/);
  assert.match(markdown(report), /perguntas e respostas/);
});

test("seo e marketing geram diagnóstico local sem contar tráfego quando não há coleta", async t => {
  const { base, post } = fixture(t);
  post("meu-artigo", "## Antes da gráfica\nConfira o PDF.");
  for (const args of [[], ["seo"]]) {
    const log = [];
    const result = await run(args, { base, now, api: {}, log: value => log.push(value) });
    assert.equal(result.local.articles, 1);
    assert.equal(result.seo, undefined);
    assert.match(log.join("\n"), /Acervo atual/);
    assert.doesNotMatch(log.join("\n"), /0 impressões/);
  }
});

test("SEO · prioriza páginas e separa lacunas por oferta e segmento sem duplicar o termo de marca", t => {
  const { base, post, write } = fixture(t);
  write("content/settings/business.json", { brandKeywords: ["impressão offset", "papel especial", "escola local"] });
  post("um", "## Impressão offset\nUsar papel.\n\n## Modelo 300\nTeste especial.");
  post("dois", "## Impressão offset\nA folha.");
  const result = analyze(base, now, { ...radar, research: {
    segments: [{ name: "Estúdio", keyword: "encadernação" }],
    profiles: [{ company: "Fábrica", keyword: "Modelo 300" }],
  } });
  const find = term => result.topics.find(t => t.term === term);
  assert.equal(result.topics.filter(t => t.term === "impressão offset").length, 1);
  assert.match(find("impressão offset").action, /Diferenciar/);
  assert.match(find("papel especial").action, /seção/);
  assert.match(find("Modelo 300").action, /Aprimorar/);
  assert.match(find("encadernação").action, /Investigar/);
  assert.match(find("escola local").action, /landing e no catálogo/);
  assert.match(markdown(result), /Segmento · Estúdio/);
});
