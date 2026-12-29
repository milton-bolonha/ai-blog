const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { tmpdir } = require("node:os");
const { collectSources, SourceInputError } = require("../src/lib/ads-post/sources.cjs");
const { adMetrics, topAds } = require("../src/lib/ads-post/metrics.cjs");

test("métricas comparam só contagens informadas da mesma fonte e período", () => {
  const period = { pais: "BR", inicio: "2026-11-01", fim: "2026-11-30" };
  const metricas = adMetrics({ ...period, cliques: 4, curtidas: null, visitas: -1, views: 50, ctr: 0.8 });
  assert.deepEqual(metricas, { ...period, cliques: 4 });
  assert.equal(adMetrics({ ...period, cliques: 5, pais: "PT" }), undefined);
  assert.equal(adMetrics({ ...period, cliques: 5, fim: "2026-11-31" }), undefined);
  assert.equal(adMetrics({ ...period, visitas: "20K", curtidas: 1.4, cliques: 1e24 }), undefined);
  assert.deepEqual(topAds([
    { fonte: "meta", metricas }, { fonte: "google", metricas }, { fonte: "meta", metricas, origem: "amostra" },
    { fonte: "meta", metricas: { ...metricas, inicio: "2026-11-02" } },
    { fonte: "meta", metricas: adMetrics({ ...period, curtidas: 4 }) },
  ]), []);
});

const config = { sources: { meta: true, google: true, youtube: true, youtubeGeral: true } };
const env = { ADS_PROVIDER_URL: "https://ads.example/api", ADS_PROVIDER_TOKEN: "test-provider", YOUTUBE_API_KEY: "test-youtube" };
const themes = ["Adesivo de vitrine"];
function fixture(t, extension, text) {
  const dir = fs.mkdtempSync(path.join(tmpdir(), "ads-test-"));
  const file = path.join(dir, "referencias." + extension);
  fs.writeFileSync(file, text);
  t.after(() => { fs.unlinkSync(file); fs.rmdirSync(dir); });
  return file;
}

test("lote do Radar sem provedor usa só fontes autorizadas e respeita o desligamento", async () => {
  let calls = 0;
  const args = { config, themes, fetchImpl: () => { calls++; }, env: {
    ADS_RADAR_JSON: JSON.stringify({ versao: 2, validoAte: "2099-01-01T00:00Z",
      lotes: [{ fonte: "meta", registros: [{ titulo: "Adesivo" }] }] }),
  } };
  const { records } = await collectSources(args);
  assert.equal(calls, 0);
  assert.equal(records.length, 1);
  assert.equal(records[0].origem, "lote");
  const off = await collectSources({ ...args, env, config: { ...config, enabled: false } });
  assert.equal(calls, 0);
  assert.deepEqual(off.records, []);
  assert.ok(off.statuses.every(s => s.estado === "desligada" && !s.manualUrl));
});

test("Radar v2 preserva ID longo e temas, isola amostra e remove contatos e URL não confiável", async t => {
  const input = fixture(t, "json", JSON.stringify({ versao: 2, resumo: { anuncios: 999 },
    lotes: [
      { fonte: "meta", tema: "Prova", registros: [{ id: "LONG", texto: "Adesivo (11) 99999-1234 email@example.org https://example.org", url: "javascript:x" }] },
      { fonte: "meta", tema: "Arquivo", registros: [{ id: "LONG", titulo: "Prova" }] },
      { fonte: "google", origem: "amostra", registros: [{ titulo: "Outro anúncio" }] },
    ] }).replaceAll('"LONG"', "12345678901234567891"));
  const { records } = await collectSources({ config, input, env });
  assert.equal(records.length, 1);
  assert.equal(records[0].id, "12345678901234567891");
  assert.deepEqual(records[0].temas, ["Prova", "Arquivo"]);
  assert.doesNotMatch(JSON.stringify(records), /99999|@|example\.org|javascript:/);
});

