const { createHash } = require("node:crypto");
const { clean, reference } = require("../../blog/src/lib/ads-post/source-records.cjs");
const { isAdSource, sourceLabels } = require("../../blog/src/lib/ads-post/source-catalog.cjs");
const { normalize, isSample } = require("../../blog/src/lib/ads-post/sources-import.cjs");
const { words } = require("../../blog/src/lib/ads-post/selection.cjs");
const { check } = require("../../blog/src/lib/ads-post/settings.cjs");

const normalized = value => normalize(value).replace(/[^\p{L}\p{N}]+/gu, " ").trim();

// O vínculo é editorial. Uma menção no corpo do anúncio não comprova autoria.
function directoryOf(competitors) {
  check(Array.isArray(competitors), "Revise a lista em competitors.json.");
  const names = new Map(), entries = [];
  for (const item of competitors) {
    const name = clean(item?.name, 120);
    check(name && typeof item.enabled === "boolean" && Array.isArray(item.aliases ?? []) &&
      ["direto", "alternativa", "verificar"].includes(item.relationship), "Revise o cadastro de concorrentes.");
    const entry = { name, relationship: item.relationship, enabled: item.enabled, website: item.website };
    for (const alias of [name, ...(item.aliases || [])]) {
      const key = normalized(clean(alias, 120));
      check(key && (!names.has(key) || names.get(key) === entry), "Nomes e apelidos precisam identificar um único anunciante.");
      names.set(key, entry);
    }
    if (entry.enabled) entries.push(entry);
  }
  return { entries, names };
}

// A classificação indica palavras encontradas, sem validar as promessas da peça.
const offers = {
  desconto: /\b(?:desconto|off|oferta|promocao|coupon|cupom|descuento|discount)\b|\d+\s*%/,
  parcelamento: /\b(?:parcela\w*|vezes|cuotas|\d{1,2}x|sem juros)\b/,
  "frete grátis": /\b(?:frete gratis|envio gratis|free shipping)\b/,
  "amostra ou teste": /\b(?:amostra|teste gratis|free trial|muestra)\b/,
  orçamento: /\b(?:orcamento|cotacao|presupuesto|quote)\b/,
};
const claims = {
  rapidez: /\b(?:rapid\w*|em \d+ (?:dias?|horas?)|no mesmo dia|express\w*|fast)\b/,
  garantia: /\b(?:garantia|garantido|warranty|guarantee)\b/,
  personalização: /\b(?:personaliz\w*|sob medida|custom\w*)\b/,
  qualidade: /\b(?:qualidade|premium|calidad|quality)\b/,
  experiência: /\b(?:experiencia|especialistas?|anos de mercado|experience)\b/,
  suporte: /\b(?:suporte|atendimento|consultoria|support|soporte)\b/,
};
const labels = (filters, text) => Object.keys(filters).filter(key => filters[key].test(text));
const price = /(?:R\$|US\$|BRL|USD|EUR|€|\$)\s*\d{1,8}(?:[.,]\d{3})*(?:[.,]\d{2})?(?!\d)/giu;

function signals(text) {
  const base = normalize(text);
  return {
    prices: [...new Set(text.match(price) || [])],
    offers: labels(offers, base),
    arguments: labels(claims, base),
    terms: [...words(text)].filter(term => term.length > 2 && /[a-z]/.test(term)),
  };
}

function observation(row, market, names) {
  if (!isAdSource(row?.fonte) || isSample(row)) return;
  const title = clean(row.title, 900), text = clean(row.text);
  if (!title) return;
  const advertiser = clean(row.advertiser, 120);
  const match = names.get(normalized(advertiser));
  if (match?.enabled === false) return;
  const archive = /^https:\/\/www\.adsrepository\.com\/ads\/([a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12})$/i.exec(row.url);
  const id = typeof row.id === "string" && /^[\w.:-]{1,128}$/.test(row.id) ? row.id : archive?.[1];
  const url = archive && archive[1] === id ? archive[0] : id && reference(row.fonte, id, row.url, market);
  const key = id || createHash("sha256").update(normalize([advertiser, title, text].join("|"))).digest("hex");
  const date = typeof row.date === "string" && /^\d{4}-\d\d-\d\d(T[\d:.+Z-]+)?$/.test(row.date) &&
    Number.isFinite(Date.parse(row.date)) ? row.date : null;
  return {
    key: row.fonte + "/" + key, title, text, date, url: url || null,
    network: clean(row.network, 50) || sourceLabels[row.fonte],
    advertiser: advertiser || null, competitor: match?.name || null,
    relationship: match?.relationship || "verificar", ...signals([title, text].join(" ")),
  };
}

