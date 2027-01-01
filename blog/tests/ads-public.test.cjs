const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { tmpdir } = require("node:os");
const { run } = require("../src/lib/ads-post/cli.cjs");
const { settings } = require("../src/lib/ads-post/settings.cjs");
const { ledger } = require("../src/lib/ads-post/usage.cjs");

const args = ["--search", "palmeiras fc"];
const newsArgs = ["--news", ...args];
function testRun(t, fetchImpl, env = {}) {
  const base = fs.mkdtempSync(path.join(tmpdir(), "ads-public-"));
  t.after(() => fs.rmSync(base, { recursive: true, force: true }));
  const lines = [];
  return { env, base, fetchImpl, lines, log: line => lines.push(line) };
}

function news(title, link, date = "2026-01-10", excerpt = "") {
  return { title: { rendered: title }, link, date_gmt: date + "T12:00:00", excerpt: { rendered: excerpt } };
}

test("consulta de notícias mostra matérias e links, sem gerar texto ou consumir IA", async t => {
  const calls = [];
  const opts = testRun(t, async (url, options) => {
    calls.push({ url, options });
    if (url.hostname === "www.abigraf.org.br") return new Response(null, { status: 503 });
    if (url.hostname !== "embalagemmarca.com.br") return Response.json([]);
    return Response.json([
      news("Embalagens", url.origin + "/noticia/", "2026-03-12", "Parceria com o Palmeiras"),
      news("<b>Palmeiras</b> &amp; impressão", url.origin + "/campanha/?utm_source=teste#x", "2026-01-10"),
      news("Palmeiras &amp; impressão", url.origin + "/copia/", "2026-01-01"),
      news("Palmeiras torcida", "https://embalagemmarca.com.br.example.org/falso/"),
      news("Palmeiras torcida", "javascript:alert(1)"),
      news("Assunto sem relação", url.origin + "/outra/"),
    ]);
  }, { CHATGPT_API_KEY: "nao-usar", ADS_PROVIDER_TOKEN: "privado", YOUTUBE_API_KEY: "privado" });
  const result = await run(newsArgs, opts);
  assert.equal(calls.length, 5);
  for (const { url, options } of calls) {
    assert.equal(options.method, "GET");
    assert.equal(url.protocol, "https:");
    assert.equal(url.searchParams.get("search"), "palmeiras");
    assert.equal(options.redirect, "error");
    assert.equal(options.headers.Authorization, undefined);
    assert.doesNotMatch(url.href, /privado|nao-usar/);
  }
  const { research } = result.report;
  assert.deepEqual(research.items.map(row => row.title), ["Palmeiras & impressão", "Embalagens"]);
  assert.equal(research.items[0].date, "2026-01-10");
  assert.equal(research.items[0].url, "https://embalagemmarca.com.br/campanha/");
  assert.deepEqual(research.unavailable, ["Abigraf"]);
  const offline = research.diagnostics.find(row => row.publisher === "Abigraf");
  assert.equal(offline.status, "indisponivel");
  assert.equal(offline.received, undefined);
  const outlet = research.diagnostics.find(row => row.publisher === "EmbalagemMarca");
  assert.equal(outlet.received, 6);
  assert.equal(outlet.matched, 3);
  assert.equal(research.unique, 3);
  assert.equal(outlet.invalid, 2);
  assert.equal(research.duplicates, 1);
  assert.equal(research.unconfirmed[0].title, "Assunto sem relação");
  assert.deepEqual(result.report.calls, { analysis: 0, writing: 0 });
  assert.deepEqual(ledger(opts.base).receipts(), []);
  assert.deepEqual(fs.readdirSync(result.folder), ["relatorio.json", "resultados.txt"]);
  const out = opts.lines.join("\n");
  assert.match(out, /4\/5 portais/);
  assert.match(out, /Palmeiras & impressão/);
  assert.match(out, /não comprovam anúncios ativos/);
  assert.doesNotMatch(out, /facebook|linkedin|Assunto sem relação/);
  assert.match(fs.readFileSync(path.join(result.folder, "resultados.txt"), "utf8"), /Assunto sem relação/);
  assert.doesNotMatch(out, /javascript|falso|utm_source|<b>|privado|nao-usar/);
});

