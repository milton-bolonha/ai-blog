const { parse } = require("node-html-parser");
const { clean, parseRecords } = require("./source-records.cjs");
const { normalize, SourceInputError } = require("./sources-import.cjs");

const origin = "https://www.adsrepository.com";
const providers = new Map([
  ["facebook", ["meta", "Facebook"]], ["instagram", ["meta", "Instagram"]],
  ["google-search", ["google", "Google Search"]],
  ["linkedin", ["linkedin", "LinkedIn"]], ["tiktok", ["tiktok", "TikTok"]],
  ["youtube", ["youtube", "YouTube"]],
]);
const archivePath = /^\/ads\/([0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12})$/i;
const generic = /^(?:resultados (?:da web|de pesquisa)|web results|search results|(?:www\.)?google\.com(?:\.br)?|unknown|sponsored)$/i;

function readCard(card, enabled, ignored) {
  const link = card.querySelector('a[href^="/ads/"]')?.getAttribute("href");
  const id = archivePath.exec(link)?.[1];
  const entity = card.querySelector('a[href^="/advertisers/"]');
  const platform = providers.get(entity?.getAttribute("href").split("/")[2]);
  if (!id || !platform) { ignored.unknown++; return; }
  const [fonte, network] = platform;
  if (!enabled.includes(fonte)) { ignored.disabled++; return; }
  const autor = clean(entity.text, 120);
  // Alguns resultados do arquivo são trechos genéricos do buscador.
  if (!autor || generic.test(autor)) { ignored.generic++; return; }
  const copy = card.querySelectorAll("p")
    .filter(p => !p.querySelector("time"))
    .map(p => clean(p.text))
    .filter(text => text && text !== autor && !/^(sponsored|patrocinado|ad|video)$/i.test(text));
  if (!copy.length) { ignored.noText++; return; }
  const [first, ...rest] = [...new Set(copy)];
  const data = card.querySelector("time")?.getAttribute("datetime");
  const registro = { id, autor, data, titulo: first.slice(0, 250), texto: [first.slice(250), ...rest].join(" ").trim() };
  return { fonte, network, registro };
}

function readPage(html, term, market) {
  const root = parse(html);
  for (const element of root.querySelectorAll("script,style,noscript,template,svg")) element.remove();
  const query = root.querySelector('input[name="q"]')?.getAttribute("value");
  const country = root.querySelector("#country-filter option[selected]")?.getAttribute("value");
  if (!query || normalize(query) !== normalize(term) || country !== market) {
    throw new SourceInputError("O arquivo público não confirmou o país e o termo. Consulta inconclusiva.");
  }
  const cards = root.querySelectorAll("article");
  if (!cards.length && !/no ads (?:found|match)|no results|try a broader search/i.test(root.structuredText)) {
    throw new SourceInputError("O arquivo não devolveu cartões reconhecíveis. Consulta inconclusiva.");
  }
  return cards;
}

// Uma página, sem credenciais, paginação, scripts ou acesso aos destinos das campanhas.
async function publicAds({ get, enabled, term, target, limit, now }) {
  const url = new URL("/ads", origin);
  url.searchParams.set("country", target.market);
  url.searchParams.set("q", term);
  let html;
  try {
    html = await get(url, { method: "GET", headers: { Accept: "text/html" } });
  } catch (error) {
    const status = Number.isInteger(error.status) ? " HTTP " + error.status : "";
    throw new SourceInputError("Falha no GET do Ad Repository." + status + " Consulta inconclusiva. Nenhuma peça validada.");
  }
  const cards = readPage(html, term, target.market);
  const ignored = { disabled: 0, generic: 0, unknown: 0, noText: 0 };
  const networks = new Map(), lotes = [];
  for (const card of cards.slice(0, limit)) {
    try {
      const item = readCard(card, enabled, ignored);
      if (!item) continue;
      const { fonte, network, registro } = item;
      networks.set(registro.id, network);
      lotes.push({ fonte, tema: term, registros: [registro] });
    } catch (error) {
      if (!(error instanceof SourceInputError)) throw error;
      ignored.unknown++;
    }
  }
  if (cards.length && ignored.unknown === Math.min(cards.length, limit)) {
    throw new SourceInputError("Formato dos cartões desconhecido no Ad Repository. Consulta inconclusiva.");
  }
  const allowed = [...new Set([...providers.values()].map(([name]) => name))].filter(name => enabled.includes(name));
  // O país é verificado no formulário. O idioma é o do projeto, não uma detecção da peça.
  const { records, stats } = parseRecords({ pais: target.market, idioma: target.language, lotes }, allowed, "arquivo-publico", target);
  for (const record of records) {
    record.network = networks.get(record.id);
    record.idioma = null;
    record.url = origin + "/ads/" + record.id;
  }
  for (const status of stats.values()) {
    status.consultadoEm = now.toISOString();
    status.estado = status.quantidade ? "arquivo-publico" : "sem_peca_na_pagina";
  }
  return { records, stats, validForPublishing: false, archive: {
    url: url.href, term, received: cards.length, examined: Math.min(cards.length, limit), ignored,
  } };
}

module.exports = { publicAds };