function groupRows(rounds, market, directory, diagnostics) {
  const complete = new Map(), partial = new Map();
  for (const { started, term, matches, other } of rounds) {
    for (const [target, rows] of [[complete, matches], [partial, other]]) {
      for (const row of rows) {
        let item;
        try { item = observation(row, market, directory.names); }
        catch (error) {
          if (error.code !== "ADS_INPUT_INVALID") throw error;
        }
        if (!item) { diagnostics.excludedRows++; continue; }
        const prev = target.get(item.key);
        const dates = prev?.observations || [];
        if (dates.at(-1) !== started) dates.push(started);
        const queries = prev?.queries || [];
        if (!queries.includes(term)) queries.push(term);
        target.set(item.key, { ...item, queries, observations: dates, firstSeen: dates[0], lastSeen: started });
      }
    }
  }
  for (const ad of complete.values()) {
    if (!partial.has(ad.key)) continue;
    ad.partialQueries = partial.get(ad.key).queries;
    partial.delete(ad.key);
  }
  const sorted = map => [...map.values()].sort((a, b) => b.lastSeen.localeCompare(a.lastSeen) || a.key.localeCompare(b.key));
  return { ads: sorted(complete), partial: sorted(partial) };
}

function count(items) {
  const counts = new Map();
  for (const value of items) counts.set(value, (counts.get(value) || 0) + 1);
  return [...counts].map(([value, total]) => ({ value, total }))
    .sort((a, b) => b.total - a.total || a.value.localeCompare(b.value, "pt-BR"));
}

function history(rounds, ads, timezone) {
  const format = new Intl.DateTimeFormat("sv-SE", { timeZone: timezone, month: "2-digit", year: "numeric" });
  const month = timestamp => format.format(new Date(timestamp));
  const periods = new Map();
  for (const { started } of rounds) {
    const key = month(started);
    const period = periods.get(key) ?? { month: key, searches: 0, uniqueAds: 0, newAds: 0 };
    period.searches++;
    periods.set(key, period);
  }
  for (const ad of ads) {
    periods.get(month(ad.firstSeen)).newAds++;
    for (const key of new Set(ad.observations.map(month))) periods.get(key).uniqueAds++;
  }
  return [...periods.values()].reverse();
}

function analyze({ rounds, market, timezone, directory, diagnostics, now }) {
  rounds.sort((a, b) => a.started.localeCompare(b.started));
  const { ads, partial } = groupRows(rounds, market, directory, diagnostics);
  const latest = rounds.at(-1)?.started ?? null;
  const matched = Map.groupBy(ads, ad => ad.competitor);
  const competitors = directory.entries.map(({ name, relationship }) => ({
    name, relationship, total: matched.get(name)?.length || 0, lastSeen: matched.get(name)?.[0].lastSeen ?? null,
  }));
  const searches = rounds.map(({ matches, other, ...round }) => ({ ...round, matches: matches.length, partial: other.length }));
  return {
    market, generatedAt: now.toISOString(), timezone, latest, diagnostics, searches, competitors,
    ads, partial, newest: ads.filter(ad => ad.firstSeen === latest).map(ad => ad.key),
    months: history(rounds, ads, timezone),
    terms: count(ads.flatMap(ad => ad.terms)).slice(0, 25),
    offers: count(ads.flatMap(ad => ad.offers)),
    arguments: count(ads.flatMap(ad => ad.arguments)),
  };
}

module.exports = { analyze, directoryOf };
