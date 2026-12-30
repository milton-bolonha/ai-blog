const fs = require("node:fs");
const path = require("node:path");
const { randomUUID } = require("node:crypto");
const { parseArgs, parseEnv } = require("node:util");
const { settings, marketName, validateSettings, check, EditorialError, scheduled, queueFiles, root } = require("./settings.cjs");
const { sourceLabels } = require("./source-catalog.cjs");
const { indicators } = require("./metrics.cjs");
const { generate } = require("./index.cjs");
const { SourceInputError } = require("./sources.cjs");
const { outputs, ledger } = require("./usage.cjs");
const { catalog } = require("./article.cjs");

const help = [
  "npm run ads             Buscar anúncios, escolher o título e gerar o post com IA",
  "npm run ads:titulos     Buscar anúncios e pedir à IA somente os títulos",
  "",
  'Para direcionar a busca, use npm run ads -- --search "impressão offset"',
  'Para manter seu título, use npm run ads -- --title "Como conferir a prova de cor?"',
  "Sem biblioteca configurada, --search consulta referências públicas no Brasil, sem IA.",
  "Os comandos com IA usam as fontes configuradas e podem gerar custos.",
  "O terminal salva em .build/ads/ sem publicar. Mais opções em docs/ads-post.md.",
].join("\n");

