const { lstatSync } = require("node:fs");
const { isIP } = require("node:net");
const { metaLibrary } = require("./meta-library.cjs");
const { region: { validRegion } } = require("./host.cjs");
const { sources, isAdSource, isVideoSource, enabledSources } = require("./source-catalog.cjs");
const { dateOf } = require("./settings.cjs");
const { MAX_BYTES, SourceInputError, radar, readInput } = require("./sources-import.cjs");
const { clean, parseRecords, uniqueRecords } = require("./source-records.cjs");

const LIMIT = 20;

function manual(fonte, term, { market, language }) {
  const q = encodeURIComponent(term);
  const lang = language.split("-")[0];
  if (isVideoSource(fonte)) return "https://www.youtube.com/results?gl=" + market + "&hl=" + lang + "&search_query=" + q;
  return {
    meta: "https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=" + market + "&q=" + q +
      "&media_type=all&search_type=keyword_unordered",
    google: "https://adstransparency.google.com/?region=" + market,
    linkedin: "https://www.linkedin.com/ad-library/search?countries=" + market + "&keyword=" + q,
    tiktok: "https://library.tiktok.com/ads?region=" + market + "&adv_name=" + q + "&query_type=1",
    tiktokTop: "https://ads.tiktok.com/business/creativecenter/inspiration/topads/pc/" + lang + "?period=30&region=" + market,
    searchConsole: "https://search.google.com/search-console/",
    keywordPlanner: "https://ads.google.com/aw/keywordplanner/",
  }[fonte];
}

async function request(fetchImpl, url, options) {
  const response = await fetchImpl(url, { method: "GET", ...options, signal: AbortSignal.timeout(10000), redirect: "error" });
  if (!response.ok) {
    await response.body?.cancel?.().catch(() => {});
    throw Object.assign(new Error("Falha na consulta."), { status: response.status });
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of response.body) {
    size += chunk.length;
    if (size > MAX_BYTES) throw new SourceInputError();
    chunks.push(chunk);
  }
  return new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks));
}

function providerMethod(env) {
  const method = env.ADS_PROVIDER_METHOD?.trim().toUpperCase() || "POST";
  if (!["GET", "POST"].includes(method)) throw new SourceInputError("Use GET ou POST em ADS_PROVIDER_METHOD.");
  return method;
}

async function provider(fetchImpl, env, temas, fontes, { market, language }) {
  // URL definida somente no ambiente confiável do servidor, nunca em uma pauta ou no CMS.
  const url = new URL(env.ADS_PROVIDER_URL);
  if (url.protocol !== "https:" || url.username || url.password || url.port || url.search || url.hash ||
      isIP(url.hostname) || !/^[\w.-]+\.[a-z]{2,}$/i.test(url.hostname) ||
      /\.(?:localhost|local|internal)$/.test(url.hostname)) throw new SourceInputError();
  const method = providerMethod(env);
  const headers = { Accept: "application/json" };
  if (env.ADS_PROVIDER_TOKEN) headers.Authorization = "Bearer " + env.ADS_PROVIDER_TOKEN;
  const options = { method, headers };
  const data = { pais: market, idioma: language, temas, fontes, limitePorFonte: LIMIT };
  if (method === "POST") {
    headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(data);
  } else {
    for (const [key, field] of Object.entries(data)) {
      for (const value of Array.isArray(field) ? field : [field]) url.searchParams.append(key, value);
    }
  }
  return radar(await request(fetchImpl, url, options), { fromApi: true });
}

async function youtube(fetchImpl, key, themes, fonte, { market, language }) {
  const url = new URL("https://www.googleapis.com/youtube/v3/search");
  url.search = new URLSearchParams({
    part: "snippet", type: "video", regionCode: market, relevanceLanguage: language.split("-")[0], maxResults: String(LIMIT),
    q: themes.join("|"), ...(fonte === "youtube" ? { videoPaidProductPlacement: "true" } : {}),
  });
  const response = JSON.parse(await request(fetchImpl, url, { headers: { "X-Goog-Api-Key": key } }));
  const registros = response.items.map(({ id, snippet }) => ({
    id: id.videoId, titulo: snippet.title, texto: snippet.description, autor: snippet.channelTitle, data: snippet.publishedAt,
  }));
  return { pais: market, idioma: language, lotes: [{ fonte, tema: themes.join(", "), registros }] };
}

// Uma única fonte de pesquisa por rodada. Erros da coleta não acionam um lote antigo.
function researchSource(env, file, enabled) {
  if (env.ADS_PROVIDER_URL?.trim()) return "api";
  if (enabled.includes("meta") && env.META_AD_LIBRARY_TOKEN?.trim()) return "meta";
  if (env.ADS_RADAR_JSON?.trim()) return "lote";
  if (file && env.GITHUB_ACTIONS !== "true") {
    const stat = lstatSync(file, { throwIfNoEntry: false });
    if (stat && !stat.isFile()) throw new SourceInputError("A pesquisa deve ser um arquivo regular.");
    if (stat) return "arquivo";
  }
  return "publico";
}

