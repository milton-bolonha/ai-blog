const path = require("node:path");
const { parseEnv } = require("node:util");
const { envFile } = require("../../../blog/src/lib/ads-post/host.cjs");
const { check, publicPath, queryText, site, read } = require("./common.cjs");

// Somente para leituras com --sync. Os identificadores podem persistir localmente.
// Não carregar outras variáveis no processo nem obter credenciais do arquivo.
function reportingEnvironment(env = process.env, file = envFile) {
  const local = parseEnv(read(path.dirname(file), path.basename(file)) ?? "");
  return {
    GSC_SITE: env.GSC_SITE ?? local.GSC_SITE,
    GA4_PROPERTY_ID: env.GA4_PROPERTY_ID ?? local.GA4_PROPERTY_ID,
    GOOGLE_ACCESS_TOKEN: env.GOOGLE_ACCESS_TOKEN,
  };
}

// Tokens OAuth temporários apenas no processo. Nunca aceitar uma URL de destino do usuário.
async function post(url, body, token, fetchImpl) {
  check(token && !/\s/.test(token), "Informe GOOGLE_ACCESS_TOKEN de leitura no terminal. Veja docs/marketing.md.");
  const response = await fetchImpl(url, {
    method: "POST", redirect: "error", signal: AbortSignal.timeout(30000),
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  check(response.ok, "Google HTTP " + response.status + ". Confira a validade do token, acesso à propriedade, dimensões e cota.");
  return response.json();
}

async function paged(request, convert, limit = 25000) {
  const rows = [];
  let partial = false, discarded = 0, offset = 0;
  for (let i = 0; i < 4; i++) {
    const data = await request(offset, limit);
    const batch = data.rows ?? [];
    check(Array.isArray(batch) && batch.length <= limit, "Resposta inesperada do Google.");
    partial ||= Boolean(data.metadata?.subjectToThresholding || data.metadata?.dataLossFromOtherRow);
    for (const raw of batch) {
      const row = convert(raw);
      if (row) rows.push(row);
      else discarded++;
    }
    offset += batch.length;
    if (data.rowCount !== undefined ? offset >= data.rowCount : batch.length < limit) return { rows, partial, discarded };
    check(batch.length > 0, "Paginação incompleta. Tente sincronizar novamente.");
  }
  return { rows, partial: true, discarded };
}

const count = value => Number.isSafeInteger(value) && value >= 0;
function searchRow(row, queries) {
  const page = publicPath(row.keys?.[0]);
  const query = queries && queryText(row.keys?.[1]);
  if (!page || (queries && !query)) return null;
  const { clicks, impressions, position } = row;
  check(count(clicks) && count(impressions) && Number.isFinite(position) && position >= 0, "Métricas de pesquisa inválidas.");
  return { page, clicks, impressions, position, ...(queries && { query }) };
}

async function search(dates, env = reportingEnvironment(), fetchImpl = fetch) {
  const property = env.GSC_SITE || site + "/";
  const host = new URL(site).hostname;
  check(property === site + "/" || (property.startsWith("sc-domain:") &&
    /^[a-z0-9.-]+\.[a-z]+$/.test(property.slice(10)) && ("." + host).endsWith("." + property.slice(10))),
  "GSC_SITE precisa corresponder ao domínio da edição.");
  const url = "https://www.googleapis.com/webmasters/v3/sites/" + encodeURIComponent(property) + "/searchAnalytics/query";
  const query = (range, queries = false) => paged((startRow, rowLimit) => post(url, {
    ...range, startRow, rowLimit, dimensions: queries ? ["page", "query"] : ["page"],
    type: "web", dataState: "final",
    dimensionFilterGroups: [{ filters: [{ dimension: "page", operator: "contains", expression: site + "/" }] }],
  }, env.GOOGLE_ACCESS_TOKEN, fetchImpl), row => searchRow(row, queries));
  const current = await query(dates.current);
  const prior = await query(dates.prior);
  const terms = await query(dates.current, true);
  return { site, dates, current, prior, terms };
}

async function analytics(dates, env = reportingEnvironment(), fetchImpl = fetch) {
  check(/^\d{1,16}$/.test(env.GA4_PROPERTY_ID), "Informe GA4_PROPERTY_ID numérico. O código G-… é da tag.");
  const url = "https://analyticsdata.googleapis.com/v1beta/properties/" + env.GA4_PROPERTY_ID + ":runReport";
  const current = await paged((offset, limit) => post(url, {
    dateRanges: [dates.current], dimensions: [{ name: "customEvent:source_path" }, { name: "eventName" }],
    metrics: [{ name: "eventCount" }], offset: String(offset), limit: String(limit),
    orderBys: ["customEvent:source_path", "eventName"].map(dimensionName => ({ dimension: { dimensionName } })),
  }, env.GOOGLE_ACCESS_TOKEN, fetchImpl), raw => {
    const page = publicPath(raw.dimensionValues?.[0]?.value);
    const event = raw.dimensionValues?.[1]?.value;
    const total = Number(raw.metricValues?.[0]?.value);
    if (!page || !/^[a-z][a-z0-9_]{0,39}$/.test(event)) return null;
    check(count(total), "Contagem de eventos inválida.");
    return { page, event, total };
  });
  return { site, dates, current };
}

module.exports = { search, analytics, paged, reportingEnvironment };
