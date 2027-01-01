const { parseArgs } = require("node:util");
const path = require("node:path");
const { root } = require("../../blog/src/lib/ads-post/host.cjs");
const { catalog } = require("../../blog/src/lib/ads-post/article.cjs");
const { EditorialError } = require("../../blog/src/lib/ads-post/settings.cjs");
const { enabledSources } = require("../../blog/src/lib/ads-post/source-catalog.cjs");
const { check, read, workspace, site, periods, settings } = require("./marketing/common.cjs");
const google = require("./marketing/google.cjs");
const research = require("./marketing/opportunities.cjs");
const { directory, save } = require("./editorial-output.cjs");
const { allowsEntry, enterArticle } = require("../../blog/src/lib/ads-post/local-entry.cjs");

const help = [
  "npm run marketing [-- --mes AAAA-MM] · combina os relatórios locais",
  "npm run seo [-- --sync] · diagnóstico local, Search Console, pautas e revisões",
  "npm run funil [-- --sync] · GA4, contatos.csv e vendas.csv",
  "npm run seo -- --gerar ID [--rascunho] · inclui artigo local com IA, sujeito a custo. --rascunho mantém só a cópia privada.",
  "Sem --sync ou --gerar não há acesso externo. Consulte docs/marketing.md.",
].join("\n");

function cache(folder, source, dates) {
  const text = read(folder, source + ".json");
  if (!text) return null;
  const data = JSON.parse(text);
  check(data.site === site && JSON.stringify(data.dates) === JSON.stringify(dates),
    "A coleta pertence a outro site ou período. Use --sync na edição atual.");
  return data;
}

function priorities(seo, funnel) {
  if (!seo || !funnel) return "";
  const byPath = new Map(funnel.pages.map(row => [row.page, row]));
  const recommendations = [];
  for (const row of seo.pages) {
    const stats = byPath.get(row.page);
    const events = stats?.events;
    const ctas = events && (events.cta_click || 0) + (events.article_cta_click || 0);
    const views = events?.article_view || events?.page_view;
    let suggestion;
    if (stats?.sales > 0) suggestion = "Preservar oferta e links ao editar esta página";
    else if (stats?.leads > 0) suggestion = "Revisar a qualidade dos contatos e o retorno comercial";
    else if (ctas >= 5 && stats.leads === 0) suggestion = "Conferir formulário, atribuição e clareza do pedido";
    else if (views >= 20 && !ctas) suggestion = "Testar uma chamada ligada à intenção da busca";
    else if (row.score) suggestion = row.reasons[0];
    if (suggestion) recommendations.push("- " + row.page + " — " + suggestion + ".");
  }
  if (!recommendations.length) return "";
  return ["## Testes por página", "", "Hipóteses para avaliar individualmente. Os públicos das fontes podem diferir.",
    "", ...recommendations.slice(0, 20)].join("\n");
}

function options(args) {
  const { values, positionals } = parseArgs({ args, allowPositionals: true, options: {
    sync: { type: "boolean" }, mes: { type: "string" }, gerar: { type: "string" },
    help: { type: "boolean", short: "h" }, rascunho: { type: "boolean" },
  } });
  const mode = positionals[0] || "marketing";
  check(!values.rascunho || values.gerar, help);
  check(positionals.length <= 1 && ["marketing", "seo", "funil"].includes(mode), help);
  if (values.gerar !== undefined) {
    check(mode === "seo" && !values.sync && /^[a-f0-9]{12}$/.test(values.gerar), help);
  }
  return { ...values, mode };
}

