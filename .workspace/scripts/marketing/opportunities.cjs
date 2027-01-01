const { createHash } = require("node:crypto");
const { publicPath, queryText, site } = require("./common.cjs");
const { key, words, duplicate } = require("../../../blog/src/lib/ads-post/selection.cjs");
const { blogPath, filters } = require("../../../blog/src/lib/ads-post/profile.cjs");

function grade(page, before, baseline, partial) {
  const { clicks, impressions, position } = page;
  const ctr = impressions ? clicks / impressions : 0;
  const delta = before ? clicks - before.clicks : null;
  const reasons = [];
  let score = 0;
  if (impressions >= 100 && (ctr < baseline || clicks === 0)) {
    reasons.push("Revisar título e descrição");
    score += 4;
  }
  if (position >= 4 && position <= 15 && impressions >= 30) {
    reasons.push("Melhorar resposta e links internos");
    score += 2;
  }
  if (delta < 0 && before.clicks >= 5 && clicks < before.clicks * 0.8) {
    reasons.push("Investigar perda de cliques");
    score += 3;
  }
  if (partial && !impressions) reasons.push("Conferir amostragem");
  return { ...page, ctr, delta, score, reasons };
}

function matches(tokens, other) {
  const common = [...tokens].filter(word => other.has(word)).length;
  return common >= 2 && common / tokens.size >= 0.7;
}

function proposal(query) {
  const start = query[0].toLocaleUpperCase("pt-BR") + query.slice(1).replace(/\?+$/, "");
  if (/^como\b/i.test(query)) return { title: start + "?", format: "tutorial" };
  if (/^(o que|por que|quando|qual|quais|quanto)\b/i.test(query)) return { title: start + "?", format: "guia" };
  return { title: start + " na prática da produção gráfica", format: "guia" };
}

// Os termos são uma amostra. Nunca reconstituir os totais de uma página a partir deles.
function ideas(rows, inventory, ads) {
  const existing = inventory.map(item => ({ item, terms: words(item.title) }));
  const adsTerms = ads.map(ad => words(String(ad.title || "")));
  const queries = new Map();
  for (const row of rows) {
    const query = queryText(row.query);
    const page = publicPath(row.page);
    const normalized = key(query);
    if (!page || !query || !normalized) continue;
    const group = queries.get(normalized) || { query, pages: [], impressions: 0, clicks: 0 };
    group.pages.push({ page, impressions: row.impressions });
    group.impressions += row.impressions;
    group.clicks += row.clicks;
    queries.set(normalized, group);
  }
  const considered = [...queries.values()].sort((a, b) => b.impressions - a.impressions).slice(0, 300);
  return considered.map(entry => {
    const { query } = entry;
    const tokens = words(query);
    const normalized = key(query);
    const { title, format } = proposal(query);
    const pages = [...new Set(entry.pages.sort((a, b) => b.impressions - a.impressions).map(item => item.page))];
    const article = existing.find(({ item }) => item.available && pages.includes(blogPath + item.slug + "/"));
    const prior = article?.item || existing.find(({ terms }) => matches(tokens, terms))?.item || duplicate(title, inventory);
    const inScope = filters.inScope(normalized) && !filters.unwanted.test(normalized);
    const corroborating = adsTerms.filter(other => matches(tokens, other)).length;
    const id = createHash("sha256").update(site + "/" + normalized).digest("hex").slice(0, 12);
    let action = "revisar";
    if (!inScope) action = "avaliar relevância";
    else if (prior) action = prior.available ? "atualizar artigo" : "revisar conteúdo reservado";
    else if (pages.length > 1) action = "comparar páginas";
    else if (entry.impressions >= 10 && tokens.size >= 2) action = "criar";
    return { ...entry, id, pages, action, format, title, matches: corroborating,
      target: prior?.available ? blogPath + prior.slug + "/" : pages[0] };
  });
}

function opportunities(data, inventory, ads = []) {
  const { current, prior, terms } = data;
  const previous = new Map(prior.rows.map(row => [row.page, row]));
  const pages = new Map(current.rows.map(row => [row.page, row]));
  const totals = { clicks: 0, impressions: 0 };
  for (const row of pages.values()) {
    totals.clicks += row.clicks;
    totals.impressions += row.impressions;
  }
  totals.ctr = totals.impressions ? totals.clicks / totals.impressions : 0;
  const incomplete = current.partial || current.discarded > 0;
  for (const page of previous.keys()) {
    if (!pages.has(page) && !incomplete) pages.set(page, { page, clicks: 0, impressions: 0, position: null });
  }
  const selected = ideas(terms.rows, inventory, ads);
  const bestQuery = new Map();
  for (const term of selected) {
    for (const url of term.pages) if (!bestQuery.has(url)) bestQuery.set(url, term.query);
  }
  const ranked = [...pages.values()].map(row => ({
    ...grade(row, previous.get(row.page), totals.ctr, incomplete), query: bestQuery.get(row.page) || null,
  })).sort((a, b) => b.score - a.score || b.impressions - a.impressions);
  return { totals, pages: ranked, ideas: selected, incomplete: [current, prior, terms].some(row => row.partial || row.discarded) };
}

const percent = ratio => (100 * ratio).toFixed(2).replace(".", ",") + "%";
function markdown(report) {
  const { totals, pages, ideas, incomplete } = report;
  return [
    "## Busca orgânica", "",
    totals.impressions + " impressões · " + totals.clicks + " cliques · CTR ponderada " + percent(totals.ctr) + ".",
    "Totais por URL. As consultas disponíveis são parciais. Δ compara cliques com o período anterior.",
    incomplete ? "Coleta parcial ou com linhas descartadas. Confira a propriedade antes de decidir." : "",
    "", "| Página | Impressões | Cliques | CTR | Posição | Δ | Busca principal na amostra | Próxima ação |",
    "|---|---:|---:|---:|---:|---:|---|---|",
    ...pages.map(p => "| " + [p.page, p.impressions, p.clicks, p.impressions ? percent(p.ctr) : "—",
      p.position?.toFixed(1) ?? "—", p.delta ?? "—", p.query || "—", p.reasons.join(" · ") || "Acompanhar"].join(" | ") + " |"),
    "", "## Pautas e revisões", "",
    "Uma consulta em mais de uma página pede revisão de intenção. Correspondências com o radar indicam vocabulário em comum.",
    "", "| Consulta | Impressões por URL somadas | Cliques | URLs | Anúncios afins | Ação | Destino ou título | ID para gerar |",
    "|---|---:|---:|---:|---:|---|---|---|",
    ...ideas.map(q => "| " + [q.query, q.impressions, q.clicks, q.pages.length, q.matches, q.action,
      q.action === "criar" ? q.title : q.target, q.action === "criar" ? q.id : "—"].join(" | ") + " |"),
  ].join("\n");
}

module.exports = { opportunities, markdown, proposal };
