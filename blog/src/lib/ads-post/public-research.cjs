const { decode } = require("he");
const sanitize = require("sanitize-html");
const { check } = require("./settings.cjs");
const { clean } = require("./source-records.cjs");
const { key, words } = require("./selection.cjs");

const { press } = require("./profile.cjs");
const perPortal = 20;
const displayLimit = 10;

function plain(html, limit) {
  if (typeof html !== "string" || html.length > 12000) return "";
  const text = decode(sanitize(html, { allowedTags: [], allowedAttributes: {} }));
  return clean(text, limit);
}

function reference(row, host, publisher, tokens) {
  if (typeof row?.link !== "string" || row.link.length > 750 || !URL.canParse(row.link)) return;
  const url = new URL(row.link);
  if (url.protocol !== "https:" || url.port || url.username || url.password ||
    url.hostname.replace(/^www\./, "") !== host.replace(/^www\./, "")) return;
  const title = plain(row.title?.rendered, 240);
  if (!title) return;
  const excerpt = plain(row.excerpt?.rendered, 500);
  const headline = words(title);
  const content = words(title + " " + excerpt);
  const inTitle = tokens.every(word => headline.has(word));
  const hits = tokens.filter(word => content.has(word));
  const match = inTitle ? "titulo" : hits.length === tokens.length ? "resumo" : hits.length ? "parcial" : "portal";
  const date = typeof row.date_gmt === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(row.date_gmt)
    ? row.date_gmt.slice(0, 10) : "";
  return { publisher, title, date, url: url.origin + url.pathname, excerpt, match, hits };
}

async function searchPortal({ publisher, endpoint, method }, term, tokens, get) {
  const url = new URL(endpoint);
  url.search = new URLSearchParams({
    search: term, per_page: String(perPortal), _fields: "title,link,date_gmt,excerpt",
  });
  const rows = JSON.parse(await get(url, { method, headers: { Accept: "application/json" } }));
  if (!Array.isArray(rows)) throw new Error("Resposta inválida do portal.");
  const items = [];
  for (const row of rows.slice(0, perPortal)) {
    try {
      const item = reference(row, url.hostname, publisher, tokens);
      if (item) items.push(item);
    } catch (error) {
      if (error.code !== "ADS_INPUT_INVALID") throw error;
    }
  }
  return { received: rows.length, examined: Math.min(rows.length, perPortal), items };
}

async function publicResearch(theme, get) {
  const portals = press?.portals;
  check(portals?.length, "Configure os portais de notícias no perfil do projeto.");
  // Os nomes de clubes na imprensa brasileira costumam omitir a sigla final.
  const text = clean(theme, 100);
  const shortened = text.replace(/\s+(?:f\.?\s*c\.?|futebol clube)$/i, "").trim();
  const term = shortened.length >= 3 ? shortened : text;
  const tokens = [...words(term)];
  check(term.length >= 3 && tokens.length, "Informe um termo público de pesquisa com pelo menos três caracteres.");
  const requests = portals.map(([publisher, host, collection = "posts"]) => ({
    publisher, method: "GET", endpoint: "https://" + host + "/wp-json/wp/v2/" + collection,
  }));
  const results = await Promise.allSettled(requests.map(request => searchPortal(request, term, tokens, get)));
  const candidates = [];
  const diagnostics = results.map((result, index) => {
    const request = requests[index];
    if (result.status === "rejected") return { ...request, status: "indisponivel" };
    const { received, examined, items } = result.value;
    candidates.push(...items);
    const matched = items.filter(item => item.hits.length === tokens.length).length;
    return { ...request, status: "ok", received, examined, matched, unconfirmed: items.length - matched,
      invalid: examined - items.length };
  });
  const unavailable = diagnostics.filter(row => row.status !== "ok").map(row => row.publisher);
  candidates.sort((a, b) => b.hits.length - a.hits.length ||
    Number(b.match === "titulo") - Number(a.match === "titulo") || b.date.localeCompare(a.date));
  const titles = new Set(), urls = new Set(), items = [];
  for (const item of candidates) {
    const signature = key(item.title);
    if (!signature || titles.has(signature) || urls.has(item.url)) continue;
    titles.add(signature);
    urls.add(item.url);
    items.push(item);
  }
  const matched = items.filter(item => item.hits.length === tokens.length);
  const unconfirmed = items.slice(matched.length);
  return { term, items: matched, unconfirmed, unavailable, consulted: portals.length,
    diagnostics, unique: items.length, duplicates: candidates.length - items.length, displayLimit };
}

module.exports = { publicResearch };