test("CSV, TSV e arquivos rejeitados sem vazar conteúdo ou caminho", async t => {
  for (const sep of [";", ",", "\t"]) {
    const input = fixture(t, sep === "\t" ? "tsv" : "csv",
      "\ufeffFonte|Título|Autor\r\nMeta|\"Anúncio|\"\"vitrine\"\"\npara imprimir\"|Gráfica".replaceAll("|", sep));
    const { records } = await collectSources({ config, input });
    assert.equal(records[0].titulo, 'Anúncio' + (sep === "\t" ? " " : sep) + '"vitrine" para imprimir');
    assert.equal(records[0].autor, "Gráfica");
  }
  for (const input of ["https://invalido.example/a.csv", fixture(t, "json", "{"), fixture(t, "csv", "fonte,titulo\nmeta,\"teste"),
    fixture(t, "json", '{"versao":2,"lotes":[{"fonte":"meta","registros":[{"texto":"<script>"}]}]}')]) {
    await assert.rejects(collectSources({ config, input }), e => e instanceof SourceInputError &&
      e.code === "ADS_INPUT_INVALID" && !e.message.includes(input));
  }
});

test("fornecedor respeita seleção, limites e ausência de acesso às chaves de outras fontes", async () => {
  const calls = [];
  const enabled = { sources: { meta: true, google: true }, sourcesDisabled: ["google"] };
  const { records, statuses } = await collectSources({ env, themes, config: enabled, live: true,
    fetchImpl: async (url, options) => {
      calls.push([String(url), options]);
      return Response.json({ versao: 2, lotes: [
        { fonte: "google", registros: [{ titulo: "Ignorado" }] },
        { fonte: "meta", registros: Array.from({ length: 24 }, (_, i) => ({ id: String(i), titulo: "Vitrine " + i })) },
      ] });
    } });
  assert.equal(calls.length, 1);
  const [[url, options]] = calls;
  assert.equal(url, env.ADS_PROVIDER_URL);
  assert.equal(options.redirect, "error");
  assert.equal(options.method, "POST");
  assert.deepEqual(JSON.parse(options.body), { pais: "BR", idioma: "pt-BR", temas: themes, fontes: ["meta"], limitePorFonte: 20 });
  assert.equal(options.headers.Authorization, "Bearer " + env.ADS_PROVIDER_TOKEN);
  assert.equal(records.length, 24); // O pedido indica 20. O corte editorial ocorre após filtrar.
  assert.ok(records.every(r => r.fonte === "meta"));
  assert.ok(statuses.some(s => s.fonte === "meta" && s.estado === "api"));
  assert.doesNotMatch(JSON.stringify(statuses), /test-provider|test-youtube/);
});

test("YouTube usa o país e o idioma pesquisados e privilegia promoção declarada sobre vídeo geral", async () => {
  const urls = [];
  const site = { ...config, market: "MX", language: "es-MX" };
  const { records, statuses } = await collectSources({ config: site, env, themes, fetchImpl: async url => {
    urls.push(url);
    if (url.hostname === "ads.example") return Response.json({ versao: 2, pais: "MX", idioma: "es-MX",
      lotes: [{ fonte: "google", registros: [{ titulo: "Adhesivos" }] }] });
    return Response.json({ items: [{ id: { videoId: "abcdefghijk" }, snippet: { title: "Exemplo" } }] });
  } });
  assert.equal(urls.length, 3);
  assert.ok(urls.slice(1).every(url => url.searchParams.get("regionCode") === "MX" &&
    url.searchParams.get("relevanceLanguage") === "es"));
  assert.ok(urls.some(url => url.searchParams.get("videoPaidProductPlacement") === "true"));
  assert.equal(records.length, 2);
  assert.equal(records[1].tipo, "promocao");
  assert.equal(new URL(statuses.find(s => s.fonte === "meta").manualUrl).searchParams.get("country"), "MX");
});

