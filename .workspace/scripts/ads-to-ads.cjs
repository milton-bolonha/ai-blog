const { normalize } = require("../../blog/src/lib/ads-post/sources-import.cjs");

// Somente estes rótulos de radar-analysis.cjs podem sair do relatório bruto.
const allowedAngles = new Set(["rapidez", "garantia", "personalização", "qualidade", "experiência", "suporte"]);
const list = value => Array.isArray(value) ? value : [];

function phrase(value) {
  if (typeof value !== "string") return "";
  const cleaned = normalize(value).replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  return cleaned ? " " + cleaned + " " : "";
}

function segmentRules(segment) {
  const name = segment.name?.trim();
  const terms = [...new Set(list(segment.creative?.terms).map(phrase).filter(Boolean))];
  if (!name || !terms.length || !/^[\p{L}\p{M}\p{N} &(),'’–-]{1,150}$/u.test(name)) return null;
  return { name, terms, seen: new Set(), counts: new Map() };
}

function campaignSignals(report, catalog, config) {
  const { site, market, generatedAt } = report;
  const origin = typeof site === "string" && URL.parse(site);
  if (!origin || origin.protocol !== "https:" || origin.origin !== site || catalog?.site !== site ||
      catalog.market !== market || config.market !== market || catalog.language !== config.language) return null;

  const rules = list(catalog.segments).map(segmentRules).filter(Boolean);
  if (!rules.length) return null;
  // Cada busca é independente. Nunca formar uma expressão juntando buscas distintas ou parciais.
  for (const ad of report.ads) {
    if (!ad.key) continue;
    const fields = [...list(ad.queries), ...list(ad.terms), ad.title, ad.text].map(phrase).filter(Boolean);
    for (const { terms, seen, counts } of rules) {
      if (seen.has(ad.key) || !terms.some(term => fields.some(field => field.includes(term)))) continue;
      seen.add(ad.key);
      for (const angle of new Set(list(ad.arguments))) {
        if (allowedAngles.has(angle)) counts.set(angle, (counts.get(angle) || 0) + 1);
      }
    }
  }

  const segments = rules.map(({ name, seen, counts }) => ({
    name, total: seen.size,
    angles: Array.from(counts, ([value, total]) => ({ value, total }))
      .sort((a, b) => b.total - a.total || a.value.localeCompare(b.value, "pt-BR")),
  }));
  return { site, market, generatedAt, segments };
}

module.exports = { campaignSignals };