// O formato original não exige uma data de validade. Ele pode alimentar
// uma revisão. Um lote persistido só autoriza publicação com prazo explícito.
function validateExpiry(doc, now) {
  if (doc.validoAte === undefined) return false;
  const expiry = dateOf(doc.validoAte, "Confira validoAte no arquivo de pesquisa. Use data e hora com fuso.");
  if (expiry <= now) throw new SourceInputError("Arquivo de pesquisa vencido. Atualize a pesquisa antes de gerar.");
  return true;
}

function failureStatus(error) {
  if (error?.status === 429) return "limite";
  if ([401, 403].includes(error?.status)) return "sem_chave";
  return "erro";
}

async function query(allowed, load, target, now) {
  const consultadoEm = now.toISOString();
  try {
    const doc = await load();
    if (doc.validoAte !== undefined) validateExpiry(doc, now);
    const result = parseRecords(doc, allowed, "api", target);
    for (const status of result.stats.values()) status.consultadoEm = consultadoEm;
    return { ...result, validForPublishing: true };
  } catch (error) {
    const estado = failureStatus(error);
    const stats = new Map(allowed.map(fonte => [fonte, { fonte, estado, consultadoEm }]));
    return { records: [], stats, validForPublishing: false };
  }
}

async function loadResearch({ source, env, input, radarFile, fetchImpl, now }, allowed, terms, target) {
  if (input != null) {
    const result = parseRecords(await readInput(input), allowed, "importacao", target);
    return { ...result, validForPublishing: false };
  }
  if (source === "publico") {
    const { publicAds } = require("./public-ads.cjs");
    return publicAds({ get: request.bind(null, fetchImpl), enabled: allowed, term: terms[0], target, limit: LIMIT, now });
  }
  if (source === "meta") {
    const diagnostics = [];
    const load = () => metaLibrary({
      get: request.bind(null, fetchImpl), token: env.META_AD_LIBRARY_TOKEN.trim(), terms, target, limit: LIMIT, now,
      diagnostics,
    });
    const result = await query(["meta"], load, target, now);
    return { ...result, metaResults: diagnostics };
  }
  if (source === "api") {
    return query(allowed, () => provider(fetchImpl, env, terms, allowed, target), target, now);
  }
  const doc = source === "lote" ? radar(env.ADS_RADAR_JSON) : await readInput(radarFile);
  const validForPublishing = validateExpiry(doc, now);
  return { ...parseRecords(doc, allowed, "lote", target), validForPublishing };
}

function summarize(records, stats, enabled, target, term, hasVideoKey) {
  const counts = Map.groupBy(records, row => row.fonte);
  return sources.map(fonte => {
    const quantidade = counts.get(fonte)?.length ?? 0;
    if (!enabled.includes(fonte)) return { fonte, estado: "desligada", quantidade };
    const estado = isVideoSource(fonte) && hasVideoKey ? "pulado" : "manual";
    const status = { fonte, estado, ...stats.get(fonte), quantidade };
    if (!quantidade) status.manualUrl = manual(fonte, term, target);
    return status;
  });
}

async function collectSources({ config, input, radarFile, themes = [], env = {}, fetchImpl = fetch,
  now = new Date(), enabled = enabledSources(config), source = researchSource(env, radarFile, enabled) }) {
  const { market = "BR", language = "pt-BR" } = config;
  if (!validRegion(language, market)) throw new SourceInputError("Confira o país e o idioma dos anúncios.");
  const target = { market, language };
  const terms = themes.slice(0, 4).map(t => clean(t, 100)).filter(Boolean);
  const videoKey = input == null && source !== "publico" && env.YOUTUBE_API_KEY;
  const allowed = enabled.filter(f => !isVideoSource(f) || !videoKey);
  const ready = input != null || (source && enabled.some(isAdSource) && terms.length);
  const result = ready && allowed.length
    ? await loadResearch({ source, env, input, radarFile, fetchImpl, now }, allowed, terms, target)
    : { records: [], stats: new Map(), validForPublishing: false };
  const { records, stats, validForPublishing } = result;
  if (videoKey && records.some(row => row.tipo === "anuncio" && row.campo !== "metadados")) {
    for (const fonte of enabled.filter(isVideoSource)) {
      const extra = await query([fonte], () => youtube(fetchImpl, videoKey, terms, fonte, target), target, now);
      records.push(...extra.records);
      stats.set(fonte, extra.stats.get(fonte));
    }
  }
  const unique = uniqueRecords(records);
  const statuses = summarize(unique, stats, enabled, target, terms[0] || "", videoKey);
  return { records: unique, statuses, validForPublishing, metaResults: result.metaResults, archive: result.archive };
}

async function searchPublications(theme, fetchImpl) {
  const { publicResearch } = require("./public-research.cjs");
  return publicResearch(theme, request.bind(null, fetchImpl));
}

function manualLibraries(enabled, theme, target) {
  return enabled.filter(isAdSource).map(fonte => ({
    fonte, url: manual(fonte, theme, target), estado: "manual",
  }));
}

module.exports = { collectSources, SourceInputError, enabledSources, researchSource, searchPublications,
  manualLibraries, providerMethod, LIMIT };