test("programação web ia · cinco GETs de notícias e nenhum pedido às bibliotecas ou à IA", async t => {
  const term = "programação web ia";
  const urls = [];
  const opts = testRun(t, async (url, options) => {
    urls.push(url.origin + url.pathname);
    assert.equal(options.method, "GET");
    assert.equal(url.searchParams.get("search"), term);
    return Response.json(url.hostname === "www.promoview.com.br"
      ? [news("Uma campanha de verão", url.origin + "/noticia/")] : []);
  }, { CHATGPT_API_KEY: "nao-usar" });
  const { folder } = await run(["--news", term], opts);
  const saved = JSON.parse(fs.readFileSync(path.join(folder, "relatorio.json"), "utf8"));
  const { diagnostics, unconfirmed, items } = saved.research;
  assert.equal(saved.source, "portais");
  assert.equal(items.length, 0);
  assert.deepEqual(urls, diagnostics.map(row => row.endpoint));
  assert.equal(urls.length, 5);
  assert.ok(urls.every(url => /\/wp-json\/wp\/v2\/(posts|ultima)$/.test(url)));
  assert.deepEqual(diagnostics.map(row => row.received), [0, 1, 0, 0, 0]);
  assert.ok(diagnostics.every(row => row.matched === 0 && row.method === "GET" && row.status === "ok"));
  assert.equal(unconfirmed.length, 1);
  assert.equal(saved.libraries, undefined);
  assert.deepEqual(saved.calls, { analysis: 0, writing: 0 });
  const log = opts.lines.join("\n");
  assert.match(log, /Uma campanha de verão/);
  assert.match(log, /5\/5 portais responderam · 0 repetições · 0 notícias distintas/);
  assert.doesNotMatch(log, /0 anúncios|Pesquisa de anúncios|nao-usar/);
});

test("GET sem token confirma pesquisa vazia antes de oferecer links manuais, sem IA nem notícias", async t => {
  const term = "programação web ia";
  let requests = 0;
  const opts = testRun(t, () => {
    requests++;
    return new Response('<input name="q" value="programação web ia"><select id="country-filter"><option value="BR" selected></option></select>No ads found');
  }, { CHATGPT_API_KEY: "nao-usar" });
  const { report } = await run(["--search", term], opts);
  assert.equal(requests, 1);
  assert.equal(report.source, "publico");
  assert.equal(report.completed, true);
  assert.equal(report.research, undefined);
  const { libraries } = report;
  assert.ok(libraries.every(row => row.estado === "manual"));
  const params = name => new URL(libraries.find(row => row.fonte === name).url).searchParams;
  assert.equal(params("meta").get("q"), term);
  assert.equal(params("meta").get("search_type"), "keyword_unordered");
  assert.equal(params("linkedin").get("keyword"), term);
  assert.equal(params("linkedin").get("countries"), "BR");
  assert.equal(params("tiktok").get("query_type"), "1");
  assert.match(opts.lines.join("\n"), /GET Ad Repository/);
  assert.doesNotMatch(opts.lines.join("\n"), /notícias|portais|nao-usar/);
});

