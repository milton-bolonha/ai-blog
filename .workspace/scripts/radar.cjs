const fs = require("node:fs");
const path = require("node:path");
const { parseArgs } = require("node:util");
const { root, check, EditorialError, marketName } = require("../../blog/src/lib/ads-post/settings.cjs");
const { isSample, MAX_BYTES, SourceInputError } = require("../../blog/src/lib/ads-post/sources-import.cjs");
const { clean } = require("../../blog/src/lib/ads-post/source-records.cjs");
const { analyze, directoryOf } = require("./radar-analysis.cjs");
const { marketResearch, marketMarkdown } = require("./radar-market.cjs");
const { campaignSignals } = require("./ads-to-ads.cjs");
const { read: readOptional } = require("./marketing/common.cjs");
const { directory, save } = require("./editorial-output.cjs");

const usage = 'npm run radar · histórico local\nnpm run radar -- --search "tema" · acrescenta uma pesquisa sem IA';
const json = file => JSON.parse(fs.readFileSync(file, "utf8").replace(/^\uFEFF/, ""));

function history(base, config, site) {
  const diagnostics = { ignored: 0, invalid: 0, excludedRows: 0 };
  // Rodadas anteriores à identificação só entram com atribuição explícita, fora do relatório original.
  const inventory = readOptional(base, "origens.json");
  const origins = inventory ? JSON.parse(inventory) : {};
  const rounds = [];
  for (const entry of fs.readdirSync(base, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.isSymbolicLink()) continue;
    const file = path.join(base, entry.name, "relatorio.json");
    const stat = fs.lstatSync(file, { throwIfNoEntry: false });
    if (!stat?.isFile() || stat.size > MAX_BYTES) { diagnostics.invalid++; continue; }
    try {
      const data = json(file);
      if ((site && (data?.site ?? origins[entry.name]) !== site) ||
          data?.market !== config.market || data.language !== config.language || isSample(data) ||
          data.research || !["api", "meta", "publico", "arquivo", "lote"].includes(data.source) ||
          !Array.isArray(data.matches)) { diagnostics.ignored++; continue; }
      const { started, source, matches, other = [] } = data;
      const term = clean(data.archive?.term || data.request?.theme, 100);
      if (!term || !Array.isArray(other) || typeof started !== "string" ||
          !/^\d{4}-\d{2}-\d{2}T[\d:.]+(?:Z|[+-]\d\d:\d\d)$/.test(started) ||
          !Number.isFinite(Date.parse(started))) { diagnostics.invalid++; continue; }
      rounds.push({ term, source, matches, other, started: new Date(started).toISOString() });
    } catch (error) {
      if (!(error instanceof SyntaxError || error instanceof SourceInputError)) throw error;
      diagnostics.invalid++;
    }
  }
  return { rounds, diagnostics };
}

