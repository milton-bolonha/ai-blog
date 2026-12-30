const { isAdSource } = require("./source-catalog.cjs");
const { collectSources, enabledSources, researchSource, searchPublications } = require("./sources.cjs");
const { check, settings, validateSettings, brief } = require("./settings.cjs");
const { filterRecords, topics, duplicate, independent, rank } = require("./selection.cjs");
const { createCover } = require("./cover.cjs");
const { online } = require("./writers.cjs");
const { categories, catalog, draft } = require("./article.cjs");
const { topAds, comparable } = require("./metrics.cjs");
const { brandName, brandDescription, brandKeywords } = require("../../../../content/settings/business.json");
const ai = require("../../../../content/settings/ai.json");

function checkSources(statuses, records, notify) {
  const failures = statuses.filter(s => isAdSource(s.fonte) &&
    ["erro", "sem_chave", "limite"].includes(s.estado));
  if (!failures.length) return true;
  let reason = "A pesquisa não respondeu com dados válidos. Confira país, idioma e amostras.";
  if (failures.some(s => s.estado === "limite")) reason = "Limite de consultas da fonte atingido.";
  if (failures.some(s => s.estado === "sem_chave")) reason = "Acesso recusado pela fonte de anúncios.";
  if (failures.every(s => s.amostrasIgnoradas && !s.foraDoMercado)) {
    reason = "A pesquisa contém amostras que não podem ser usadas como anúncios reais.";
  }
  check(records.some(row => row.tipo === "anuncio"), reason);
  notify(reason + " Seleção parcial, somente para revisão");
  return false;
}

async function publicResults({ report, enabled, fetchImpl, notify }) {
  const theme = report.request.theme;
  notify("Consultando portais brasileiros de publicidade e produção gráfica");
  const research = await searchPublications({ theme, enabled, target: report, fetchImpl });
  const message = research.unavailable.length === research.consulted
    ? "Os portais não responderam. A pesquisa ficou inconclusiva."
    : "Pesquisa de referências concluída. Nenhuma chamada de IA ou publicação.";
  return { report: { ...report, source: "portais", mode: "pesquisa", research, message,
    note: "Matérias de imprensa não comprovam anúncios ativos nem desempenho." } };
}

async function research({ config, enabled, env, radarFile, now, fetchImpl, notify, beforeSearch, report, source }) {
  const { market, language, request, themes } = report;
  await beforeSearch?.();
  const label = { api: "Consultando a integração", meta: "Consultando a Biblioteca da Meta" };
  notify((label[source] || "Lendo pesquisa salva") + " em " + market + " (" + language + ")");
  const { records, statuses, validForPublishing } = await collectSources({
    config, enabled, themes, env, radarFile, fetchImpl, now, source,
  });
  const complete = checkSources(statuses, records, notify);
  if (request.theme && env.GITHUB_ACTIONS !== "true") {
    const found = records.filter(row => row.tipo === "anuncio" && row.campo !== "metadados");
    report.matches = found.slice(0, 10).map(({ fonte, titulo, texto, url }) =>
      ({ fonte, title: (titulo || texto).replace(/\p{Cc}/gu, " ").slice(0, 135), url }));
  }
  const { ads, context, skipped } = filterRecords(records, request, themes);
  Object.assign(report, { source, sources: statuses, total: records.length, eligible: ads.length, skipped,
    topAds: topAds(ads),
    references: ads.map(({ fonte, id, url, data, metricas, impact }) =>
      ({ fonte, id, url, data, metricas, impact })) });
  return { ads, context, complete, validForPublishing };
}

function canPublish({ ads, context, complete, validForPublishing }, winner) {
  if (!complete || !validForPublishing || !winner.impact || winner.attraction < 14) return false;
  const measured = winner.evidence.map(index => ads[index]).filter(ad => ad.impact !== undefined);
  return comparable(measured).some(group => independent(group, context).valid);
}

async function writeArticle({ report, engine, business, inventory, requestId, now, notify, publish }) {
  const { request, winner, market, language } = report;
  notify("Escrevendo o artigo");
  report.calls.writing++;
  const article = await engine.write({ winner, categories, business });
  notify("Preparando a imagem de destaque");
  const cover = await createCover({ title: winner.title, slug: winner.slug, category: article.category,
    tags: article.tags, market, language });
  notify("Conferindo o Markdown");
  const markdown = draft({ winner, article, inventory, requestId, cover, market, language, publish: report.publish,
    date: request.publishAt ? new Date(request.publishAt) : now });
  const message = report.publish ? "Artigo elegível para publicação." :
    publish ? "Rascunho para revisão. Confira a validade do lote, as métricas e o título." : "Rascunho pronto.";
  return { report: { ...report, message }, markdown, cover };
}