test("GET transmite listas repetidas, credencial só no cabeçalho, e descarta posição sem origem confiável", async () => {
  const calls = [];
  const topics = ["Impressão & papel + cor", "Faca de corte"];
  const { records } = await collectSources({ themes: topics, env: { ...env, ADS_PROVIDER_METHOD: "GET" },
    config: { market: "PT", language: "pt-PT", sources: { meta: true, google: true } },
    fetchImpl: async (url, options) => {
      calls.push({ url, options });
      return Response.json({ versao: 2, pais: "PT", idioma: "pt-PT", lotes: [
        { fonte: "google", registros: [{ titulo: "Corte de rótulos", id: "CR678", position: 1,
          url: "https://adstransparency.google.com/advertiser/AR123/creative/CR678?region=BR",
          metricas: { pais: "PT", inicio: "2026-01-01", fim: "2026-01-02", cliques: 17 } }] },
      ] });
    } });
  assert.equal(calls.length, 1);
  const [{ url, options }] = calls;
  assert.equal(options.method, "GET");
  assert.ok(!Object.hasOwn(options, "body"));
  assert.equal(options.redirect, "error");
  assert.equal(options.headers.Authorization, "Bearer " + env.ADS_PROVIDER_TOKEN);
  assert.doesNotMatch(url.href, /test-provider|test-youtube/);
  assert.equal(url.searchParams.get("pais"), "PT");
  assert.equal(url.searchParams.get("idioma"), "pt-PT");
  assert.equal(url.searchParams.get("limitePorFonte"), "20");
  assert.deepEqual(url.searchParams.getAll("temas"), topics);
  assert.deepEqual(url.searchParams.getAll("fontes"), ["meta", "google"]);
  assert.equal(records.length, 1);
  assert.equal(records[0].metricas.cliques, 17);
  assert.match(records[0].url, /\?region=PT$/);
  assert.equal(records[0].position, undefined);
});

test("isola países, idiomas, amostras e métricas no documento, lote e peça antes do limite da fonte", async t => {
  const site = { ...config, market: "US", language: "en-US" };
  const doc = { versao: 2, lotes: [
    { fonte: "meta", pais: "BR", idioma: "pt-BR", registros: [{ titulo: "Brasil", pais: "US", idioma: "en-US" }] },
    { fonte: "meta", pais: "US", idioma: "es-US", registros: [{ titulo: "Outro idioma" }] },
    { fonte: "meta", registros: [{ titulo: "Sem país" }] },
    { fonte: "meta", pais: "US", idioma: "en-US", registros: [
      ...Array.from({ length: 21 }, () => ({ titulo: "Amostra", origem: "mock" })),
      { titulo: "Outro país", country: "CA" }, { titulo: "Outro idioma", language: "es-US" },
      { titulo: "Teste", isMock: true }, { titulo: "Teste", amostra: true },
      { titulo: "Flyer printing", metricas: { pais: "BR", inicio: "2026-01-01", fim: "2026-01-02", cliques: 21 } },
    ] },
  ] };
  const { records, statuses } = await collectSources({ config: site, input: fixture(t, "json", JSON.stringify(doc)) });
  assert.deepEqual(records.map(r => [r.pais, r.idioma, r.titulo, r.metricas]), [["US", "en-US", "Flyer printing", undefined]]);
  const status = statuses.find(s => s.fonte === "meta");
  assert.equal(status.foraDoMercado, 5);
  assert.equal(status.amostrasIgnoradas, 23);
  const input = fixture(t, "json", JSON.stringify({ ...doc, pais: "CA" }));
  await assert.rejects(collectSources({ config: site, input }), /país ou idioma/);
  const sheet = fixture(t, "csv", "fonte,title,country,language\nmeta,Print,US,en-US\nmeta,Teste,BR,pt-BR");
  const table = await collectSources({ config: site, input: sheet });
  assert.deepEqual(table.records.map(row => row.titulo), ["Print"]);
});

