const { createHash } = require("node:crypto");
const { adMetrics } = require("./metrics.cjs");
const { normalize, SourceInputError, isSample, localeOf } = require("./sources-import.cjs");

const { sourceType, isVideoSource } = require("./source-catalog.cjs");

function clean(value, size = 900) {
  if (value == null) return "";
  if (typeof value !== "string" || value.length > 12000) throw new SourceInputError();
  const plain = value.normalize("NFKC").replace(/\p{Cf}/gu, "").replace(/\p{Cc}/gu, " ");
  if (/<\s*\/?\s*[a-z!]/i.test(plain)) {
    throw new SourceInputError("A entrada deve conter texto simples, sem HTML ou campos extensos.");
  }
  return plain
    .replace(/(?:https?:\/\/|www\.|(?:javascript|data|file):)\S+/gi, " ")
    .replace(/\S*@\S+/g, " ")
    .replace(/(?:\+?\d[./()\s-]*){8,}/g, " ")
    .replace(/\s+/g, " ").trim().slice(0, size);
}

// Só devolver links reconstruídos de bibliotecas conhecidas. Nunca visitar links das peças.
function reference(fonte, id, url, market) {
  if (isVideoSource(fonte) && /^[\w-]{11}$/.test(id)) return "https://www.youtube.com/watch?v=" + id;
  if (fonte === "google" && /^CR\d{1,30}$/.test(id) && typeof url === "string") {
    const match = /^https:\/\/adstransparency\.google\.com\/advertiser\/(AR\d{1,30})\/creative\//.exec(url);
    if (match) return "https://adstransparency.google.com/advertiser/" + match[1] + "/creative/" + id + "?region=" + market;
  }
  if (/^\d{1,30}$/.test(id)) {
    if (fonte === "meta") return "https://www.facebook.com/ads/library/?id=" + id;
    if (fonte === "linkedin") return "https://www.linkedin.com/ad-library/detail/" + id;
    if (fonte === "tiktok") return "https://library.tiktok.com/ads/detail/?ad_id=" + id;
  }
  return "";
}

function normalizeRecord(row, lot, origin, market, language) {
  const { fonte } = lot;
  const titulo = clean(row.titulo, 250), texto = clean(row.texto), autor = clean(row.autor, 120);
  const tema = clean(lot.tema || row.tema, 150);
  const campo = titulo ? "titulo" : texto ? "texto" : "metadados";
  const tipo = fonte === "portais" && row.tipo === "patrocinado" ? "patrocinado" : sourceType(fonte);
  const digest = createHash("sha256").update(normalize([fonte, autor, titulo, texto].join("|"))).digest("hex").slice(0, 24);
  if (row.id && (typeof row.id !== "string" || !/^[a-zA-Z0-9_.:-]{1,128}$/.test(row.id))) {
    throw new SourceInputError("Use IDs simples. Escreva IDs numéricos longos como texto.");
  }
  const id = row.id || digest;
  const data = typeof row.data === "string" && /^\d{4}-\d{2}-\d{2}(T[\d:.+Z-]+)?$/.test(row.data)
    && Number.isFinite(Date.parse(row.data)) ? row.data : null;
  return { id, fonte, tema, titulo, texto, autor, tipo, campo, pais: market, idioma: language,
    categoria: clean(row.categoria, 70),
    metricas: tipo === "anuncio" ? adMetrics(row.metricas, market) : undefined,
    data, origem: origin, url: reference(fonte, id, row.url, market) };
}

function lotError(lot) {
  if (!lot.error && !lot.erro) {
    if (!lot.estado || lot.estado === "ok") return;
    if (lot.estado === "vazio" && !lot.registros.length) return;
  }
  return ["sem_chave", "manual", "limite"].includes(lot.estado) ? lot.estado : "erro";
}

function readLot(lot, info, status, records) {
  const error = lotError(lot);
  if (error) {
    status.estado = error;
    return;
  }
  const { target, locale, sample, origin } = info;
  const { market, language } = target;
  const lotLocale = localeOf(lot, target, locale);
  const simulated = sample || isSample(lot);
  for (const row of lot.registros) {
    if (!row || Array.isArray(row) || typeof row !== "object") throw new SourceInputError();
    const region = lotLocale && localeOf(row, target, lotLocale);
    // Dados sem identificação de região vêm do formato brasileiro original.
    if (!region || (region.market ?? "BR") !== market || (region.language ?? "pt-BR") !== language) {
      status.foraDoMercado = (status.foraDoMercado || 0) + 1;
      continue;
    }
    if (simulated || isSample(row)) {
      status.amostrasIgnoradas = (status.amostrasIgnoradas || 0) + 1;
      continue;
    }
    records.push(normalizeRecord(row, lot, origin, market, language));
    status.quantidade++;
  }
}

// A resposta inteira deve ser válida antes de contribuir para a rodada.
function parseRecords(doc, allowed, origin, target) {
  const locale = localeOf(doc, target);
  if (!locale) throw new SourceInputError("O país ou idioma do documento diverge da configuração.");
  const info = { locale, origin, target, sample: isSample(doc) };
  const stats = new Map(allowed.map(fonte => [fonte, { fonte, quantidade: 0 }]));
  const records = [];
  for (const lot of doc.lotes) {
    const status = stats.get(lot.fonte);
    if (status) readLot(lot, info, status, records);
  }
  for (const status of stats.values()) {
    if (!status.quantidade && (status.foraDoMercado || status.amostrasIgnoradas)) status.estado ??= "erro";
    status.estado ??= status.quantidade ? origin : "vazio";
  }
  return { records, stats };
}

function uniqueRecords(records) {
  const seen = new Map();
  const creatives = new Map();
  for (const record of records) {
    const identity = (isVideoSource(record.fonte) ? "youtube" : record.fonte) + "/" + record.id;
    const signature = normalize([record.fonte, record.autor, record.titulo, record.texto].join("|"));
    const key = creatives.get(signature) || identity;
    if (record.campo !== "metadados") creatives.set(signature, key);
    const previous = seen.get(key);
    const combined = new Set([...(previous?.temas || []), record.tema].filter(Boolean));
    const richer = !previous || (record.tipo === "promocao" && previous.tipo === "video") ||
      (previous.campo === "metadados" && record.campo !== "metadados" && previous.tipo === record.tipo);
    seen.set(key, { ...(richer ? record : previous), temas: [...combined] });
  }
  return [...seen.values()];
}

module.exports = { clean, parseRecords, reference, uniqueRecords };
