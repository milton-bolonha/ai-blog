const fs = require("node:fs");
const path = require("node:path");
const { parse } = require("node-html-parser");
const { publicArticles } = require("../multicanal.cjs");
const { read, site, queryText } = require("./common.cjs");
const { readMDFiles } = require("../../../blog/src/lib/read-editorial-files.mjs");
const { renderEditorialHtml } = require("../../../blog/src/lib/markdownToHtml.mjs");
const { buildReadingTrail } = require("../../../blog/src/lib/reading-trail.cjs");
const { key, words } = require("../../../blog/src/lib/ads-post/selection.cjs");
const { blogPath, filters } = require("../../../blog/src/lib/ads-post/profile.cjs");
const { indexableCityIds } = require("../../../landing-page/src/lib/city-directory.cjs");

function json(base, file) {
  const value = read(base, file);
  return value && JSON.parse(value);
}

const route = slug => blogPath + encodeURIComponent(slug) + "/";
const text = value => typeof value === "string" ? value.trim() : "";
const contains = (terms, tokens) => terms.length && terms.every(term => tokens.has(term));

// O HTML vem do mesmo conversor do blog. Um link em exemplo de código não conta.
function inspect(post, origin, trail) {
  const meta = post.frontmatter;
  const url = route(post.slug);
  const doc = parse(renderEditorialHtml(post.content));
  const links = new Set();
  for (const anchor of doc.querySelectorAll("a[href]")) {
    const target = URL.parse(anchor.getAttribute("href"), origin + url);
    if (!target || target.origin !== origin) continue;
    links.add(target.pathname.replace(/\/?$/, "/"));
  }
  const title = text(meta.title), description = text(meta.description);
  const headings = doc.querySelectorAll("h2").map(node => node.text);
  const tags = Array.isArray(meta.tags) ? meta.tags : [];
  const issues = [];
  if (!title) issues.push("Rever título ausente");
  if (!description) issues.push("Preencher descrição");
  if (!headings.length) issues.push("Organizar a leitura com subtítulos");
  if (!Array.isArray(meta.faq) || !meta.faq.some(pair => text(pair?.question) && text(pair?.answer))) {
    issues.push("Revisar perguntas e respostas");
  }
  return { url, title, description, issues, links, trail, incoming: [], outgoing: [],
    topics: [title, ...tags, ...headings].map(line => words(text(line))),
    body: words([title, ...tags, description, doc.structuredText].join(" ")) };
}

function markDuplicates(articles, property, label) {
  const groups = new Map();
  for (const article of articles) {
    const value = key(article[property]);
    if (!value) continue;
    if (!groups.has(value)) groups.set(value, []);
    groups.get(value).push(article);
  }
  for (const group of groups.values()) {
    if (group.length > 1) for (const article of group) article.issues.push(label);
  }
}

function connect(articles) {
  const byUrl = new Map(articles.map(article => [article.url, article]));
  for (const article of articles) {
    for (const url of article.links) {
      const target = byUrl.get(url);
      if (!target || target === article) continue;
      article.outgoing.push(url);
      target.incoming.push(article.url);
    }
  }
  markDuplicates(articles, "title", "Distinguir título repetido");
  markDuplicates(articles, "description", "Personalizar descrição repetida");
  return articles.map(({ url, issues, incoming, outgoing, trail, links }) => {
    const related = trail?.relatedSlugs.map(route).filter(item => item !== url) || [];
    const suggestedLink = !outgoing.length && related.find(item => !links.has(item));
    const suggestedSource = !incoming.length && related.find(item => item !== suggestedLink);
    const app = trail?.resources.find(item => item?.href?.startsWith("/apps/") && !links.has(item.href));
    return { page: url, issues, trail: Boolean(trail), tutorial: Boolean(trail?.tutorial),
      incoming: incoming.length, outgoing: outgoing.length,
      suggestedSource: suggestedSource || null, suggestedLink: suggestedLink || null, suggestedApp: app?.href || null };
  });
}

function topicAction(direct, scattered, intent) {
  if (direct.length > 1) return "Diferenciar intenções entre páginas";
  if (direct.length) return "Aprimorar resposta na página";
  if (scattered.length) return "Incluir uma seção se a intenção coincidir";
  if (intent.has("Cadastro")) return "Conferir intenção na landing e no catálogo antes de criar";
  return "Investigar nova pauta e sinônimos";
}