test("falhas, amostras e resultados vazios são distinguíveis, sem custo complementar ou fallback", async () => {
  const lot = { fonte: "meta", registros: [{ titulo: "Adesivo" }] };
  for (const [body, status, expected] of [
    [{}, 429, "limite"], [{}, 403, "sem_chave"], [{}, 500, "erro"],
    [{ error: "test-provider", lotes: [] }, 200, "erro"],
    [{ lotes: [{ ...lot, estado: "erro" }] }, 200, "erro"],
    [{ lotes: [lot], pais: "PT" }, 200, "erro"], [{ lotes: [lot], mock: true }, 200, "erro"],
    [{ lotes: [lot], origem: "amostra" }, 200, "erro"], [{ lotes: [] }, 200, "vazio"],
  ]) {
    const calls = [];
    const { records, statuses } = await collectSources({ config, themes, env: { ...env, ADS_RADAR_JSON: JSON.stringify({ versao: 2, lotes: [lot] }) },
      fetchImpl: async url => {
        calls.push(String(url));
        return Response.json({ versao: 2, ...body }, { status });
      } });
    assert.deepEqual(calls, [env.ADS_PROVIDER_URL]);
    assert.equal(statuses.find(s => s.fonte === "meta").estado, expected);
    assert.equal(statuses.find(s => s.fonte === "youtube").estado, "pulado");
    assert.deepEqual(records, []);
    assert.doesNotMatch(JSON.stringify(statuses), /test-provider|test-youtube|fake/);
  }
});

test("sem credenciais não há fallback para amostra e o fornecedor só pode usar HTTPS externo", async () => {
  let calls = 0;
  for (const endpoint of ["", "http://ads.example/", "https://127.0.0.1/", "https://user:pass@ads.example/"]) {
    const result = await collectSources({ config, env: { ADS_PROVIDER_URL: endpoint }, themes, fetchImpl: () => { calls++; } });
    assert.deepEqual(result.records, []);
    assert.equal(result.statuses.find(s => s.fonte === "meta").estado, endpoint ? "erro" : "manual");
  }
  const result = await collectSources({ config, env: { ...env, ADS_PROVIDER_METHOD: "PUT" }, themes, fetchImpl: () => { calls++; } });
  assert.equal(result.statuses.find(s => s.fonte === "meta").estado, "erro");
  assert.equal(calls, 0);
});

test("Meta respeita o interruptor, os temas e a região, sem confundir alcance e engajamento", async () => {
  const env = { META_AD_LIBRARY_TOKEN: "teste-meta" };
  const config = { sources: { meta: true, google: true }, language: "pt-PT", market: "PT" };
  const themes = ["Adesivo de vitrine", "Papel couché", "Papel couché"];
  const calls = [];
  const fetchImpl = async url => {
    calls.push(url.searchParams.get("search_terms"));
    const item = { id: "999999999999999999", page_name: "Teste", ad_delivery_start_time: "2026-01-01",
      ad_creative_bodies: ["Adesivo de vitrine"], total_reach_by_location: [{ key: "EU", value: 20100 }, { key: "BR", value: 2000 }] };
    return Response.json({ data: [item, { ...item, id: "2", bylines: "Financiador" },
      { ...item, id: "3", ad_creative_bodies: [] }] });
  };
  const args = { config, env, themes, fetchImpl };
  const result = await collectSources(args);
  assert.deepEqual(calls, themes.slice(0, 2));
  assert.equal(result.records.length, 1);
  assert.deepEqual(result.records[0].temas, calls);
  assert.equal(result.records[0].metricas, undefined);
  assert.equal(result.statuses.find(s => s.fonte === "google").estado, "manual");
  const off = await collectSources({ ...args, config: { ...config, sourcesDisabled: ["meta"] } });
  assert.equal(off.records.length, 0);
  assert.equal(calls.length, 2);
});
