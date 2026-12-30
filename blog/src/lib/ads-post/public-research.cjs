const { decode } = require("he");
const sanitize = require("sanitize-html");
const { check } = require("./settings.cjs");
const { clean } = require("./source-records.cjs");
const { key, related } = require("./selection.cjs");

// Só metadados públicos. Matérias não são peças de biblioteca nem entram no gerador.
const portals = [
  ["Grandes Nomes da Propaganda", "grandesnomesdapropaganda.com.br"],
  ["Promoview", "www.promoview.com.br"],
  ["Clube de Criação", "clubedecriacao.com.br", "ultima"],
  ["Abigraf", "www.abigraf.org.br"],
  ["EmbalagemMarca", "embalagemmarca.com.br"],
];

function plain(html, limit) {
  if (typeof html !== "string" || html.length > 12000) return "";
  const text = decode(sanitize(html, { allowedTags: [], allowedAttributes: {} }));
  return clean(text.replace(/\p{Cc}/gu, " "), limit);
}

function reference(row, host, publisher, term) {
  if (typeof row?.link !== "string" || row.link.length > 750 || !URL.canParse(row.link)) return;
  const url = new URL(row.link);
  if (url.protocol !== "https:" || url.port || url.username || url.password ||
    url.hostname.replace(/^www\./, "") !== host.replace(/^www\./, "")) return;
  const title = plain(row.title?.rendered, 240);
  if (!title) return;
  const inTitle = related(term, title);
  if (!inTitle && !related(term, title + " " + plain(row.excerpt?.rendered, 500))) return;
  const date = typeof row.date_gmt === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(row.date_gmt)
    ? row.date_gmt.slice(0, 10) : "";
  return { publisher, title, date, url: url.origin + url.pathname, inTitle };
}

async function searchPortal([publisher, host, collection = "posts"], term, get) {
  const url = new URL("https://" + host + "/wp-json/wp/v2/" + collection);
  url.search = new URLSearchParams({
    search: term, per_page: "20", _fields: "title,link,date_gmt,excerpt",
  });
  const rows = JSON.parse(await get(url, { headers: { Accept: "application/json" } }));
  if (!Array.isArray(rows)) throw new Error("Resposta inválida do portal.");
  const items = [];
  for (const row of rows.slice(0, 20)) {
    try {
      const item = reference(row, host, publisher, term);
      if (item) items.push(item);
    } catch (error) {
      if (error.code !== "ADS_INPUT_INVALID") throw error;
    }
  }
  return items;
}

async function publicResearch(theme, get) {
  // Os nomes de clubes na imprensa brasileira costumam omitir a sigla final.
  const text = clean(theme, 100);
  const shortened = text.replace(/\s+(?:f\.?\s*c\.?|futebol clube)$/i, "").trim();
  const term = shortened.length >= 3 ? shortened : text;
  check(term.length >= 3 && key(term), "Informe um termo público de pesquisa com pelo menos três caracteres.");
  const results = await Promise.allSettled(portals.map(portal => searchPortal(portal, term, get)));
  const unavailable = [];
  const candidates = [];
  for (const [index, result] of results.entries()) {
    if (result.status === "fulfilled") candidates.push(...result.value);
    else unavailable.push(portals[index][0]);
  }
  candidates.sort((a, b) => b.inTitle - a.inTitle || b.date.localeCompare(a.date));
  const titles = new Set(), urls = new Set(), items = [];
  for (const { title, url, date, publisher } of candidates) {
    const signature = key(title);
    if (!signature || titles.has(signature) || urls.has(url)) continue;
    titles.add(signature);
    urls.add(url);
    items.push({ title, url, date, publisher });
    if (items.length === 10) break;
  }
  return { term, items, unavailable, consulted: portals.length };
}

module.exports = { publicResearch };