// Compare o termo da pesquisa com os títulos editoriais. Nunca publique texto bruto do anunciante.
function coverage(articles, themes, radar, keywords) {
  const pool = new Map();
  function record(value) {
    const term = queryText(value), normalized = key(term);
    if (!normalized || filters.unwanted.test(normalized)) return null;
    if (!pool.has(normalized)) pool.set(normalized, { term, selected: false, searches: 0, ads: new Set(), intent: new Set() });
    return pool.get(normalized);
  }
  for (const theme of themes) {
    const topic = record(theme);
    if (topic) topic.selected = true;
  }
  for (const term of keywords) record(term)?.intent.add("Cadastro");
  for (const { keyword, name } of radar.research?.segments ?? []) {
    record(keyword)?.intent.add("Segmento · " + name);
  }
  for (const { keyword, company } of radar.research?.profiles ?? []) {
    if (keyword) record(keyword)?.intent.add("Oferta · " + company);
  }
  for (const search of radar.searches) {
    const topic = record(search.term);
    if (topic) topic.searches++;
  }
  for (const ad of radar.ads) {
    for (const term of ad.queries) record(term)?.ads.add(ad);
  }
  const result = [];
  for (const [normalized, { term, selected, searches, ads, intent }] of pool) {
    const terms = [...words(term)];
    if (!terms.length || (!selected && !intent.size && !filters.inScope(normalized))) continue;
    const direct = [], scattered = [];
    for (const { url, topics, body } of articles) {
      if (topics.some(line => contains(terms, line))) direct.push(url);
      else if (contains(terms, body)) scattered.push(url);
    }
    result.push({ term, selected, searches, ads: searches ? ads.size : null, direct, scattered,
      intent: [...intent], action: topicAction(direct, scattered, intent) });
  }
  return result.sort((a, b) => b.ads - a.ads || a.direct.length - b.direct.length);
}

function storefront(base, radar) {
  const source = file => json(base, "landing-page/content/" + file + ".json");
  const hero = source("home/hero")?.hero;
  const faq = source("home/faq");
  const plans = source("home/pricing")?.pricingSection?.plans;
  const directory = source("cities");
  if (!hero || !faq || !plans || !directory) return null;
  const { services, cities } = directory;
  const shipping = radar.ads.filter(ad => ad.offers.includes("frete grátis") &&
    ad.queries.some(query => filters.inScope(key(query)) && !filters.unwanted.test(key(query))));
  const deliveryTerms = key(faq.map(item => item.question + " " + item.answer).join(" "));
  const actions = [];
  if (shipping.length && !/(\bfrete\b|\bprazos?\b)/.test(deliveryTerms)) {
    actions.push("O FAQ da landing não cita frete ou prazo. Explique como consultar ambos antes do pedido, sem prometer frete grátis.");
  }
  if (!text(hero.cta?.primary)) actions.push("Conferir a ação principal da abertura da landing.");
  return { faq: faq.length, plans: plans.length, cities: cities.length, services: services.length,
    indexedCandidates: indexableCityIds(cities).size, adsMentioningFreeShipping: shipping.length, actions };
}

function analyze(base, now, radar) {
  const location = path.join(base, "content/posts");
  if (!fs.lstatSync(location, { throwIfNoEntry: false })?.isDirectory()) return null;
  const published = publicArticles(readMDFiles(location, "post"), undefined, now.getTime());
  const trail = new Map(buildReadingTrail(published).map(entry => [entry.slug, entry]));
  const business = json(base, "content/settings/business.json");
  const origin = business?.siteUrl || site;
  const articles = published.map(post => inspect(post, origin, trail.get(post.slug)));
  const pages = connect(articles);
  const themes = json(base, "content/settings/adsPost.json")?.themes || [];
  return {
    articles: pages.length, tutorials: pages.filter(p => p.tutorial).length, outsideTrail: pages.filter(p => !p.trail).length,
    missingIncoming: pages.filter(p => !p.incoming).length, missingOutgoing: pages.filter(p => !p.outgoing).length,
    metadata: pages.filter(p => p.issues.length).length, pages,
    topics: coverage(articles, themes, radar, business?.brandKeywords || []), landing: storefront(base, radar),
  };
}

