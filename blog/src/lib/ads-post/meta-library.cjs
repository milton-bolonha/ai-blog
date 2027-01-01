const { SourceInputError } = require("./sources-import.cjs");

const endpoint = "https://graph.facebook.com/v27.0/ads_archive";
const fields = ["id", "page_name", "ad_creative_link_titles", "ad_creative_bodies",
  "ad_delivery_start_time", "bylines", "total_reach_by_location"];

function firstText(values) {
  return Array.isArray(values) ? values.find(value => typeof value === "string" && value.trim())?.trim() : undefined;
}

// Só comparar alcance acumulado quando o recorte coincide com o país e a
// veiculação começou no mesmo dia. Um total da UE não representa Portugal.
function reach(ad, market, today) {
  const location = market === "GB" ? "UK" : market;
  if (!["BR", "UK"].includes(location) || !Array.isArray(ad.total_reach_by_location)) return;
  const matches = ad.total_reach_by_location.filter(entry => entry?.key === location);
  if (matches.length !== 1) return;
  const value = matches[0].value;
  const start = ad.ad_delivery_start_time;
  if (!Number.isSafeInteger(value) || value < 0 || typeof start !== "string") return;
  const date = Date.parse(start);
  if (!Number.isFinite(date)) return;
  const inicio = new Date(date).toISOString().slice(0, 10);
  if (inicio <= today) return { pais: market, inicio, fim: today, alcanceEstimado: value };
}

function toRecord(ad, market, today) {
  // Ignorar peças com declaração de financiamento político ou social.
  if (!ad || ad.bylines || typeof ad.id !== "string" || !/^\d{1,30}$/.test(ad.id)) return;
  const titulo = firstText(ad.ad_creative_link_titles);
  const texto = firstText(ad.ad_creative_bodies);
  if (!titulo && !texto) return;
  return {
    id: ad.id, titulo, texto, autor: ad.page_name, data: ad.ad_delivery_start_time,
    metricas: reach(ad, market, today),
  };
}

async function metaLibrary({ get, token, terms, target, limit, now, diagnostics }) {
  const { market, language } = target;
  const today = now.toISOString().slice(0, 10);
  const lotes = [];
  for (const tema of new Set(terms)) {
    const url = new URL(endpoint);
    url.search = new URLSearchParams({
      ad_active_status: "ACTIVE", ad_type: "ALL", ad_reached_countries: JSON.stringify([market]),
      languages: JSON.stringify([language.split("-")[0]]), search_terms: tema, fields: fields.join(","),
      limit: String(limit),
    });
    const response = JSON.parse(await get(url, { method: "GET", headers: { Authorization: "Bearer " + token } }));
    if (response.error || !Array.isArray(response.data)) throw new SourceInputError();
    // Não seguir paginação/snapshots nem persistir URLs que possam conter o token.
    const registros = response.data.slice(0, limit).map(ad => toRecord(ad, market, today)).filter(Boolean);
    diagnostics?.push({ term: tema, received: response.data.length, retained: registros.length });
    lotes.push({ fonte: "meta", tema, registros });
  }
  return { pais: market, idioma: language, lotes };
}

module.exports = { metaLibrary };