async function run(args, { base = root, now = new Date(), log = console.log, api = google, terminal = false } = {}) {
  const { mode, help: show, sync, mes, gerar, rascunho } = options(args);
  if (show) return log(help);
  const dates = periods(mes, now);
  const { startDate, endDate } = dates.current;
  const folder = workspace(base);
  const period = directory(folder, startDate + "_" + endDate);
  const parts = ["# Marketing · " + site, startDate + " a " + endDate + " · comparação com " +
    dates.prior.startDate + " a " + dates.prior.endDate + "."];
  const summary = { site, dates, generatedAt: now.toISOString() };
  const add = text => { log(text); parts.push(text); };
  log("Marketing · " + startDate + " a " + endDate);
  async function loadSource(name, fetchData) {
    if (!sync) return cache(period, name, dates);
    const data = await fetchData(dates);
    save(period, name + ".json", data);
    return data;
  }

  if (mode !== "funil") {
    const enabled = enabledSources(settings).includes("searchConsole");
    check(!((sync || gerar) && !enabled), "Search Console está desativado nas fontes editoriais.");
    const data = enabled ? await loadSource("gsc", api.search) : null;
    const radar = await require("./radar.cjs").run([], { project: base, now, log: () => {} });
    summary.radar = { ads: radar.ads.length, partial: radar.partial.length, latest: radar.latest, market: radar.market };
    add("Radar " + radar.market + " · " + radar.ads.length + " anúncios distintos no histórico local · " +
      radar.partial.length + " parciais excluídos do cruzamento. Última pesquisa em " + (radar.latest || "data desconhecida") + ".");
    if (!gerar) {
      const local = require("./marketing/local.cjs");
      summary.local = local.analyze(base, now, radar);
      if (summary.local) {
        local.highlights(summary.local).forEach(line => log(line));
        parts.push(local.markdown(summary.local));
      }
    }
    if (!data) {
      check(!gerar, "Sincronize primeiro o Search Console para o mesmo período.");
      add(enabled ? "Busca sem coleta para este período. Use npm run seo -- --sync e informe o mesmo mês, se aplicável."
        : "Search Console desativado.");
    } else {
      const inventory = catalog(now);
      const seo = research.opportunities(data, inventory, radar.ads);
      if (gerar) {
        log("Geração com IA sob demanda. Pode consumir créditos.");
        const output = await require("./marketing/draft.cjs").createDraft({
          id: gerar, inventory, seo, folder, now, notify: log,
          onReady: terminal && allowsEntry({ rascunho }, process.env)
            ? result => log("Artigo no acervo local, sem publicação externa · " + enterArticle(base, result))
            : undefined,
        });
        log("Cópia privada e origem · " + path.relative(base, output));
        return output;
      }
      summary.seo = seo;
      parts.push(research.markdown(seo));
      log(seo.totals.impressions + " impressões · " + seo.totals.clicks + " cliques na busca.");
      for (const p of seo.pages.filter(item => item.score).slice(0, 8)) {
        log(p.page + " · " + p.impressions + " impressões · " + p.reasons.join(" · "));
      }
      for (const idea of seo.ideas.filter(item => item.action === "criar").slice(0, 8)) {
        log(idea.id + " · " + idea.title);
      }
    }
  }
  if (mode !== "seo") {
    const { funnel, markdown } = require("./marketing/funnel.cjs");
    const ga = await loadSource("ga4", api.analytics);
    if (!ga) add("GA4 sem coleta para este período. Use npm run funil -- --sync com a propriedade configurada.");
    summary.funnel = funnel({ folder, dates, ga });
    parts.push(markdown(summary.funnel), priorities(summary.seo, summary.funnel));
    const { leads, sales } = summary.funnel.totals;
    log("Contatos verificados · " + (leads ?? "sem base") + " · vendas confirmadas · " + (sales ?? "sem base"));
    for (const note of summary.funnel.notes) log(note);
  }
  save(period, mode + ".json", summary);
  save(period, mode + ".md", parts.filter(Boolean).join("\n\n"));
  log(path.relative(base, path.join(period, mode + ".md")));
  return summary;
}

if (require.main === module) run(process.argv.slice(2), { terminal: true }).catch(error => {
  if (error instanceof EditorialError) console.error(error.message);
  else if (error.code?.startsWith("ERR_PARSE_ARGS")) console.error(help);
  else console.error("Confira a conexão, os formatos de entrada e as pastas locais em docs/marketing.md.");
  process.exitCode = 1;
});
module.exports = { run, options, priorities };