function highlights(report) {
  const featured = report.topics.find(topic => topic.ads);
  const priorities = report.topics.filter(topic => topic.intent.length);
  return [
    "Acervo atual · " + report.articles + " artigos públicos · " + report.tutorials + " tutoriais · " +
      report.metadata + " com alertas de título, descrição, H2 ou FAQ.",
    "Links no corpo dos artigos · " + report.missingIncoming + " sem entrada · " +
      report.missingOutgoing + " sem saída para outro artigo.",
    featured && "Radar · “" + featured.term + "” · " + featured.ads + " peças distintas · " +
      featured.direct.length + (featured.direct.length === 1 ? " artigo" : " artigos") + " com os termos em título, tag ou subtítulo.",
    priorities.length && "Palavras-chave · " + priorities.length + " do cadastro e do mercado · " +
      priorities.filter(t => !t.direct.length && !t.scattered.length).length + " sem correspondência no acervo.",
    ...(report.landing?.actions || []),
  ].filter(Boolean);
}

function markdown(report) {
  const { pages, topics, landing } = report;
  const lines = ["## Diagnóstico local do conteúdo atual", "",
    "A análise lê as fontes públicas locais na execução, mesmo em relatórios de meses anteriores. A publicação externa não foi verificada.",
    "", ...highlights(report).map(line => "- " + line)];
  if (landing) lines.push("- Landing · " + landing.faq + " perguntas e " + landing.plans + " planos.",
    "- Cidades · " + landing.services + " serviços cadastrados e " + landing.cities + " destinos, dos quais " +
      landing.indexedCandidates + " elegíveis para o sitemap. Acrescente informações locais somente quando confirmadas.");
  if (topics.length) lines.push("", "### Temas configurados e pesquisas do setor", "",
    "Peças são anúncios distintos encontrados com todos os termos no radar local. Traço indica ausência de pesquisa. " +
    "Zero indica que houve busca e nenhuma peça completa foi encontrada. Esses totais não medem procura nem desempenho.",
    "Correspondência direta exige todos os termos úteis em um único título, tag ou H2. A outra coluna inclui palavras dispersas no texto ou na descrição. " +
    "Confira sinônimos e intenção antes de preparar um novo artigo.", "",
    "| Tema | Buscas locais | Peças | Correspondência direta | Outros artigos a revisar | Origem | Próximo passo |",
    "|---|---:|---:|---|---|---|---|",
    ...topics.map(item => "| " + [item.term, item.searches, item.ads ?? "—", item.direct.slice(0, 3).join(", ") || "—",
      item.scattered.slice(0, 3).join(", ") || "—",
      item.intent.join(", ").replaceAll("|", "&#124;") || (item.selected ? "Tema" : "Radar"), item.action].join(" | ") + " |"),
    "", "Até três destinos por coluna. O JSON conserva a lista completa.");
  const checks = pages.filter(p => p.issues.length || !p.trail || !p.incoming || !p.outgoing || p.suggestedApp)
    .sort((a, b) => b.issues.length - a.issues.length || a.incoming + a.outgoing - b.incoming - b.outgoing);
  if (checks.length) lines.push("", "### Onde revisar a leitura", "",
    "Entradas e saídas contam outros artigos distintos ligados no corpo. Menus, trilha e sugestões automáticas ficam fora dessa contagem. " +
    "Considere inserir o link na etapa em que o leitor pode praticar, se fizer sentido.", "",
    "| Página | Entradas | Saídas | Conferir | Origem sugerida | Destino sugerido |", "|---|---:|---:|---|---|---|",
    ...checks.map(p => "| " + [p.page, p.incoming, p.outgoing, [...p.issues, !p.trail && "Fora da trilha"].filter(Boolean).join(" · ") || "—",
      p.suggestedSource || "—", [p.suggestedLink, p.suggestedApp].filter(Boolean).join(" · ") || "—"].join(" | ") + " |"));
  return lines.join("\n");
}

module.exports = { analyze, highlights, markdown };
