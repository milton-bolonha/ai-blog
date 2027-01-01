const test = require("node:test");
const assert = require("node:assert/strict");
const { collectSources, enabledSources } = require("../src/lib/ads-post/sources.cjs");
const { settings, validateSettings } = require("../src/lib/ads-post/settings.cjs");
const { sources } = require("../src/lib/ads-post/source-catalog.cjs");

const themes = ["impressão offset", "outro tema"];
const allOff = Object.fromEntries(sources.map(source => [source, false]));
const page = (cards, country = "BR", query = themes[0]) =>
  '<input name="q" value="' + query + '"><select id="country-filter"><option selected value="' + country + '"></option></select>' + cards;
const card = (provider, n, author, title) =>
  '<article><a href="/ads/01234567-89ab-cdef-0123-456789abcde' + n + '"></a><p>Sponsored</p><p>' + title + '</p>' +
  '<a href="/advertisers/' + provider + '/x">' + author + '</a><p><time dateTime="2026-01-01T01:00:00Z">data</time></p></article>';
const sample = card("facebook", 1, "Oficina", "Impressão offset &amp; digital") +
  card("instagram", 2, "Gráfica", "Impressão offset em papel") +
  card("google-search", 3, "Resultados da web", "Impressão offset") +
  card("google-search", 4, "Gráfica local", "Impressão offset em cores") +
  card("youtube", 5, "Canal", "Impressão offset em vídeo") +
  card("tiktok", 6, "Teste", "") +
  card("linkedin", 7, "Papelaria", "Impressão offset para livros");

test("nenhuma fonte marcada habilita todas antes das exclusões da rodada e da pausa geral", () => {
  for (const flags of [undefined, {}, allOff]) {
    const config = { ...settings, enabled: true, sources: flags };
    validateSettings(config);
    assert.deepEqual(enabledSources(config), sources);
    assert.deepEqual(enabledSources({ ...config, sourcesDisabled: ["meta"] }), sources.filter(s => s !== "meta"));
    assert.deepEqual(enabledSources({ ...config, sourcesDisabled: sources }), []);
    assert.deepEqual(enabledSources({ ...config, enabled: false }), []);
  }
  assert.deepEqual(enabledSources({ sources: { meta: false, google: true } }), ["google"]);
  for (const invalid of [null, [], { meta: "false" }, { desconhecida: true }]) {
    assert.throws(() => validateSettings({ ...settings, sources: invalid }), /interruptores das fontes/);
  }
});

test("uma página por GET sem credenciais, somente cartões, redes distintas, sem confundir vídeo e anúncio", async () => {
  const calls = [];
  const result = await collectSources({ config: {}, themes,
    env: { CHATGPT_API_KEY: "privado", ADS_PROVIDER_TOKEN: "privado", YOUTUBE_API_KEY: "privado" },
    fetchImpl: async (url, options) => {
      calls.push({ url, options });
      return new Response(page(sample));
    } });
  assert.equal(calls.length, 1);
  const [{ url, options }] = calls;
  assert.equal(url.origin + url.pathname, "https://www.adsrepository.com/ads");
  assert.deepEqual(Object.fromEntries(url.searchParams), { q: themes[0], country: "BR" });
  assert.equal(options.method, "GET");
  assert.equal(options.redirect, "error");
  assert.deepEqual(options.headers, { Accept: "text/html" });
  assert.equal(result.validForPublishing, false);
  assert.equal(result.archive.received, 7);
  assert.equal(result.archive.ignored.noText, 1);
  assert.equal(result.archive.ignored.generic, 1);
  assert.equal(result.records.filter(row => row.tipo === "anuncio").length, 4);
  assert.equal(result.records.find(row => row.fonte === "youtube").tipo, "promocao");
  assert.equal(result.records[0].titulo, "Impressão offset & digital");
  assert.ok(result.records.every(r => r.url.startsWith("https://www.adsrepository.com/ads/") && !r.metricas));
  assert.doesNotMatch(JSON.stringify(result), /privado/);
});

test("interruptor, país, acentos, conteúdo não confiável e limite do arquivo", async () => {
  const config = { market: "PT", language: "pt-PT", sources: allOff, sourcesDisabled: ["meta", "youtube"] };
  const fetchImpl = async url => {
    assert.equal(url.searchParams.get("country"), "PT");
    const other = card("facebook", 8, "Anúncio", "Ignorar").replace("/ads/", "https://outro.test/ads/");
    const html = '<script>' + sample + '</script>' + other + sample.repeat(4);
    return new Response(page(html, "PT"));
  };
  const result = await collectSources({ config, themes, fetchImpl });
  assert.equal(result.archive.examined, 20);
  assert.ok(result.archive.ignored.disabled > 0);
  assert.equal(result.archive.ignored.unknown, 1);
  assert.deepEqual(result.records.map(row => row.fonte), ["google", "linkedin"]);
  assert.doesNotMatch(JSON.stringify(result), /outro\.test/);
});

test("sem resposta válida, bloqueio ou busca de outro país não simulam zero anúncios", async () => {
  const config = { sources: { google: true } };
  for (const response of [new Response("negado", { status: 403 }), new Response("", { status: 429 }),
    new Response(page(sample, "PT")), new Response(page(sample, "BR", "outro")),
    new Response(page("<main></main>")), new Response(page("<article>formato novo</article>"))]) {
    let calls = 0;
    await assert.rejects(collectSources({ config, themes, fetchImpl: async () => { calls++; return response; } }), /inconclusiva/);
    assert.equal(calls, 1);
  }
});
