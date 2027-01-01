const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const yaml = require("js-yaml");
const matter = require("gray-matter");
const { generate } = require("../src/lib/ads-post/index.cjs");
const { root, settings: defaults, scheduled, brief } = require("../src/lib/ads-post/settings.cjs");
const { run, options } = require("../src/lib/ads-post/cli.cjs");
const { ledger } = require("../src/lib/ads-post/usage.cjs");
const { offline, examples } = require("./fixtures/ads.cjs");
const { filterRecords } = require("../src/lib/ads-post/selection.cjs");
const { catalog } = require("../src/lib/ads-post/article.cjs");

const settings = { ...defaults, themes: ["Adesivo de vitrine"] };
const now = new Date("2030-06-03T11:17:00Z");

const title = "Adesivo de vitrine por dentro ou por fora? Como preparar a arte";
function response(body) {
  const name = body.response_format.json_schema.name;
  const data = JSON.parse(body.messages[1].content);
  const result = name === "selecao"
    ? { candidates: offline.choose({ ...data, maxCandidates: data.request.title ? 1 : 3 }) }
    : offline.write({ winner: data });
  return Response.json({ choices: [{ finish_reason: "stop", message: { content: JSON.stringify(result) } }] });
}
const fake = { now, config: settings, log() {}, beforeAI() {},
  env: { ADS_PROVIDER_URL: "https://exemplo.test/lotes", CHATGPT_API_KEY: "teste" },
  fetchImpl: async (url, options) => {
    if (String(url) === fake.env.ADS_PROVIDER_URL) return Response.json({ versao: 2, lotes: examples() });
    assert.equal(url, "https://api.openai.com/v1/chat/completions");
    return response(JSON.parse(options.body));
  },
};
const items = [
  { titulo: "Adesivo de vitrine transparente", autor: "Oficina A", texto: "Prova da impressão com leitura pela rua." },
  { titulo: "Adesivo de vitrine pelo lado de dentro", autor: "Oficina B", texto: "Impressão espelhada." },
];