test("sem chave de IA o terminal exibe anúncios do arquivo público mesmo com a cota de IA zerada", async t => {
  const opts = testRun(t, async () => new Response(
    '<input name="q" value="palmeiras fc"><select id="country-filter"><option value="BR" selected></option></select>' +
    '<article><a href="/ads/11111111-2222-3333-4444-555555555555"></a>' +
    '<a href="/advertisers/linkedin/empresa">Empresa</a><p>Camisas Palmeiras FC</p></article>'));
  const { folder, report } = await run(args, { ...opts, config: { ...settings, maxDaily: 0, sources: {} } });
  assert.equal(report.matches[0].title, "Camisas Palmeiras FC");
  assert.equal(report.eligible, 0);
  assert.equal(report.method, "GET");
  assert.equal(report.source, "publico");
  assert.equal(report.calls.analysis, 0);
  assert.match(opts.lines.join("\n"), /Camisas Palmeiras FC/);
  assert.match(fs.readFileSync(path.join(folder, "resultados.txt"), "utf8"), /www\.adsrepository\.com\/ads\/11111111/);
  assert.deepEqual(ledger(opts.base).receipts(), []);
});

test("pesquisa complementar respeita país, agenda, CMS, título e desligamento de portais", async t => {
  let calls = 0;
  const opts = testRun(t, async () => {
    calls++;
    return new Response('<input name="q" value="palmeiras fc"><select id="country-filter"><option value="BR" selected></option></select>No ads found');
  });
  await assert.rejects(run([...newsArgs, "--disable", "portais"], opts), /desativados/);
  await assert.rejects(run([...newsArgs, "--titles"], opts), /manual/);
  await assert.rejects(run(newsArgs, { ...opts, env: { GITHUB_ACTIONS: "true" } }), /terminal/);
  await assert.rejects(run([...args, "--title", "Como preparar uma capa para impressão?"], opts), /CHATGPT_API_KEY/);
  await assert.rejects(run(newsArgs, { ...opts, config: { ...settings, market: "PT", language: "pt-PT" } }), /desativados/);
  await assert.rejects(run(args, { ...opts, env: { GITHUB_ACTIONS: "true" } }), /CHATGPT_API_KEY/);
  await assert.rejects(run(["--scheduled"], { ...opts, config: { ...settings, scheduleEnabled: true },
    queue: () => [{ requestId: "pesquisa", state: "ready", mode: "theme", theme: "Palmeiras", generateAt: "2025-01-01T10:00Z" }] }), /CHATGPT_API_KEY/);
  assert.equal(calls, 0);
  const result = await run([...args, "--disable", "meta,linkedin"], opts);
  assert.equal(calls, 1);
  assert.equal(result.report.research, undefined);
  assert.deepEqual(result.report.libraries.map(l => l.fonte), ["google", "tiktok"]);
  assert.doesNotMatch(opts.lines.join("\n"), /META_AD_LIBRARY_TOKEN|linkedin|facebook/);
});

test("portais indisponíveis não simulam uma busca vazia ou um resultado de anúncios", async t => {
  const opts = testRun(t, async () => { throw new Error("detalhe-privado"); });
  await assert.rejects(run(newsArgs, opts), /conexão/);
  const out = opts.lines.join("\n");
  assert.match(out, /inconclusiva/);
  assert.doesNotMatch(out, /detalhe-privado/);
  assert.deepEqual(ledger(opts.base).receipts(), []);
});

test("fonte de anúncios configurada mostra peças reais antes da triagem da escola, sem misturar portais", async t => {
  let calls = 0;
  const opts = testRun(t, async () => {
    calls++;
    return Response.json({ data: [
      { id: "123456", page_name: "Loja", ad_creative_link_titles: ["Palmeiras FC camisas"] },
      { id: "123457", page_name: "Sem texto" },
    ] });
  }, { META_AD_LIBRARY_TOKEN: "privado" });
  const { report } = await run(args, opts);
  assert.equal(calls, 1);
  assert.equal(report.eligible, 0);
  assert.equal(report.method, "GET");
  assert.deepEqual(report.metaResults, [{ term: "palmeiras fc", received: 2, retained: 1 }]);
  assert.equal(report.adsWithText, 1);
  assert.equal(report.skipped.foraDaEscola, 1);
  assert.equal(report.research, undefined);
  assert.match(opts.lines.join("\n"), /Palmeiras FC camisas/);
  assert.deepEqual(ledger(opts.base).receipts(), []);
});

