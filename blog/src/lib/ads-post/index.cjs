const { isAdSource } = require("./source-catalog.cjs");
const { collectSources, enabledSources, researchSource, searchPublications, manualLibraries, providerMethod, LIMIT } = require("./sources.cjs");
const { check, settings, validateSettings, brief } = require("./settings.cjs");
const { filterRecords, topics, duplicate, independent, rank, searchMatcher } = require("./selection.cjs");
const { createCover } = require("./cover.cjs");
const { online } = require("./writers.cjs");
const { categories, catalog, draft } = require("./article.cjs");
const { topAds, comparable } = require("./metrics.cjs");
const host = require("./host.cjs");
const { press } = require("./profile.cjs");
const { validateProfile } = require("./check.cjs");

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
  check(enabled.includes("portais") && press?.language === report.language && press.portals?.length,
    "Os portais de notícias estão desativados ou não foram configurados para este idioma.");
  notify("Consultando somente os portais de notícias");
  const research = await searchPublications(theme, fetchImpl);
  const message = research.unavailable.length === research.consulted
    ? "Os portais não responderam. A pesquisa ficou inconclusiva."
    : "Pesquisa de referências concluída. Nenhuma chamada de IA ou publicação.";
  return { report: { ...report, source: "portais", mode: "noticias", research, message,
    note: "Matérias de imprensa não comprovam anúncios ativos nem desempenho." } };
}

// A pesquisa local mostra o que veio da fonte, inclusive quando o setor impede a redação.
function adPreview(found, theme, selected) {
  const matchesTheme = searchMatcher(theme);
  const choices = new Set(selected.map(ad => ad.fonte + "/" + ad.id));
  const matches = [], other = [];
  for (const { fonte, id, autor, titulo, texto, url, data, network } of found) {
    const item = { fonte, id, advertiser: autor, network, title: titulo || texto, text: titulo && texto !== titulo ? texto : "", url, date: data,
      selected: choices.has(fonte + "/" + id) };
    (matchesTheme(titulo + " " + texto) ? matches : other).push(item);
  }
  return { matches, other };
}

async function research({ config, enabled, env, radarFile, now, fetchImpl, notify, beforeSearch, report, source, charged }) {
  const { market, language, request, themes } = report;
  await beforeSearch?.(charged);
  const method = source === "api" ? providerMethod(env) : ["meta", "publico"].includes(source) ? "GET" : null;
  const label = { publico: "Ad Repository (uma página pública, sem token)", api: "integração configurada", meta: "API da Biblioteca da Meta (até " + LIMIT + " por termo)" };
  notify((method ? method + " · " + label[source] : "Lendo pesquisa salva, sem nova consulta às bibliotecas") +
    " em " + market + " (" + language + ")");
  const { records, statuses, validForPublishing, metaResults, archive } = await collectSources({
    config, enabled, themes, env, radarFile, fetchImpl, now, source,
  });
  const complete = checkSources(statuses, records, notify);
  const found = records.filter(row => row.tipo === "anuncio" && row.campo !== "metadados");
  const selection = archive && !request.theme && !request.title ? { ...request, theme: archive.term } : request;
  const { ads, context, skipped } = filterRecords(records, selection, themes);
  const term = archive?.term || request.theme;
  if (term && env.GITHUB_ACTIONS !== "true") {
    Object.assign(report, adPreview(found, term, ads));
    if (archive) {
      report.videos = records.filter(row => row.fonte === "youtube")
        .map(row => ({ title: row.titulo, text: row.texto, network: row.network, date: row.data, url: row.url }));
    }
    if (!found.length) report.libraries = manualLibraries(enabled, term, report);
    report.mode = "pesquisa";
  }
  Object.assign(report, { source, method, archive, metaResults, sources: statuses, total: records.length, adsWithText: found.length,
    eligible: ads.length, skipped,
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
  env = {}, radarFile, fetchImpl = fetch, inventory = catalog(now), requestId, beforeAI, beforeSearch, suggestOnly = false,
  news = false, searchOnly = false, onResearch, notify = () => {},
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
  const manualSearch = !scheduled && env.GITHUB_ACTIONS !== "true" && overrides.mode === "theme" && !!overrides.theme;
  check(!searchOnly || (manualSearch && !suggestOnly && !news && !publish),
    'Use --sem-ia com --search "tema" em uma pesquisa local de anúncios.');
  if (news) {
    check(manualSearch && !suggestOnly && !publish, "Use a pesquisa de notícias apenas no terminal, sem geração.");
    return publicResults({ report, enabled, fetchImpl, notify });
  }
  check(enabled.some(isAdSource), "Habilite uma fonte de anúncios em Settings → Ads Post.");
  const source = researchSource(env, radarFile, enabled);
  // Uma única página e um tema por rodada pública.
  if (source === "publico") themes.splice(1);
  check(beforeAI, "Configure uma reserva de uso antes de gerar.");
  const canPreview = (manualSearch || (source === "publico" && !scheduled && !suggestOnly && !request.title &&
    env.GITHUB_ACTIONS !== "true")) && !env.CHATGPT_API_KEY?.trim() && !env.OPENAI_API_KEY?.trim();
  const engine = searchOnly || canPreview ? null : online(env, fetchImpl, host.ai, config);
  if (manualSearch && engine) notify("Com anúncios elegíveis, o gerador poderá usar créditos de IA");
  const result = await research({ config, enabled, env, radarFile, now, fetchImpl, notify, beforeSearch, report, source, charged: !!engine });
  onResearch?.(report);
  const { ads, context, complete } = result;
  if (!ads.length && report.archive && !report.adsWithText) return stop("Nenhum anúncio com texto utilizável nesta página. Nenhuma chamada de IA.", complete);
  if (!ads.length) return stop(report.adsWithText
    ? "Sem anúncios válidos para a pauta após o filtro do projeto."
    : "Sem anúncios válidos com texto nesta rodada.", complete);
  if (searchOnly) return stop("Pesquisa concluída. Nenhuma chamada de IA ou publicação.");
  if (!independent(ads, context).valid) return stop("Faltam anunciantes independentes ou uma consulta pertinente.", complete);
  if (!engine) return stop("Pesquisa concluída. Configure CHATGPT_API_KEY para comparar títulos e redigir.");
  validateProfile(config);
  await beforeAI();
  report.mode = "IA";
  notify("Comparando títulos");
  const { brandName, brandDescription, brandKeywords } = host.business;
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

module.exports = { generate, writeArticle };