function temp(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ads-test-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test("ads · script raiz, geração padrão com IA, rascunho do blog e relatório", async t => {
  assert.equal(require("../../package.json").scripts["ads:post"], "node blog/src/lib/ads-post/cli.cjs");
  const base = temp(t);
  const first = await run([], { ...fake, base });
  const second = await run([], { ...fake, base });
  assert.notEqual(first.folder, second.folder);
  assert.equal(first.report.winner.title, title);
  assert.deepEqual(first.report.calls, { analysis: 1, writing: 1 });
  assert.equal(first.report.eligible, 3);
  assert.equal(first.report.choices.length, 3);
  assert.equal(first.report.winner.attraction, 19);
  assert.match(first.report.winner.interest, /invertido/);
  assert.equal(first.report.winner.format, "tutorial");
  const files = fs.readdirSync(first.folder);
  assert.deepEqual(files.sort(), [first.report.winner.slug + ".jpg", first.report.winner.slug + ".md", "relatorio.json"]);
  const { data, content } = matter(first.markdown);
  assert.equal(data.draft, true);
  assert.equal(data.title, title);
  assert.ok(data.faq.length && data.image && data.tags.length);
  assert.match(content, /## Desenhe/);
  assert.match(content, /\/blog\/workshop\//);
  assert.doesNotMatch(first.markdown, /Exemplo [ABC]|demo-/);
  assert.equal(ledger(base).receipts().length, 2);
  assert.equal(data.adsMarket, "BR");
  assert.equal(data.adsLanguage, "pt-BR");
  assert.ok(data.imageAlt && data.image.endsWith(first.report.winner.slug + ".jpg"));
});

test("ads · tema, título literal, data, fontes e só sugestões", async t => {
  const opts = { ...fake, base: temp(t), config: { ...settings, maxDaily: 6 } };
  const fixed = "Como imprimir adesivo de vitrine com leitura pela rua?";
  const result = await run(["--title", fixed, "--publish-at", "2030-07-10T08:30:00-03:00", "--disable", "google"], opts);
  assert.equal(result.report.eligible, 2);
  assert.equal(result.report.choices.length, 1);
  assert.equal(matter(result.markdown).data.title, fixed);
  assert.equal(matter(result.markdown).data.date, "2030-07-10T11:30:00.000Z");
  const tips = await run(["--search", "adesivo de vitrine", "--titles"], opts);
  assert.equal(tips.report.calls.writing, 0);
  assert.ok(tips.report.winner && !tips.markdown);
  assert.equal((await run(["--search", "encadernação de livros"], opts)).report.calls.analysis, 0);
  assert.equal((await run(["--disable", "meta"], opts)).report.calls.analysis, 0);
  assert.throws(() => options(["--scheduled", "--title", fixed]));
  assert.throws(() => options(["--publish"]));
  assert.throws(() => options(["--theme", "antigo", "--search", "novo"]));
  assert.throws(() => options(["--search", "  "]));
  await assert.rejects(run(["--title", "a\nb"], opts));
  await assert.rejects(run(["--disable", "nenhuma"], opts));
});

test("ads · filtra falsos positivos do papel e do ponto e não ignora o acervo", async () => {
  const rows = [...items, { autor: "Outro", titulo: "", texto: "Sua empresa ainda faz ponto no papel?" }]
    .map(r => ({ ...r, categoria: "", tipo: "anuncio" }));
  assert.equal(filterRecords(rows, brief(settings)).ads.length, 2);
  const existing = { slug: "anterior", title };
  const one = await generate({ ...fake, inventory: [existing] });
  assert.equal(one.report.winner.index, 1);
  const none = await generate({ ...fake, inventory: [existing], overrides: { mode: "fixedTitle", title } });
  assert.equal(none.report.calls.analysis, 0);
  const weak = await generate({ ...fake, fetchImpl: async (url, opts) => {
    if (String(url) === fake.env.ADS_PROVIDER_URL) return fake.fetchImpl(url, opts);
    const data = JSON.parse(JSON.parse(opts.body).messages[1].content);
    return Response.json({ choices: [{ finish_reason: "stop", message: { content:
      JSON.stringify({ candidates: offline.choose({ ...data, maxCandidates: 3 }).slice(2) }) } }] });
  } });
  assert.equal(weak.report.calls.writing, 0);
  assert.ok(catalog(now).some(p => p.available));
});

test("ads · a raiz gera diretamente e dispensa modos e arquivos manuais", async () => {
  const { scripts } = require("../../package.json");
  assert.equal(scripts.ads, undefined);
  assert.equal(scripts["ads:ads"], "node .workspace/scripts/ads-criativos.cjs");
  assert.equal(scripts["ads:gerar"], undefined);
  assert.equal(scripts["ads:titulos"], scripts["ads:post"] + " --titles");
  const lines = [];
  await run(["--help"], { ...fake, log: line => lines.push(line) });
  assert.match(lines.join("\n"), /npm run ads:post +Buscar anúncios/);
  assert.doesNotMatch(lines.join("\n"), /offline|ads:gerar|--input|--theme|--real|--suggest-only/);
  for (const old of ["--ai", "--real", "--input", "--theme", "--suggest-only"]) assert.throws(() => options([old]));
});

test("ads · pré-checagem não consulta redes sem fonte, chave ou saldo", async t => {
  const base = temp(t);
  let requests = 0;
  const opts = { ...fake, base, fetchImpl() { requests++; throw new Error(); } };
  const env = { ADS_PROVIDER_URL: "https://exemplo.test/lotes", CHATGPT_API_KEY: "teste", YOUTUBE_API_KEY: "teste" };
  await assert.rejects(run(["--titles"], { ...opts, env: { YOUTUBE_API_KEY: "teste" } }), /CHATGPT_API_KEY/);
  await assert.rejects(run([], { ...opts, env: { ...env, CHATGPT_API_KEY: "" } }), /CHATGPT_API_KEY/);
  await assert.rejects(run(["--disable", "meta,google,tiktok,linkedin"], { ...opts, env }), /Habilite/);
  await assert.rejects(run([], { ...opts, env, config: { ...settings, maxDaily: 0 } }), /Limite/);
  assert.equal(requests, 0);
  assert.deepEqual(ledger(base).receipts(), []);
});

test("ads · distingue falha de acesso, limite, indisponibilidade e consulta vazia", async t => {
  const base = temp(t);
  const env = { ADS_PROVIDER_URL: "https://exemplo.test/lotes", CHATGPT_API_KEY: "teste", YOUTUBE_API_KEY: "teste" };
  const called = [];
  for (const [status, message] of [[403, /Acesso recusado/], [429, /Limite de consultas/], [503, /não respondeu/], [200]]) {
    const result = run([], { ...fake, base, env, fetchImpl: async url => {
      called.push(String(url));
      return Response.json({ versao: 2, lotes: [] }, { status });
    } });
    if (message) await assert.rejects(result, message);
    else assert.match((await result).report.message, /Sem anúncios válidos/);
  }
  assert.deepEqual(called, Array(4).fill(env.ADS_PROVIDER_URL));
  assert.deepEqual(ledger(base).receipts(), []);
});

test("ads · integração simulada do provedor até o contrato de entrega da Action", async t => {
  const base = temp(t);
  const env = { GITHUB_ACTIONS: "true", GITHUB_OUTPUT: path.join(base, "output"), ADS_DELIVER: "true",
    GITHUB_RUN_ID: "124", ADS_PROVIDER_URL: "https://exemplo.test/lotes", CHATGPT_API_KEY: "chave-do-teste" };
  const calls = [];
  const fetchImpl = async (url, opts) => {
    const body = JSON.parse(opts.body);
    if (String(url) === env.ADS_PROVIDER_URL) {
      assert.equal(body.pais, "BR");
      assert.deepEqual(body.temas, ["adesivo de vitrine"]);
      calls.push("fonte");
      const registros = items.map((item, i) => ({ ...item,
        metricas: { pais: "BR", inicio: "2030-05-01", fim: "2030-05-31", cliques: i * 25, curtidas: 90 - i } }));
      return Response.json({ versao: 2, lotes: [{ fonte: "meta", registros }] });
    }
    assert.equal(url, "https://api.openai.com/v1/chat/completions");
    const name = body.response_format.json_schema.name;
    const data = JSON.parse(body.messages[1].content);
    calls.push(name);
    assert.ok(!opts.body.includes("Oficina A"));
    assert.ok(!opts.body.includes("metricas"));
    const response = name === "selecao"
      ? { candidates: offline.choose({ ...data, maxCandidates: 1 }) }
      : offline.write({ winner: data });
    return Response.json({ choices: [{ finish_reason: "stop", message: { content: JSON.stringify(response) } }] });
  };
  const opts = { ...fake, base, env, fetchImpl };
  const result = await run(["--search", "adesivo de vitrine"], opts);
  assert.deepEqual(calls, ["fonte", "selecao", "redacao"]);
  assert.deepEqual(result.report.topAds.map(g => [g.metrica, g.anuncios[0].index]), [["cliques", 0], ["curtidas", 1]]);
  assert.equal(result.report.references[0].metricas.cliques, 25);
  assert.equal(result.report.winner.attraction, 19);
  assert.doesNotMatch(result.markdown, /metricas|curtidas|cliques/);
  const values = fs.readFileSync(env.GITHUB_OUTPUT, "utf8");
  assert.match(values, /reserved=true/);
  assert.ok(values.includes("slug=" + result.report.winner.slug + "\n"));
  assert.ok(values.includes("publish=false\n"));
  assert.doesNotMatch(values, /markdown=|chave-do-teste/);
  assert.equal(matter(result.markdown).data.adsRequest, "run-124");
  assert.doesNotMatch(JSON.stringify(result.report), /chave-do-teste|Oficina A/);
  await run([], opts);
  assert.equal(calls.length, 3);
  const workflow = yaml.load(fs.readFileSync(path.join(root, ".github/workflows/ads-post.yml"), "utf8"));
  assert.match(workflow["run-name"], /Ads Post · .*inputs.request_id/);
  const command = workflow.jobs.generate.steps.find(s => s.id === "live").run;
  assert.match(command, /npm run ads:post -- --scheduled/);
  assert.match(command, /^\s*npm run ads:post\s*$/m);
  assert.match(workflow.jobs.deliver.name, /Rascunho.*needs.generate.outputs.slug/);
  assert.ok(!JSON.stringify(workflow.jobs.generate).includes("CMYK_WRITE_TOKEN"));
});

test("ads · agenda respeita São Paulo, fila, desligamento, repetição e limites", async t => {
  const config = { ...settings, scheduleEnabled: true, maxDaily: 1, maxMonthly: 2 };
  const item = { state: "ready", generateAt: "2030-06-03T08:17:00-03:00", requestId: "livro" };
  const done = new Set();
  assert.equal(scheduled(settings, now, done, [item]), null);
  assert.equal(scheduled(config, new Date(now - 1), done, [item]), null);
  assert.equal(scheduled(config, now, done, [item]).id, "pauta-livro");
  done.add("pauta-livro");
  assert.equal(scheduled(config, now, done, [item]).id, "agenda-20300603-0817");
  done.add("agenda-20300603-0817");
  assert.equal(scheduled(config, now, done, [item]), null);
  const base = temp(t);
  const opts = { ...fake, base, config, queue: () => [item] };
  const result = await run(["--scheduled"], opts);
  assert.equal(matter(result.markdown).data.adsRequest, "pauta-livro");
  const usage = ledger(base);
  assert.equal(usage.receipts().length, 1);
  const usage2 = ledger(temp(t));
  usage2.reserve("a", config, now);
  assert.throws(() => usage2.reserve("a", config, now), /processada/);
  assert.throws(() => usage2.reserve("b", config, now), /Limite/);
  usage2.reserve("b", config, new Date("2030-06-04T03:00Z"));
  assert.throws(() => usage2.reserve("c", config, new Date("2030-06-05T03:00Z")), /Limite/);
});

test("ads · Radar via GET ou POST pesquisa por país e confirma as métricas para a publicação", async t => {
  for (const method of ["GET", "POST"]) {
    const base = temp(t);
    const env = { ADS_PROVIDER_URL: "https://radar.example/api/busca", ADS_PROVIDER_TOKEN: "teste-pesquisa", CHATGPT_API_KEY: "teste-ia", ADS_PROVIDER_METHOD: method,
      GITHUB_ACTIONS: "true", GITHUB_EVENT_NAME: "schedule", GITHUB_RUN_ID: "10",
      ADS_DELIVER: "true", GITHUB_OUTPUT: path.join(base, "output"), CMYK_ADS_AUTO_PUBLISH: "true" };
    const config = { ...settings, market: "PT", language: "pt-PT", scheduleEnabled: true, autoPublish: true,
      themes: ["adesivo de vitrine"] };
    const result = await run(["--scheduled"], { ...fake, config, base, env, queue: () => [], fetchImpl: async (url, opts) => {
      if (url === "https://api.openai.com/v1/chat/completions") {
        const body = JSON.parse(opts.body);
        assert.match(body.messages[0].content, /pt-PT/);
        assert.doesNotMatch(opts.body, /Oficina A|teste-pesquisa/);
        return response(body);
      }
      assert.equal(url.origin + url.pathname, env.ADS_PROVIDER_URL);
      assert.ok(!url.href.includes("teste-pesquisa"));
      assert.equal(opts.headers.Authorization, "Bearer teste-pesquisa");
      assert.equal(opts.method, method);
      const params = method === "POST" ? JSON.parse(opts.body) : Object.fromEntries(url.searchParams);
      assert.equal(params.pais, "PT");
      assert.equal(params.idioma, "pt-PT");
      assert.equal(method === "POST" ? params.temas[0] : params.temas, config.themes[0]);
      const registros = items.map((item, i) => ({ ...item, metricas: {
        pais: "PT", inicio: "2030-05-01", fim: "2030-05-31", visitas: 12 + i,
      } }));
      return Response.json({ pais: "PT", idioma: "pt-PT", lotes: [{ fonte: "meta", registros }] });
    } });
    assert.equal(result.report.publish, true);
    assert.equal(result.report.method, method);
    assert.equal(result.report.winner.measured, 2);
    assert.deepEqual(result.report.references.map(ad => ad.metricas.visitas), [13, 12]);
    assert.equal(result.report.topAds[0].metrica, "visitas");
    const { data } = matter(result.markdown);
    assert.equal(data.draft, false);
    assert.equal(data.adsLanguage, "pt-PT");
    assert.equal(data.adsMarket, "PT");
    assert.equal(path.basename(path.dirname(result.folder)), "PT");
    assert.ok(result.cover.buffer.equals(fs.readFileSync(path.join(result.folder, result.report.winner.slug + ".jpg"))));
  }
});

test("ads · sem comparação, sem autorização ou com pauta avulsa o artigo continua em revisão", async t => {
  for (const mode of ["sem-dados", "sem-autorizacao", "fila", "manual", "desligado"]) {
    const base = temp(t);
    const env = { ...fake.env, GITHUB_ACTIONS: "true", GITHUB_RUN_ID: "120", ADS_DELIVER: "true",
      GITHUB_EVENT_NAME: mode === "manual" ? "workflow_dispatch" : "schedule",
      CMYK_ADS_AUTO_PUBLISH: String(mode !== "sem-autorizacao"), GITHUB_OUTPUT: path.join(base, "output") };
    const config = { ...settings, autoPublish: mode !== "desligado", scheduleEnabled: true };
    const queue = () => mode === "fila" ? [{ requestId: "programada", state: "ready", generateAt: now.toISOString() }] : [];
    const result = await run(mode === "manual" ? [] : ["--scheduled"], { ...fake, env, config, queue, base,
      fetchImpl: async (url, opts) => {
        if (String(url) !== env.ADS_PROVIDER_URL || mode === "sem-dados") return fake.fetchImpl(url, opts);
        const registros = items.map((item, i) => ({ ...item,
          metricas: { pais: "BR", inicio: "2030-05-01", fim: "2030-05-31", visitas: 120 + i } }));
        return Response.json({ versao: 2, lotes: [{ fonte: "meta", registros }] });
      } });
    assert.equal(matter(result.markdown).data.draft, true, mode);
    assert.equal(result.report.publish, false, mode);
  }
});

test("ads · sinal comparável pode decidir entre bons títulos sem resgatar pauta fraca", () => {
  const { rank } = require("../src/lib/ads-post/selection.cjs");
  const ads = [...items, ...items.map(r => ({ ...r, titulo: "Capa dura para livros" }))]
    .map((ad, i) => ({ ...ad, impact: i < 2 ? 10 : 90 }));
  const candidates = offline.choose({ request: {}, ads, maxCandidates: 2 });
  candidates[0].evidence = [0, 1];
  candidates[1].evidence = [2, 3];
  candidates[1].title = "Como preparar uma capa dura para livros pequenos?";
  const choose = () => rank(candidates, { request: brief(settings), ads, context: [], inventory: [], maxCandidates: 2 });
  assert.equal(choose().winner.index, 1);
  candidates[1].scores[0] = 10;
  assert.equal(choose().winner.index, 0);
});

test("ads · configurações locais só preenchem chaves de pesquisa e IA ausentes fora da Action", t => {
  const { localEnvironment } = require("../src/lib/ads-post/cli.cjs");
  const file = path.join(temp(t), "config");
  fs.writeFileSync(file, "ADS_RADAR_JSON=local\nCHATGPT_API_KEY=local\nCMYK_ADS_AUTO_PUBLISH=true\nADS_DELIVER=true\n");
  assert.deepEqual(localEnvironment({ CHATGPT_API_KEY: "terminal" }, file),
    { ADS_RADAR_JSON: "local", CHATGPT_API_KEY: "terminal" });
  assert.deepEqual(localEnvironment({ GITHUB_ACTIONS: "true" }, file), { GITHUB_ACTIONS: "true" });
});

test("ads · a publicação exige evidências comparáveis entre as peças que sustentam o próprio título", () => {
  const { comparable } = require("../src/lib/ads-post/metrics.cjs");
  assert.deepEqual(comparable([{ position: 1 }, { position: 2 }]), []);
  const m = { fonte: "meta", metricas: { pais: "BR", inicio: "2030-05-01", fim: "2030-05-31", visitas: 6 } };
  const n = { ...m, metricas: { ...m.metricas, visitas: 7 } };
  assert.deepEqual(comparable([m, { ...n, fonte: "google" }]), []);
  assert.deepEqual(comparable([m, n]), [[n, m]]);
});

test("ads · npm run ads:post encontra o export original do país sem parâmetro nem serviço de busca", async t => {
  const base = temp(t);
  const env = { CHATGPT_API_KEY: "teste" };
  const calls = [];
  const fetchImpl = async (url, opts) => {
    assert.equal(url, "https://api.openai.com/v1/chat/completions");
    const body = JSON.parse(opts.body);
    calls.push(body.response_format.json_schema.name);
    return response(body);
  };
  const opts = { ...fake, base, env, fetchImpl };
  fs.writeFileSync(path.join(base, "pesquisa_PT.json"), "x");
  const emptyArchive = async url => {
    assert.equal(url.hostname, "www.adsrepository.com");
    assert.equal(url.searchParams.get("country"), "BR");
    return new Response("indisponível", { status: 503 });
  };
  await assert.rejects(run([], { ...opts, fetchImpl: emptyArchive }), /HTTP 503/);
  const data = { versao: 2, pais: "BR", coletadoEm: "2030-06-02", lotes: [
    { fonte: "meta", tema: "Adesivo de vitrine", origem: "arquivo", estado: "ok", registros: items },
    { fonte: "google", origem: "amostra", registros: items },
  ] };
  fs.writeFileSync(path.join(base, "pesquisa_BR.json"), JSON.stringify(data));
  const result = await run([], opts);
  assert.deepEqual(calls, ["selecao", "redacao"]);
  assert.equal(result.report.source, "arquivo");
  assert.equal(result.report.eligible, 2);
  assert.equal(matter(result.markdown).data.draft, true);
  assert.equal(result.cover.buffer[0], 0xff);
  await assert.rejects(run([], { ...opts, fetchImpl: emptyArchive, env: { ...env, GITHUB_ACTIONS: "true" } }), /HTTP 503/);
});

test("ads · a Action lê o lote privado, bloqueia vencimento e exige validade para publicar", async t => {
  for (const [validUntil, expected] of [
    ["2030-06-03T08:17:00-03:00", "vencido"], ["2030-02-31", "validoAte"],
    [undefined, false], ["2030-06-04T00:00:00Z", true],
  ]) {
    const base = temp(t);
    const registros = items.map((ad, i) => ({ ...ad, metricas: {
      pais: "BR", inicio: "2030-05-01", fim: "2030-05-31", cliques: 14 + i,
    } }));
    const env = { GITHUB_ACTIONS: "true", GITHUB_EVENT_NAME: "schedule", GITHUB_RUN_ID: "10",
      ADS_DELIVER: "true", GITHUB_OUTPUT: path.join(base, "output"), CMYK_ADS_AUTO_PUBLISH: "true",
      CHATGPT_API_KEY: "teste", ADS_RADAR_JSON: JSON.stringify({ versao: 2, pais: "BR",
        validoAte: validUntil, lotes: [{ fonte: "meta", registros }] }) };
    let calls = 0;
    const output = run(["--scheduled"], { ...fake, base, env, queue: () => [],
      config: { ...settings, scheduleEnabled: true, autoPublish: true },
      fetchImpl: async (url, opts) => {
        assert.equal(url, "https://api.openai.com/v1/chat/completions");
        calls++;
        return response(JSON.parse(opts.body));
      } });
    if (typeof expected === "string") {
      await assert.rejects(output, new RegExp(expected));
      assert.equal(calls, 0);
    } else {
      const result = await output;
      assert.equal(calls, 2);
      assert.equal(result.report.source, "lote");
      assert.equal(matter(result.markdown).data.draft, !expected);
    }
  }
});

test("ads · pauta já coberta libera a fila sem consulta e sem gastar a reserva de IA", async t => {
  const base = temp(t);
  const config = { ...settings, scheduleEnabled: true, maxDaily: 1 };
  const existing = catalog(now).find(post => post.available);
  const common = { state: "ready", generateAt: now.toISOString() };
  const queue = () => [
    { ...common, requestId: "duplicada", mode: "fixedTitle", title: existing.title },
    { ...common, requestId: "seguinte", mode: "theme", theme: "Adesivo de vitrine" },
  ];
  const opts = { ...fake, base, config, queue };
  const result = await run(["--scheduled"], { ...opts, fetchImpl: () => assert.fail("consulta inesperada") });
  assert.match(result.report.message, /já coberto/);
  assert.equal(result.markdown, undefined);
  assert.deepEqual(ledger(base).receipts(), [{ id: "pauta-duplicada", day: "2030-06-03", charged: false }]);
  const next = await run(["--scheduled"], opts);
  assert.equal(matter(next.markdown).data.adsRequest, "pauta-seguinte");
  assert.equal(ledger(base).receipts().filter(r => r.charged).length, 1);
});

test("ads · a pesquisa automática encontra anúncios após 20 entradas fora do tema e descarta duplicatas", async t => {
  const outros = Array.from({ length: 21 }, (_, i) => ({ titulo: "Laminação de cartão de visita " + i, autor: "A" }));
  const env = { CHATGPT_API_KEY: "teste", ADS_RADAR_JSON: JSON.stringify({ versao: 2, lotes: [
    { fonte: "meta", registros: [...outros, ...Array(22).fill(items[0]), items[1]] },
  ] }) };
  const result = await run([], { ...fake, base: temp(t), env });
  assert.equal(result.report.eligible, 2);
  assert.equal(result.report.skipped.foraDaPauta, 21);
  assert.equal(result.report.winner.title, title);
});

test("ads · uma consulta parcial da mesma fonte não autoriza publicação, mesmo com métricas", async t => {
  const base = temp(t);
  const env = { ...fake.env, GITHUB_ACTIONS: "true", GITHUB_EVENT_NAME: "schedule",
    ADS_DELIVER: "true", CMYK_ADS_AUTO_PUBLISH: "true", GITHUB_OUTPUT: path.join(base, "output") };
  const config = { ...settings, autoPublish: true, scheduleEnabled: true };
  const registros = items.map((ad, i) => ({ ...ad, metricas: {
    pais: "BR", inicio: "2030-05-01", fim: "2030-05-31", visitas: i + 1,
  } }));
  const result = await run(["--scheduled"], { ...fake, base, env, config, queue: () => [],
    fetchImpl: async (url, opts) => String(url) === env.ADS_PROVIDER_URL ? Response.json({ lotes: [
      { fonte: "meta", registros }, { fonte: "meta", estado: "erro", registros: [] },
    ] }) : fake.fetchImpl(url, opts) });
  assert.equal(result.report.winner.measured, 2);
  assert.equal(result.report.sources.find(s => s.fonte === "meta").estado, "erro");
  assert.equal(matter(result.markdown).data.draft, true);
});

test("ads · uma pesquisa só com amostras para antes de qualquer chamada e explica o motivo", async t => {
  const base = temp(t);
  const env = { CHATGPT_API_KEY: "teste", YOUTUBE_API_KEY: "teste", ADS_RADAR_JSON: JSON.stringify({
    versao: 2, pais: "BR", lotes: [{ fonte: "meta", origem: "amostra", registros: items }],
  }) };
  await assert.rejects(run([], { ...fake, base, env, fetchImpl: () => assert.fail("chamada indevida") }), /amostras/);
  assert.deepEqual(ledger(base).receipts(), []);
});

function publicPage() {
  const cards = items.map((ad, i) =>
    '<article><a href="/ads/00000000-0000-0000-0000-00000000000' + i + '"></a>' +
    '<a href="/advertisers/facebook/' + i + '">' + ad.autor + '</a><p>' + ad.titulo + '</p><p>' + ad.texto + '</p></article>');
  return new Response('<input name="q" value="Adesivo de vitrine"><select id="country-filter">' +
    '<option value="BR" selected>Brasil</option></select>' + cards.join(""));
}

const searchArgs = ["--search", "Adesivo de vitrine"];

test("ads · --sem-ia consulta anúncios mesmo com chave e limite esgotado, sem criar reserva", async t => {
  const base = temp(t), lines = [];
  let calls = 0;
  const result = await run([...searchArgs, "--sem-ia"], {
    ...fake, base, config: { ...settings, maxDaily: 0 }, env: { CHATGPT_API_KEY: "privado" },
    log: line => lines.push(line),
    fetchImpl: async (url, options) => {
      calls++;
      assert.equal(options.method, "GET");
      assert.equal(url.hostname, "www.adsrepository.com");
      return publicPage();
    },
  });
  assert.equal(calls, 1);
  assert.equal(result.report.eligible, 2);
  assert.deepEqual(result.report.calls, { analysis: 0, writing: 0 });
  assert.deepEqual(ledger(base).receipts(), []);
  assert.deepEqual(fs.readdirSync(result.folder), ["relatorio.json", "resultados.txt"]);
  assert.match(lines.join("\n"), /Nenhuma chamada de IA/);
  assert.doesNotMatch(lines.join("\n"), /privado|Comparando títulos|créditos de IA/);
  for (const extra of [["--scheduled"], ["--titles"], ["--news"], ["--title", title]]) {
    assert.throws(() => options([...searchArgs, "--sem-ia", ...extra]), /sem-ia/);
  }
  await assert.rejects(run([...searchArgs, "--sem-ia"], { ...fake, base, env: { GITHUB_ACTIONS: "true" } }), /local/);
});

test("ads · terminal lista as peças uma única vez antes da IA e mantém a pesquisa se a geração falha", async t => {
  for (const failure of ["selecao", "redacao", null]) {
    const base = temp(t), lines = [], calls = [];
    const opts = { ...fake, base, env: { CHATGPT_API_KEY: "privado" }, log: line => lines.push(line),
      fetchImpl: async (url, options) => {
        if (options.method === "GET") return publicPage();
        const body = JSON.parse(options.body);
        const stage = body.response_format.json_schema.name;
        calls.push(stage);
        assert.match(lines.join("\n"), /Adesivo de vitrine transparente/);
        assert.match(lines.join("\n"), /2 selecionados para o projeto/);
        if (stage !== failure) return response(body);
        const code = stage === "selecao" ? "insufficient_quota" : "rate_limit_exceeded";
        return Response.json({ error: { code, message: "privado" } }, { status: 429, headers: { "retry-after": "18" } });
      } };
    const result = run(searchArgs, opts);
    if (failure) {
      const reason = failure === "selecao" ? /429.*comparação.*Cota insuficiente/ : /429.*redação.*18 s/;
      await assert.rejects(result, reason);
      const parent = path.join(base, "BR");
      const folder = path.join(parent, fs.readdirSync(parent)[0]);
      assert.deepEqual(fs.readdirSync(folder), ["relatorio.json", "resultados.txt"]);
      const report = JSON.parse(fs.readFileSync(path.join(folder, "relatorio.json"), "utf8"));
      assert.equal(report.publish, false);
      assert.equal(report.completed, false);
      assert.equal(report.matches.length, 2);
      assert.equal(report.winner?.title, failure === "redacao" ? title : undefined);
      const saved = fs.readFileSync(path.join(folder, "resultados.txt"), "utf8");
      assert.match(saved, reason);
      assert.match(saved, /Adesivo de vitrine transparente/);
      assert.doesNotMatch(JSON.stringify(report) + saved + lines.join("\n"), /privado/);
    } else {
      assert.ok((await result).markdown);
    }
    assert.deepEqual(calls, failure === "selecao" ? ["selecao"] : ["selecao", "redacao"]);
    assert.equal(ledger(base).receipts().length, 1);
    assert.equal(lines.filter(line => line.includes("Adesivo de vitrine transparente")).length, 1);
    assert.ok(lines.findIndex(line => line.includes("2 selecionados")) < lines.indexOf("Comparando títulos…"));
  }
});

test("ads · Action com 429 só registra a reserva, sem peças nos logs ou entrega", async t => {
  const base = temp(t), lines = [];
  const env = { CHATGPT_API_KEY: "privado", GITHUB_ACTIONS: "true", GITHUB_RUN_ID: "125",
    ADS_DELIVER: "true", GITHUB_OUTPUT: path.join(base, "out") };
  await assert.rejects(run(searchArgs, { ...fake, env, base, log: line => lines.push(line),
    fetchImpl: async (_, options) => options.method === "GET" ? publicPage() : new Response("privado", { status: 429 }),
  }), /429.*Motivo não informado/);
  assert.equal(fs.readFileSync(env.GITHUB_OUTPUT, "utf8"), "reserved=true\n");
  assert.doesNotMatch(lines.join("\n"), /transparente|privado|adsrepository\.com|resultados\.txt/);
  assert.equal(fs.existsSync(path.join(base, "BR")), false);
});

test("ads · um GET público alimenta o rascunho e a capa, sem transferir credenciais nem liberar publicação", async t => {
  const base = temp(t);
  const calls = [];
  const env = { CHATGPT_API_KEY: "teste-ia", GITHUB_ACTIONS: "true", GITHUB_EVENT_NAME: "schedule",
    ADS_DELIVER: "true", CMYK_ADS_AUTO_PUBLISH: "true", GITHUB_OUTPUT: path.join(base, "out") };
  const config = { ...settings, scheduleEnabled: true, autoPublish: true, sources: {}, weekday: "monday", time: "08:17" };
  const fetchImpl = async (url, opts) => {
    if (url === "https://api.openai.com/v1/chat/completions") {
      const body = JSON.parse(opts.body);
      calls.push(body.response_format.json_schema.name);
      assert.doesNotMatch(opts.body, /adsrepository|Oficina [AB]|teste-ia/);
      return response(body);
    }
    calls.push(opts.method);
    assert.equal(url.hostname, "www.adsrepository.com");
    assert.equal(url.searchParams.get("q"), "Adesivo de vitrine");
    assert.deepEqual(opts.headers, { Accept: "text/html" });
    return publicPage();
  };
  const result = await run(["--scheduled"], { ...fake, config, env, base, queue: () => [], fetchImpl });
  assert.deepEqual(calls, ["GET", "selecao", "redacao"]);
  assert.equal(result.report.source, "publico");
  assert.equal(result.report.eligible, 2);
  assert.equal(result.report.matches, undefined);
  assert.equal(result.report.publish, false);
  assert.equal(matter(result.markdown).data.draft, true);
  assert.equal(result.cover.buffer[0], 0xff);
  assert.match(fs.readFileSync(env.GITHUB_OUTPUT, "utf8"), /publish=false/);
});

test("ads · consulta direta à Biblioteca da Meta sem JSON, título ou intermediário", async t => {
  const base = temp(t);
  const env = { META_AD_LIBRARY_TOKEN: "teste-meta", CHATGPT_API_KEY: "teste-ia" };
  const calls = [];
  const result = await run([], { ...fake, env, base, fetchImpl: async (url, opts) => {
    if (url === "https://api.openai.com/v1/chat/completions") {
      calls.push("IA");
      assert.doesNotMatch(opts.body, /teste-meta|Oficina A|paging|snapshot/);
      return response(JSON.parse(opts.body));
    }
    calls.push(url);
    assert.equal(opts.headers.Authorization, "Bearer teste-meta");
    assert.equal(opts.method, "GET");
    assert.equal(opts.redirect, "error");
    return Response.json({ data: items.map((item, i) => ({
      id: String(123 + i), page_name: item.autor, ad_creative_link_titles: [item.titulo], ad_creative_bodies: [item.texto],
      ad_delivery_start_time: "2030-05-01T01:30:00+0000",
      total_reach_by_location: [{ key: "BR", value: 200 + i }, { key: "EU", value: 3000 }],
      ad_snapshot_url: "https://example.org/snapshot?key=teste-meta",
    })), paging: { next: "https://example.org/?key=teste-meta" } });
  } });
  assert.equal(calls.length, 3);
  const [meta] = calls;
  assert.equal(meta.origin, "https://graph.facebook.com");
  assert.ok(meta.pathname.endsWith("/ads_archive"));
  assert.equal(meta.searchParams.get("ad_reached_countries"), '["BR"]');
  assert.equal(meta.searchParams.get("languages"), '["pt"]');
  assert.equal(meta.searchParams.get("ad_active_status"), "ACTIVE");
  assert.equal(meta.searchParams.get("search_terms"), "Adesivo de vitrine");
  assert.doesNotMatch(meta.href, /teste-meta|teste-ia/);
  assert.equal(result.report.source, "meta");
  assert.equal(result.report.winner.title, title);
  assert.deepEqual(result.report.topAds.map(group => [group.metrica, group.anuncios[0].valor]), [["alcanceEstimado", 201]]);
  assert.ok(matter(result.markdown).data.draft);
  assert.doesNotMatch(JSON.stringify(result.report), /teste-meta|teste-ia|snapshot|Oficina A/);
});

test("ads · acesso negado ou consulta vazia na Meta não dispara IA nem reaproveita lote", async t => {
  for (const status of [200, 403, 429]) {
    const base = temp(t);
    const env = { META_AD_LIBRARY_TOKEN: "teste-meta", CHATGPT_API_KEY: "teste-ia",
      ADS_RADAR_JSON: JSON.stringify({ versao: 2, lotes: examples() }) };
    let calls = 0;
    const result = run([], { ...fake, env, base, fetchImpl: async () => {
      calls++;
      return Response.json({ data: [] }, { status });
    } });
    if (status === 200) assert.equal((await result).report.calls.analysis, 0);
    else await assert.rejects(result, status === 403 ? /Acesso recusado/ : /Limite de consultas/);
    assert.equal(calls, 1);
    assert.deepEqual(ledger(base).receipts(), []);
  }
});