test("pesquisa conserva acentos e mostra até dez referências recentes sem duplicar o título", async t => {
  const opts = testRun(t, async url => {
    const rows = Array.from({ length: 18 }, (_, i) => news("Impressão offset " + i,
      url.origin + "/noticia-" + i, "2026-02-" + String(i + 1).padStart(2, "0")));
    return Response.json(rows);
  });
  const result = await run(["--news", "--search", "impressão offset"], opts);
  const { items, term } = result.report.research;
  assert.equal(term, "impressão offset");
  assert.equal(items.length, 18);
  assert.equal(result.report.research.unique, 18);
  assert.equal(items[0].date, "2026-02-18");
  assert.equal(items.at(-1).date, "2026-02-01");
  assert.equal(opts.lines.filter(line => /^\d+\. Impressão/.test(line)).length, 10);
  assert.match(fs.readFileSync(path.join(result.folder, "resultados.txt"), "utf8"), /18\. Impressão offset 0/);
});

test("65 notícias sem confirmação continuam visíveis e ficam disponíveis para conferência", async t => {
  const opts = testRun(t, async url => {
    const length = url.hostname.includes("abigraf") ? 5 : url.hostname.includes("embalagem") ? 0 : 20;
    return Response.json(Array.from({ length }, (_, i) =>
      news("Programação do evento " + url.hostname.replace(/^www\./, "") + " " + i, url.origin + "/" + i)));
  });
  const { folder, report } = await run(["--news", "programação web"], opts);
  assert.equal(report.research.items.length, 0);
  assert.equal(report.research.unconfirmed.length, 65);
  assert.match(opts.lines.join("\n"), /parcial · programacao/);
  const file = fs.readFileSync(path.join(folder, "resultados.txt"), "utf8");
  assert.equal(file.match(/^\d+\. Programação/gm).length, 65);
  assert.equal(report.eligible, undefined);
});

test("busca mostra primeiro o anúncio do termo mesmo fora do setor, e preserva os demais à parte", async t => {
  const opts = testRun(t, async () => Response.json({ data: [
    { id: "234567", page_name: "A", ad_creative_link_titles: ["Programação de eventos"] },
    { id: "234568", page_name: "B", ad_creative_link_titles: ["Programação web"], ad_creative_bodies: ["Curso de verão"] },
  ] }), { META_AD_LIBRARY_TOKEN: "privado" });
  const { folder, report } = await run(["--search", "programação web"], opts);
  const out = opts.lines.join("\n");
  assert.equal(report.matches.length, 1);
  assert.equal(report.other.length, 1);
  assert.match(out, /Programação web/);
  assert.match(out, /Curso de verão/);
  assert.doesNotMatch(out, /privado|notícias|Programação de eventos/);
  assert.match(fs.readFileSync(path.join(folder, "resultados.txt"), "utf8"), /Programação de eventos/);
});

test("uma busca de três termos não usa anúncios parciais na geração, mesmo com IA habilitada", async t => {
  let requests = 0;
  const opts = testRun(t, async () => {
    requests++;
    return Response.json({ data: ["A", "B"].map((name, i) => ({
      id: String(90000 + i), page_name: name, ad_creative_link_titles: ["Impressão offset " + name],
    })) });
  }, { CHATGPT_API_KEY: "nao-usar", META_AD_LIBRARY_TOKEN: "privado" });
  const { report } = await run(["--search", "impressão offset livros"], opts);
  assert.equal(requests, 1);
  assert.equal(report.matches.length, 0);
  assert.equal(report.other.length, 2);
  assert.equal(report.eligible, 0);
  assert.equal(report.calls.analysis, 0);
  assert.equal(report.skipped.foraDaPauta, 2);
});