function options(args) {
  const string = { type: "string" }, flag = { type: "boolean" };
  const { values } = parseArgs({ args, options: {
    help: { ...flag, short: "h" }, search: string, title: string, titles: flag,
    "publish-at": string, disable: string, scheduled: flag,
  } });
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

function publicSummary({ research, message, request, note }, log) {
  const { term, items, libraries, unavailable, consulted } = research;
  log("Referências públicas para “" + request.theme + "” · Brasil");
  if (term !== request.theme) log("Termo usado nos portais · " + term);
  log((consulted - unavailable.length) + "/" + consulted + " portais responderam · " + items.length + " referências exibidas");
  if (unavailable.length) log("Indisponíveis · " + unavailable.join(", "));
  for (const item of items) {
    log("  " + [item.date, item.publisher, item.title].filter(Boolean).join(" · "));
    log("  " + item.url);
  }
  log(note);
  if (libraries.length) log("Bibliotecas disponíveis para consulta manual");
  for (const { fonte, url } of libraries) log("  " + sourceLabels[fonte] + " · " + url);
  if (libraries.some(item => item.fonte === "meta")) {
    log("Para consultar peças diretamente na Meta, configure META_AD_LIBRARY_TOKEN em blog/.env.local.");
  }
  log(message);
}

function summary(report, log) {
  if (report.research) return publicSummary(report, log);
  if (report.matches?.length) {
    log("Anúncios recebidos antes do filtro editorial · até 10");
    for (const { fonte, title, url } of report.matches) {
      log("  " + sourceLabels[fonte] + " · " + title);
      if (url) log("  " + url);
    }
  }
  if (report.skipped?.foraDaEscola) log("Fora da área gráfica · " + report.skipped.foraDaEscola);
  if (report.skipped?.foraDaPauta) log("Fora do tema solicitado · " + report.skipped.foraDaPauta);
  log((report.total ?? 0) + " registros · anúncios selecionados " + (report.eligible ?? 0));
  if (report.topAds?.length) {
    log("Métricas dos anúncios selecionados · pesquisa em " + marketName(report.market));
    for (const group of report.topAds) {
      const top = group.anuncios[0].valor;
      const ids = group.anuncios.filter(a => a.valor === top).map(a => report.references[a.index].id);
      log("  " + group.fonte + " · " + group.inicio + " a " + group.fim + " · " +
        indicators[group.metrica].label + " · máximo " + top + " · " + ids.join(", "));
    }
  } else if (report.eligible) log("Sem métricas comparáveis de anúncios nesta rodada.");
  if (report.invalidChoices?.length) log("Sugestões inválidas descartadas · " + report.invalidChoices.length);
  if (report.choices.length) log("Notas editoriais dos títulos · relevância e atratividade estimadas");
  for (const choice of report.choices) {
    log("  " + (choice.reason || (choice === report.winner ? "Escolhido" : "Alternativa")) +
      " · " + choice.relevance + "/100 · atratividade " + choice.attraction + "/20 · impacto " + (choice.impact ?? "indisponível") +
      " · nota final " + choice.score + " · " + choice.title);
  }
  if (report.winner) log(report.winner.explanation);
  log(report.message);
}

function planRun({ parsed, ci, env, config, now, done, queue }) {
  if (parsed.scheduled) {
    const next = scheduled(config, now, done, queue());
    if (!next) return;
    const publish = ci && env.GITHUB_EVENT_NAME === "schedule" && next.recurring === true &&
      config.autoPublish === true && env.CMYK_ADS_AUTO_PUBLISH === "true";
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
  summary(report, log);
  save("relatorio.json", JSON.stringify({ ...report, requestId: id }, null, 2) + "\n");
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

async function run(args, { env = process.env, now = new Date(), log = console.log, base = outputs,
  config = settings, queue = queueFiles, fetchImpl = fetch } = {}) {
  const parsed = options(args);
  if (parsed.help) return log(help);
  const ci = env.GITHUB_ACTIONS === "true" && env.ADS_DELIVER === "true";
  const action = parsed.titles ? "Títulos com IA" : "Geração com IA";
  log(parsed.search ? "Ads Post · Pesquisa de anúncios" : "Ads Post · " + action + ". A pesquisa e a IA podem gerar custos.");
  validateSettings(config);
  const inventory = catalog(now);
  const usage = ledger(base);
  const done = new Set([...inventory.map(p => p.adsRequest), ...usage.receipts().map(r => r.id)]);
  const plan = planRun({ parsed, ci, env, config, now, done, queue });
  if (!plan) return log("Agenda desligada ou sem pauta vencida.");
  const { id, publish, overrides } = plan;
  if (done.has(id)) return log("Rodada já processada.");
  function reserve(charged) {
    usage.reserve(id, config, now, charged);
    if (ci) fs.appendFileSync(env.GITHUB_OUTPUT, "reserved=true\n");
  }
  const result = await generate({
    config, now, publish, env, fetchImpl, requestId: id, inventory, overrides,
    radarFile: env.GITHUB_ACTIONS === "true" ? undefined : path.join(base, "pesquisa_" + config.market + ".json"),
    scheduled: parsed.scheduled, suggestOnly: parsed.titles, notify: step => log(step + "…"),
    beforeSearch() { usage.checkAvailable(id, config, now); },
    beforeAI() { reserve(true); },
  });
  // Pautas repetidas e pesquisas concluídas sem candidatos também liberam a fila.
  if (parsed.scheduled && result.report.completed && !result.report.calls.analysis) reserve(false);
  const saved = saveResult(result, { base, id, now, log, ci, env });
  const { research } = result.report;
  if (research && research.unavailable.length === research.consulted) {
    throw new SourceInputError("Confira a conexão e tente novamente.");
  }
  return saved;
}

// Configuração privada do terminal. A Action usa apenas os segredos do job.
function localEnvironment(env = process.env, file = path.join(root, "blog", ".env.local")) {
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
    env: args.includes("--help") || args.includes("-h") ? {} : localEnvironment(),
  })).catch(error => {
    if (error instanceof EditorialError || error instanceof SourceInputError) console.error(error.message);
    else if (error.code?.startsWith("ERR_PARSE_ARGS")) console.error("Parâmetros inválidos. Use npm run ads -- --help.");
    else console.error("A rodada falhou. Confira a pasta de saída, a configuração, a conexão e o formato das respostas.");
    process.exitCode = 1;
  });
}
module.exports = { run, options, localEnvironment };
