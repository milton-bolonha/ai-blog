const fs = require("node:fs");
const path = require("node:path");
const { randomUUID } = require("node:crypto");
const { parseArgs, parseEnv } = require("node:util");
const { envFile } = require("./host.cjs");
const { autoPublishFlag } = require("./profile.cjs");
const { settings, marketName, validateSettings, check, EditorialError, scheduled, queueFiles, root } = require("./settings.cjs");
const { showResults } = require("./results.cjs");
const { allowsEntry, enterArticle } = require("./local-entry.cjs");
const { SourceInputError } = require("./sources-import.cjs");

const help = [
  "npm run ads:post        Buscar anúncios, escolher o título e gerar o post com IA",
  "npm run ads:titulos     Buscar anúncios e pedir à IA somente os títulos",
  "",
  'Para direcionar a busca, use npm run ads:post -- --search "tema do projeto"',
  'Para ver apenas anúncios, use npm run ads:post -- --search "tema do projeto" --sem-ia',
  'Para manter seu título, use npm run ads:post -- --title "Título do seu artigo"',
  'npm run ads:noticias -- "tema" pesquisa só notícias, sem IA.',
  "Sem integração, a busca faz um GET público no Ad Repository. Sem seleção, todas as fontes são aceitas.",
  "Os comandos com IA usam as fontes configuradas e podem gerar custos.",
  "O terminal inclui o artigo no acervo local. Use --rascunho para salvar só em .build/ads/.",
].join("\n");

function options(args) {
  const string = { type: "string" }, flag = { type: "boolean" };
  const { values, positionals } = parseArgs({ args, allowPositionals: args.includes("--news"), options: {
    help: { ...flag, short: "h" }, search: string, title: string, titles: flag, news: flag, "sem-ia": flag,
    "publish-at": string, disable: string, scheduled: flag, rascunho: flag,
  } });
  if (values["sem-ia"] && !values.help) {
    check(values.search && !values.titles && !values.scheduled && !values.news &&
      values.title === undefined && values["publish-at"] === undefined,
      'Use --sem-ia apenas com --search "tema" e exclusões opcionais.');
  }
  if (values.news && !values.help) {
    check(!values.titles && !values.scheduled && values.title === undefined && values["publish-at"] === undefined,
      "A pesquisa de notícias é manual e não gera posts.");
    check(positionals.length === (values.search === undefined ? 1 : 0),
      'Use npm run ads:noticias -- "tema da pesquisa".');
    values.search ??= positionals[0];
  }
  const overrides = {};
  const search = values.search;
  if (search !== undefined) {
    check(search.trim().length >= 3, "Informe pelo menos três caracteres em --search.");
    Object.assign(overrides, { theme: search, mode: "theme" });
  }
  if (values.title !== undefined) Object.assign(overrides, { title: values.title, mode: "fixedTitle", theme: search ?? "" });
  if (values["publish-at"] !== undefined) overrides.publishAt = values["publish-at"];
  if (values.disable !== undefined) overrides.sourcesDisabled = values.disable.split(",").map(s => s.trim());
  check(!values.scheduled || !Object.keys(overrides).length, "A agenda lê os parâmetros da pauta. Retire os parâmetros manuais.");
  return { ...values, overrides };
}

function showResearch(report, log) {
  showResults(report, log);
  if (report.topAds?.length) {
    const { indicators } = require("./metrics.cjs");
    log("Métricas dos anúncios selecionados · pesquisa em " + marketName(report.market));
    for (const group of report.topAds) {
      const top = group.anuncios[0].valor;
      const ids = group.anuncios.filter(a => a.valor === top).map(a => report.references[a.index].id);
      log("  " + group.fonte + " · " + group.inicio + " a " + group.fim + " · " +
        indicators[group.metrica].label + " · máximo " + top + " · " + ids.join(", "));
    }
  } else if (report.eligible) log("Sem métricas comparáveis de anúncios nesta rodada.");
}