async function generate({
  config = settings, overrides = {}, now = new Date(), publish = false, scheduled = false,
  env = {}, radarFile, fetchImpl = fetch, inventory = catalog(now), requestId, beforeAI, beforeSearch, suggestOnly = false, notify = () => {},
} = {}) {
  validateSettings(config);
  const request = brief(config, overrides);
  const themes = topics(config, request, now);
  const { market, language } = config;
  const report = { mode: "IA", market, language, request, themes, started: now.toISOString(),
    note: "Os interesses são hipóteses editoriais. O impacto é relativo à amostra da consulta.",
    choices: [], calls: { analysis: 0, writing: 0 } };
  const stop = (message, completed = false) => ({ report: { ...report, message, completed } });
  if (!config.enabled || !(scheduled ? config.scheduleEnabled : config.manualEnabled)) return stop("Geração desligada.");
  if (request.title && duplicate(request.title, inventory)) return stop("Título já coberto. Revise o artigo existente.", true);
  const enabled = enabledSources({ ...config, sourcesDisabled: request.sourcesDisabled });
  const source = researchSource(env, radarFile, enabled);
  // Só um termo digitado no terminal pode iniciar a pesquisa pública complementar.
  const manualSearch = !scheduled && env.GITHUB_ACTIONS !== "true" && overrides.mode === "theme" && !!overrides.theme;
  if (!source && manualSearch && market === "BR" && language === "pt-BR" && enabled.includes("portais")) {
    return publicResults({ report, enabled, fetchImpl, notify });
  }
  check(enabled.some(isAdSource), "Habilite uma fonte de anúncios em Settings → Ads Post.");
  const saved = radarFile ? ".build/ads/pesquisa_" + market + ".json" : "ADS_RADAR_JSON";
  const direct = enabled.includes("meta") ? "a Biblioteca da Meta (META_AD_LIBRARY_TOKEN), " : "";
  check(source, "Sem pesquisa de anúncios para " + market + ". Configure " + direct + "uma fonte em ADS_PROVIDER_URL " +
    "ou use dados já coletados em " + saved + ". Nenhuma chamada de IA foi feita.");
  check(beforeAI, "Configure uma reserva de uso antes de gerar.");
  const canPreview = manualSearch && !env.CHATGPT_API_KEY?.trim() && !env.OPENAI_API_KEY?.trim();
  const engine = canPreview ? null : online(env, fetchImpl, ai, config);
  if (manualSearch && engine) notify("Com anúncios elegíveis, o gerador poderá usar créditos de IA");
  const result = await research({ config, enabled, env, radarFile, now, fetchImpl, notify, beforeSearch, report, source });
  const { ads, context, complete } = result;
  if (!ads.length) return stop("Sem anúncios válidos para esta rodada.", complete);
  if (!independent(ads, context).valid) return stop("Faltam anunciantes independentes ou uma consulta pertinente.", complete);
  if (!engine) return stop("Pesquisa concluída. Configure CHATGPT_API_KEY para comparar títulos e redigir.");
  await beforeAI();
  notify("Comparando títulos");
  const business = { market, language, brandName, brandDescription, brandKeywords };
  const maxCandidates = request.title ? 1 : config.maxCandidates;
  const args = { request, ads, context, maxCandidates, business, themes,
    inventory: inventory.filter(p => p.available).map(({ title, tags }) => ({ title, tags })).slice(0, 120) };
  report.calls.analysis++;
  const ranked = rank(await engine.choose(args), { ...args, inventory });
  Object.assign(report, ranked);
  if (!ranked.winner) return stop("Nenhum título passou na revisão editorial.");
  if (suggestOnly || request.mode === "suggestOnly") return stop("Sugestões prontas. Redação desativada.");
  report.publish = publish && canPublish(result, ranked.winner);
  if (publish && !report.publish) notify(result.validForPublishing
    ? "Revisão necessária por sinal de impacto ou cobertura insuficiente"
    : "Lote sem validade para publicação automática. Artigo reservado para revisão");
  return writeArticle({ report, engine, business, inventory, requestId, now, notify, publish });
}

module.exports = { generate };
