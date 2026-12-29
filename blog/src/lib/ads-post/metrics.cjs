const { DateTime } = require("luxon");

// Contagens reportadas pelo fornecedor, com período e mercado explícitos.
// Não interpretar percentis, taxas, alcance ou impressões como cliques.
const indicators = {
  visitas: { weight: 4, label: "Visitas" },
  cliques: { weight: 3, label: "Cliques" },
  curtidas: { weight: 2, label: "Curtidas" },
  visualizacoes: { weight: 1, label: "Visualizações" },
  alcanceEstimado: { weight: 1, label: "Alcance estimado" },
};
const fields = Object.keys(indicators);

function adMetrics(input, market = "BR") {
  if (input?.pais !== market) return;
  const { inicio, fim } = input;
  const date = value => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    DateTime.fromISO(value, { zone: "utc" }).isValid;
  if (!date(inicio) || !date(fim) || inicio > fim) return;
  const counts = {};
  for (const field of fields) {
    const value = input[field];
    if (Number.isSafeInteger(value) && value >= 0) counts[field] = value;
  }
  if (Object.keys(counts).length) return { pais: market, inicio, fim, ...counts };
}

// Os índices apontam para references. Só comparar anúncios elegíveis da
// mesma fonte, no mesmo período e com a mesma contagem disponível.
function topAds(ads) {
  const groups = new Map();
  ads.forEach(({ fonte, metricas, origem }, index) => {
    if (!metricas || origem === "amostra") return;
    const { pais, inicio, fim } = metricas;
    for (const field of fields) {
      const count = metricas[field];
      if (count === undefined) continue;
      const id = [fonte, pais, inicio, fim, field].join("/");
      if (!groups.has(id)) groups.set(id, { fonte, pais, inicio, fim, metrica: field, anuncios: [] });
      groups.get(id).anuncios.push({ index, valor: count });
    }
  });
  return [...groups.values()].filter(group => group.anuncios.length > 1).map(group => ({
    ...group, anuncios: group.anuncios.sort((a, b) => b.valor - a.valor),
  }));
}

function withImpact(ads) {
  const sums = ads.map(() => ({ points: 0, weight: 0 }));
  for (const group of topAds(ads)) {
    const max = group.anuncios[0].valor;
    if (!max || max === group.anuncios.at(-1).valor) continue;
    const { weight } = indicators[group.metrica];
    for (const { index, valor } of group.anuncios) {
      sums[index].points += weight * valor / max;
      sums[index].weight += weight;
    }
  }
  return ads.map((ad, index) => {
    const { points, weight } = sums[index];
    return weight ? { ...ad, impact: Math.round(100 * points / weight) } : ad;
  });
}

// A comparação que libera publicação precisa existir no próprio conjunto citado.
// Dois anúncios em mercados, fontes ou períodos distintos não bastam.
function comparable(ads) {
  return topAds(ads).filter(group => group.anuncios[0].valor > group.anuncios.at(-1).valor)
    .map(group => group.anuncios.map(({ index }) => ads[index]));
}

module.exports = { adMetrics, topAds, withImpact, comparable, indicators };