function showEditorial(report, log, message = report.message) {
  if (report.invalidChoices?.length) log("Sugestões inválidas descartadas · " + report.invalidChoices.length);
  if (report.choices.length) log("Notas editoriais dos títulos · relevância e atratividade estimadas");
  for (const choice of report.choices) {
    log("  " + (choice.reason || (choice === report.winner ? "Escolhido" : "Alternativa")) +
      " · " + choice.relevance + "/100 · atratividade " + choice.attraction + "/20 · impacto " + (choice.impact ?? "indisponível") +
      " · nota final " + choice.score + " · " + choice.title);
  }
  if (report.winner) log(report.winner.explanation);
  log(message);
}

function planRun({ parsed, ci, env, config, now, done, queue }) {
  if (parsed.scheduled) {
    const next = scheduled(config, now, done, queue());
    if (!next) return;
    const publish = ci && env.GITHUB_EVENT_NAME === "schedule" && next.recurring === true &&
      config.autoPublish === true && Boolean(autoPublishFlag) && env[autoPublishFlag] === "true";
    return { id: next.id, overrides: next.item, publish };
  }
  const id = ci ? env.ADS_REQUEST_ID || "run-" + env.GITHUB_RUN_ID : randomUUID();
  check(/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(id) ||
    (ci && !env.ADS_REQUEST_ID && /^run-\d{1,25}$/.test(id)), "Identificador de solicitação inválido.");
  return { id, overrides: parsed.overrides, publish: false };
}

function saveResult({ report, markdown, cover }, { base, id, now, log, ci, env }) {
  const folder = path.join(base, report.market, now.toISOString().replace(/[:.]/g, "-") + "-" + randomUUID().slice(0, 8));
  fs.mkdirSync(folder, { recursive: true });
  const save = (file, data) => {
    const target = path.join(folder, file);
    fs.writeFileSync(target, data, { flag: "wx", mode: 0o600 });
    log(path.relative(root, target));
  };
  const site = require("./host.cjs").business.siteUrl;
  save("relatorio.json", JSON.stringify({ ...report, site, requestId: id }, null, 2) + "\n");
  if (!ci && (report.research || report.matches || report.libraries)) {
    const lines = [];
    showResults(report, line => lines.push(line), true);
    save("resultados.txt", [...lines, report.message, ""].join("\n"));
  }
  if (markdown) {
    const slug = report.winner.slug;
    save(slug + ".jpg", cover.buffer);
    save(slug + ".md", markdown);
    if (ci) {
      check(env.GITHUB_OUTPUT && Buffer.byteLength(markdown) <= 90000, "Entrega inválida.");
      const dir = path.relative(base, folder).split(path.sep).join("/");
      fs.appendFileSync(env.GITHUB_OUTPUT, "slug=" + slug + "\nfolder=" + dir + "\npublish=" + report.publish + "\n");
    }
  }
  return { folder, report, markdown, cover };
}

