const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { tmpdir } = require("node:os");
const { run } = require("../src/lib/ads-post/cli.cjs");
const { settings } = require("../src/lib/ads-post/settings.cjs");
const { ledger } = require("../src/lib/ads-post/usage.cjs");

const args = ["--search", "palmeiras fc"];
function testRun(t, fetchImpl, env = {}) {
  const base = fs.mkdtempSync(path.join(tmpdir(), "ads-public-"));
  t.after(() => fs.rmSync(base, { recursive: true, force: true }));
  const lines = [];
  return { env, base, fetchImpl, lines, log: line => lines.push(line) };
}

function news(title, link, date = "2026-01-10", excerpt = "") {
  return { title: { rendered: title }, link, date_gmt: date + "T12:00:00", excerpt: { rendered: excerpt } };
}

test("consulta manual sem token mostra matérias e links, sem gerar texto ou consumir IA", async t => {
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
  const result = await run(args, opts);
  assert.equal(calls.length, 5);
  for (const { url, options } of calls) {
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
  assert.deepEqual(result.report.calls, { analysis: 0, writing: 0 });
  assert.deepEqual(ledger(opts.base).receipts(), []);
  assert.deepEqual(fs.readdirSync(result.folder), ["relatorio.json"]);
  const out = opts.lines.join("\n");
  assert.match(out, /4\/5 portais/);
  assert.match(out, /Palmeiras & impressão/);
  assert.match(out, /não comprovam anúncios ativos/);
  assert.match(out, /country=BR&q=palmeiras%20fc/);
  assert.doesNotMatch(out, /javascript|falso|utm_source|<b>|privado|nao-usar/);
});

test("pesquisa complementar respeita país, agenda, CMS, título e desligamento de portais", async t => {
  let calls = 0;
  const opts = testRun(t, async () => { calls++; return Response.json([]); });
  await assert.rejects(run([...args, "--disable", "portais"], opts), /Sem pesquisa/);
  await assert.rejects(run([...args, "--title", "Como preparar uma capa para impressão?"], opts), /Sem pesquisa/);
  await assert.rejects(run(args, { ...opts, config: { ...settings, market: "PT", language: "pt-PT" } }), /Sem pesquisa/);
  await assert.rejects(run(args, { ...opts, env: { GITHUB_ACTIONS: "true" } }), /Sem pesquisa/);
  await assert.rejects(run([], { ...opts, config: { ...settings, mode: "theme", theme: "Palmeiras" } }), /Sem pesquisa/);
  await assert.rejects(run(["--scheduled"], { ...opts, config: { ...settings, scheduleEnabled: true },
    queue: () => [{ requestId: "pesquisa", state: "ready", mode: "theme", theme: "Palmeiras", generateAt: "2025-01-01T10:00Z" }] }), /Sem pesquisa/);
  assert.equal(calls, 0);
  const result = await run([...args, "--disable", "meta,linkedin"], opts);
  assert.equal(result.report.research.items.length, 0);
  assert.deepEqual(result.report.research.unavailable, []);
  assert.deepEqual(result.report.research.libraries.map(l => l.fonte), ["google", "tiktok"]);
  assert.doesNotMatch(opts.lines.join("\n"), /META_AD_LIBRARY_TOKEN|linkedin|facebook/);
});

test("portais indisponíveis não simulam uma busca vazia ou um resultado de anúncios", async t => {
  const opts = testRun(t, async () => { throw new Error("detalhe-privado"); });
  await assert.rejects(run(args, opts), /conexão/);
  const out = opts.lines.join("\n");
  assert.match(out, /inconclusiva/);
  assert.doesNotMatch(out, /detalhe-privado/);
  assert.deepEqual(ledger(opts.base).receipts(), []);
});

test("fonte de anúncios configurada mostra peças reais antes da triagem da escola, sem misturar portais", async t => {
  let calls = 0;
  const opts = testRun(t, async () => {
    calls++;
    return Response.json({ data: [{ id: "123456", page_name: "Loja", ad_creative_link_titles: ["Palmeiras FC camisas"] }] });
  }, { META_AD_LIBRARY_TOKEN: "privado" });
  const { report } = await run(args, opts);
  assert.equal(calls, 1);
  assert.equal(report.eligible, 0);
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
  const result = await run(["--search", "impressão offset"], opts);
  const { items, term } = result.report.research;
  assert.equal(term, "impressão offset");
  assert.equal(items.length, 10);
  assert.equal(items[0].date, "2026-02-18");
  assert.equal(items.at(-1).date, "2026-02-09");
});