const literal = value => String(value).replace(/[&<>"'\\\[\]()*_~|#\x60!]/g, c => "&#" + c.charCodeAt(0) + ";");
const labels = list => list.map(literal).join(", ");
const date = value => value ? literal(value.slice(0, 10)) : "sem data";
const ranking = rows => rows.map(row => literal(row.value) + " (" + row.total + ")").join(", ") || "sem registros";

function piece(item, latest) {
  const lines = [
    "### " + (latest && item.firstSeen === latest ? "Nova na coleta · " : "") + literal(item.title),
    [literal(item.advertiser || "Anunciante ausente"), literal(item.network),
      item.competitor ? literal(item.competitor) + " (" + item.relationship + ")" : "vínculo a verificar",
      "peça " + date(item.date), item.url ? "[Consultar peça](" + item.url + ")" : ""].filter(Boolean).join(" · "),
    "Pesquisa por **" + labels(item.queries) + "**. Vista de " + date(item.firstSeen) + " a " + date(item.lastSeen) + ".",
  ];
  if (item.text) lines.push("> " + literal(item.text));
  if (item.partialQueries?.length) lines.push("Sem todos os termos em " + labels(item.partialQueries) + ".");
  if (item.prices.length) lines.push("Valores citados em contexto · " + labels(item.prices));
  if (item.offers.length) lines.push("Sinais de oferta · " + labels(item.offers));
  if (item.arguments.length) lines.push("Argumentos · " + labels(item.arguments));
  return lines.join("\n\n");
}

function markdown(report) {
  const { ads, partial, months, competitors, newest, searches, latest, diagnostics } = report;
  const lines = [
    "# Radar de anúncios · " + marketName(report.market),
    "Gerado em " + report.generatedAt + ". Última busca incluída em " + (latest || "nenhuma rodada") + ".",
    "## Sumário", "- [Histórico](#histórico)\n- [Sinais](#sinais)\n- [Empresas acompanhadas](#empresas-acompanhadas)\n" +
      (report.research ? "- [Empresas e oportunidades](#empresas-e-oportunidades)\n" : "") +
      "- [Peças](#peças)\n- [Parciais](#parciais)\n- [Limites](#limites)",
    "## Histórico",
    searches.length + " buscas · " + ads.length + " peças distintas · " + newest.length +
      " vistas pela primeira vez na última busca · " + partial.length + " parciais.",
    "Meses no fuso " + literal(report.timezone) + ". Os demais horários de coleta estão em UTC.",
    ["| Mês | Buscas | Peças | Novas no histórico |", "| --- | ---: | ---: | ---: |",
      ...months.map(m => "| " + [m.month, m.searches, m.uniqueAds, m.newAds].join(" | ") + " |")].join("\n"),
    searches.length ? searches.slice().reverse().map(row => "- " + row.started + " · " + row.source + " · " +
      literal(row.term) + " · " + row.matches + " com todos os termos e " + row.partial + " parciais antes da revisão.").join("\n")
      : "Nenhuma busca utilizável no histórico local. Para coletar, escolha um termo com a opção --search.",
    "## Sinais", "Número de peças distintas em que cada sinal aparece, considerando somente as correspondências completas.",
    "**Termos** · " + ranking(report.terms), "**Ofertas** · " + ranking(report.offers), "**Argumentos** · " + ranking(report.arguments),
    "## Empresas acompanhadas", competitors.length ? competitors.map(c => "- " + literal(c.name) + " · " + c.relationship +
      " · " + c.total + " peças · " + date(c.lastSeen)).join("\n") : "Nenhuma empresa ativa no cadastro.",
    report.research && marketMarkdown(report.research, literal),
    "## Peças", ...ads.map(ad => piece(ad, latest)), ads.length ? "" : "Nenhuma peça com todos os termos.",
    "## Parciais", ...partial.map(ad => piece(ad)), partial.length ? "" : "Nenhuma correspondência parcial isolada.",
    "## Limites",
    diagnostics.ignored + " relatórios fora do recorte · " + diagnostics.invalid + " inválidos · " +
      diagnostics.excludedRows + " linhas excluídas por formato, tipo de fonte ou anunciante desativado.",
    "A novidade é relativa a estas buscas e depende do termo pesquisado. Uma peça pode ser antiga ou estar inativa. " +
      "O histórico não mede vendas, cliques ou alcance. Preços podem indicar parcelas ou condições especiais. " +
      "Confira os argumentos e a relação de concorrência na oferta pública antes de planejar uma campanha.",
  ];
  return lines.filter(Boolean).join("\n\n");
}

async function run(args = [], { project = root, now = new Date(), log = console.log, collect } = {}) {
  const { values } = parseArgs({ args, options: { search: { type: "string", multiple: true }, help: { type: "boolean", short: "h" } } });
  if (values.help) return log(usage);
  const read = name => json(path.join(project, "content", "settings", name + ".json"));
  const config = read("adsPost");
  const businessFile = readOptional(project, "content/settings/business.json");
  const site = businessFile ? JSON.parse(businessFile).siteUrl : undefined;
  const { market, timezone } = config;
  marketName(market);
  const competitors = directoryOf(read("competitors").competitors);
  const researchFile = readOptional(project, "content/settings/marketResearch.json");
  const catalog = researchFile ? JSON.parse(researchFile) : null;
  const research = catalog && (!site || catalog.site === site) && marketResearch(catalog, config, competitors);
  const build = directory(project, ".build");
  const base = directory(build, "ads");
  const source = directory(base, market);
  if (values.search) {
    const [term] = values.search;
    check(values.search.length === 1 && term.trim().length >= 3, "Informe um único termo com ao menos três caracteres.");
    log("Pesquisa sem IA. A fonte de anúncios configurada pode cobrar pelo acesso.");
    const lookup = collect ?? ((args, options) => {
      const cli = require("../../blog/src/lib/ads-post/cli.cjs");
      return cli.run(args, { ...options, env: cli.localEnvironment() });
    });
    await lookup(["--search", term.trim(), "--sem-ia"], { config, base, log, now });
  }
  const report = analyze({ ...history(source, config, site), market, timezone, directory: competitors, now });
  if (site) report.site = site;
  if (research) report.research = research;
  const folder = directory(directory(build, "radar"), market);
  save(folder, "relatorio.md", markdown(report));
  save(folder, "relatorio.json", report);
  const signals = research && campaignSignals(report, catalog, config);
  if (signals) {
    save(folder, "sinais.json", signals);
    log("Sinais por segmento · " + path.relative(project, path.join(folder, "sinais.json")));
  }
  log("Radar " + market + " · " + report.searches.length + " buscas · " + report.ads.length + " anúncios distintos · " +
    report.newest.length + (report.newest.length === 1 ? " novo" : " novos") + " na última busca · " + report.partial.length + " parciais.");
  if (report.diagnostics.invalid) log("Relatórios inválidos ignorados · " + report.diagnostics.invalid);
  if (research) log("Mercado · " + research.segments.length + " segmentos de compra · " +
    research.profiles.filter(profile => profile.model).length + " modelos com fonte.");
  log(path.relative(project, path.join(folder, "relatorio.md")));
  return report;
}

if (require.main === module) {
  run(process.argv.slice(2)).catch(error => {
    if (error instanceof EditorialError || error instanceof SourceInputError) console.error(error.message);
    else if (error.code?.startsWith("ERR_PARSE_ARGS")) console.error(usage);
    else console.error("Confira as configurações, os relatórios de anúncios e as pastas de saída do radar.");
    process.exitCode = 1;
  });
}

module.exports = { run };