async function run(args, { env = process.env, now = new Date(), log = console.log, base,
  config = settings, queue = queueFiles, fetchImpl = fetch, terminal = false } = {}) {
  const parsed = options(args);
  if (parsed.help) return log(help);
  const { generate } = require("./index.cjs");
  const { outputs, ledger } = require("./usage.cjs");
  const { catalog } = require("./article.cjs");
  base ??= outputs;
  const ci = env.GITHUB_ACTIONS === "true" && env.ADS_DELIVER === "true";
  const action = parsed.titles ? "Títulos com IA" : "Geração com IA";
  if (parsed.news) {
    check(env.GITHUB_ACTIONS !== "true", "Use a pesquisa de notícias apenas no terminal.");
    log("Pesquisa de notícias · Sem IA");
  } else {
    log(parsed.search ? "Ads Post · Pesquisa de anúncios" : "Ads Post · " + action + ". A pesquisa e a IA podem gerar custos.");
  }
  validateSettings(config);
  const inventory = parsed.news ? [] : catalog(now);
  const usage = ledger(base);
  const done = parsed.news ? new Set() : new Set([...inventory.map(p => p.adsRequest), ...usage.receipts().map(r => r.id)]);
  const plan = planRun({ parsed, ci, env, config, now, done, queue });
  if (!plan) return log("Agenda desligada ou sem pauta vencida.");
  const { id, publish, overrides } = plan;
  if (done.has(id)) return log("Rodada já processada.");
  function reserve(charged) {
    usage.reserve(id, config, now, charged);
    if (ci) fs.appendFileSync(env.GITHUB_OUTPUT, "reserved=true\n");
  }
  const output = { base, id, now, log, ci, env };
  let localReport;
  const result = await generate({
    config, now, publish, env, fetchImpl, requestId: id, inventory, overrides,
    radarFile: env.GITHUB_ACTIONS === "true" ? undefined : path.join(base, "pesquisa_" + config.market + ".json"),
    news: parsed.news, searchOnly: parsed["sem-ia"], scheduled: parsed.scheduled,
    suggestOnly: parsed.titles, notify: step => log(step + "…"),
    onResearch(report) {
      if (env.GITHUB_ACTIONS === "true") return;
      showResearch(report, log);
      localReport = report;
    },
    beforeSearch(charged) { usage.checkAvailable(id, config, now, charged); },
    beforeAI() { reserve(true); },
  }).catch(error => {
    if (localReport) {
      const message = error instanceof EditorialError ? error.message : "Falha após a pesquisa de anúncios.";
      const report = { ...localReport, completed: false, publish: false, message };
      showEditorial(report, log, "Geração interrompida. Nenhum artigo gerado.");
      saveResult({ report }, output);
      if (parsed.search) log("Para consultar só os anúncios, acrescente --sem-ia ao comando.");
    }
    throw error;
  });
  // Pautas repetidas e pesquisas concluídas sem candidatos também liberam a fila.
  if (parsed.scheduled && result.report.completed && !result.report.calls.analysis) reserve(false);
  if (!localReport) showResearch(result.report, log);
  showEditorial(result.report, log);
  const saved = saveResult(result, output);
  if (terminal && saved.markdown && allowsEntry(parsed, env)) {
    log("Artigo no acervo local, sem publicação externa · " + enterArticle(root, saved));
  }
  const news = result.report.research;
  if (news && news.unavailable.length === news.consulted) {
    throw new SourceInputError("Confira a conexão e tente novamente.");
  }
  return saved;
}

// Configuração privada do terminal. A Action usa apenas os segredos do job.
function localEnvironment(env = process.env, file = envFile) {
  if (env.GITHUB_ACTIONS === "true" || !fs.existsSync(file)) return env;
  const values = parseEnv(fs.readFileSync(file, "utf8"));
  const result = { ...env };
  for (const name of ["CHATGPT_API_KEY", "OPENAI_API_KEY", "ADS_RADAR_JSON", "ADS_PROVIDER_URL",
    "META_AD_LIBRARY_TOKEN", "ADS_PROVIDER_TOKEN", "ADS_PROVIDER_METHOD", "YOUTUBE_API_KEY"]) {
    if (env[name] === undefined && values[name]) result[name] = values[name];
  }
  return result;
}

if (require.main === module) {
  const args = process.argv.slice(2);
  Promise.resolve().then(() => run(args, {
    terminal: true,
    env: args.includes("--help") || args.includes("-h") || args.includes("--news") ? process.env : localEnvironment(),
  })).catch(error => {
    if (error instanceof EditorialError || error instanceof SourceInputError) console.error(error.message);
    else if (error.code?.startsWith("ERR_PARSE_ARGS")) console.error("Parâmetros inválidos. Use npm run ads:post -- --help.");
    else console.error("A rodada falhou. Confira a pasta de saída, a configuração, a conexão e o formato das respostas.");
    process.exitCode = 1;
  });
}
module.exports = { run, options, localEnvironment };
