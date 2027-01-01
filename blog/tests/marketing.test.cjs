const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { search, analytics, paged } = require("../../.workspace/scripts/marketing/google.cjs");
const { periods, publicPath, queryText, site } = require("../../.workspace/scripts/marketing/common.cjs");
const { opportunities, markdown } = require("../../.workspace/scripts/marketing/opportunities.cjs");
const { createDraft } = require("../../.workspace/scripts/marketing/draft.cjs");
const { run, priorities } = require("../../.workspace/scripts/marketing.cjs");
const { offline } = require("./fixtures/ads.cjs");
const now = new Date("2026-09-15T12:00:00Z");
const dates = periods(undefined, now);
const env = { GOOGLE_ACCESS_TOKEN: "test", GA4_PROPERTY_ID: "1234" };
const response = body => ({ ok: true, json: () => body });
function folder(t) {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), "marketing-test-"));
  t.after(() => fs.rmSync(base, { recursive: true, force: true }));
  return base;
}
function fixture() {
  const page = "/blog/offset/";
  return { site, dates, current: { rows: [
    { page, impressions: 300, clicks: 2, position: 8 },
    { page: "/", impressions: 100, clicks: 30, position: 2 },
  ] }, prior: { rows: [{ page, impressions: 60, clicks: 15, position: 3 }] },
  terms: { rows: [
    { page, impressions: 10, clicks: 2, query: "o que é impressão offset" },
    { page: "/", impressions: 20, clicks: 3, query: "como imprimir adesivo de vitrine espelhado" },
    { page: "/", impressions: 11, clicks: 1, query: "vagas em gráfica" },
  ] } };
}
test("períodos completos e limites de origem, rotas privadas e consultas pessoais", () => {
  assert.equal(dates.current.startDate, "2026-08-16");
  assert.equal(dates.prior.endDate, "2026-08-15");
  assert.equal(periods("2024-02", now).current.endDate, "2024-02-29");
  assert.throws(() => periods("2026-09", now));
  for (const value of [site + ".test/", "/blog/admin/", "/api/user", "//externo/", "/blog/a/?q=pessoal", "/login"]) {
    assert.equal(publicPath(value), null);
  }
  assert.equal(publicPath("/cities/saopaulo"), "/cities/saopaulo/");
  for (const value of ["email@provedor.com", "11 99999 8888", "<script>"]) assert.equal(queryText(value), "");
});
test("Search Console mantém totais por página separados de consultas e restringe a origem", async () => {
  const requests = [];
  const data = await search(dates, { ...env, GSC_SITE: "sc-domain:" + new URL(site).hostname }, async (url, options) => {
    const body = JSON.parse(options.body);
    requests.push(body);
    assert.ok(url.startsWith("https://www.googleapis.com/"));
    assert.equal(options.redirect, "error");
    assert.equal(options.headers.Authorization, "Bearer test");
    const keys = body.dimensions.length === 2 ? [site + "/", "como imprimir"] : [site + "/"];
    return response({ rows: [{ keys, clicks: 2, impressions: 5, position: 3 }, { keys: ["https://outro.example/"] }] });
  });
  assert.equal(requests.length, 3);
  assert.equal(requests[1].startDate, dates.prior.startDate);
  assert.equal(data.current.rows.length, 1);
  assert.equal(data.current.discarded, 1);
  assert.equal(data.terms.rows[0].query, "como imprimir");
  await assert.rejects(search(dates, { ...env, GSC_SITE: "https://outro.example" }), /domínio/);
  await assert.rejects(search(dates, env, async () => ({ ok: false, status: 403 })), /403/);
});
test("GA4 usa propriedade numérica, contagem por origem e paginação limitada", async () => {
  await assert.rejects(analytics(dates, { ...env, GA4_PROPERTY_ID: "G-TEST" }), /numérico/);
  const data = await analytics(dates, env, async (url, options) => {
    assert.ok(url.endsWith("properties/1234:runReport"));
    assert.equal(JSON.parse(options.body).dimensions[0].name, "customEvent:source_path");
    return response({ rowCount: 1, rows: [{ dimensionValues: [{ value: "/" }, { value: "generate_lead" }],
      metricValues: [{ value: "7" }] }] });
  });
  assert.deepEqual(data.current.rows, [{ page: "/", event: "generate_lead", total: 7 }]);
  assert.equal((await paged(async offset => ({ rows: [offset] }), i => ({ i }), 1)).partial, true);
});
test("oportunidade prioriza revisar o artigo existente. Cruzamento não soma cliques de anúncios", () => {
  const inventory = [{ slug: "offset", title: "Impressão offset", available: true }];
  const report = opportunities(fixture(), inventory, [{ title: "adesivo espelhado de vitrine" }]);
  assert.equal(report.totals.ctr, 32 / 400);
  assert.equal(report.pages[0].delta, -13);
  assert.equal(report.pages[0].reasons.length, 3);
  assert.equal(report.ideas.filter(item => item.action === "criar").length, 1);
  assert.equal(report.ideas[0].matches, 1);
  assert.match(markdown(report), /atualizar artigo/);
  assert.match(priorities(report, { pages: [{ page: "/", sales: 1 }] }), /Preservar/);
});
test("geração explícita em pasta privada usa capa e reserva uma vez, sem publicar", async t => {
  const target = folder(t);
  const seo = opportunities(fixture(), []);
  let charges = 0;
  const params = { seo, folder: target, id: seo.ideas[0].id, inventory: [], engine: offline,
    usage: { reserve() { charges++; } }, now, notify() {} };
  await assert.rejects(createDraft({ ...params, id: "inexistente" }), /indisponível/);
  const result = await createDraft(params);
  const slug = path.basename(result);
  assert.ok(fs.statSync(path.join(result, slug + ".jpg")).size > 500);
  assert.match(fs.readFileSync(path.join(result, slug + ".md"), "utf8"), /draft: true/);
  await assert.rejects(createDraft(params), /Já há/);
  assert.equal(charges, 1);
});
test("CLI usa coleta somente com --sync, preserva a cópia em caso de erro e separa meses", async t => {
  const base = folder(t);
  const config = path.join(base, "content", "settings");
  fs.mkdirSync(config, { recursive: true });
  for (const file of ["adsPost.json", "competitors.json"]) {
    fs.copyFileSync(path.resolve(__dirname, "../../content/settings", file), path.join(config, file));
  }
  const opts = { base, now, log() {}, api: { search: async () => fixture() } };
  assert.equal((await run(["seo"], opts)).seo, undefined);
  await run(["seo", "--sync"], opts);
  const tracking = path.join(base, ".build", "marketing");
  const id = require("node:crypto").randomUUID();
  fs.writeFileSync(path.join(tracking, "contatos.csv"),
    "created_at,lead_id,source_path,placement\n2026-09-01," + id + ",/blog/offset/,article_body");
  fs.writeFileSync(path.join(tracking, "vendas.csv"), "lead_id,transaction_id,status,value\n" + id + ",t1,pago,125.80");
  opts.api.analytics = async () => ({ site, dates,
    current: { rows: [{ page: "/blog/offset/", event: "article_read", total: 12 }] } });
  await run(["funil", "--sync"], opts);
  const combined = await run([], opts);
  assert.equal(combined.funnel.pages[0].events.article_read, 12);
  assert.equal(combined.funnel.placements[0].revenue, 125.8);
  assert.equal(combined.funnel.pages[0].page, combined.seo.pages[0].page);
  assert.ok(!JSON.stringify(combined).includes(id));
  opts.api.search = async () => { throw new Error("indisponível"); };
  await assert.rejects(run(["seo", "--sync"], opts), /indisponível/);
  assert.equal((await run(["seo"], opts)).seo.totals.clicks, 32);
  assert.equal((await run(["seo", "--mes", "2026-04"], opts)).seo, undefined);
  await assert.rejects(run(["seo", "--sync", "--gerar", "abcdef123456"], opts));
});
