const { open } = require("node:fs/promises");
const { extname } = require("node:path");

const MAX_BYTES = 5 * 1024 * 1024;
const MAX_ROWS = 5000;
const { sources } = require("./source-catalog.cjs");
const normalize = value => value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();

class SourceInputError extends Error {
  constructor(message = "Formato inválido. Use uma pesquisa em JSON v2 ou CSV/TSV com fonte e título ou texto.") {
    super(message);
    this.name = "SourceInputError";
    this.code = "ADS_INPUT_INVALID";
  }
}

const sampleMarks = ["amostra", "mock", "demo", "sample", "teste", "test", "simulacao", "simulation"];
const sampleFlags = [...sampleMarks, "isMock", "isSample", "ismock", "issample"];
function isSample(data) {
  return [data.origem, data.origin, data.estado, data.mode, data.modo].some(value =>
    typeof value === "string" && sampleMarks.includes(normalize(value))) ||
    sampleFlags.some(key => data[key] === true || data[key] === 1 ||
      (typeof data[key] === "string" && /^(true|1|sim)$/i.test(data[key].trim())));
}

// Nunca aceitar metadados conflitantes nos níveis documento, lote ou peça.
function localeOf(data, target, parent = {}) {
  const get = (names, inherited) => {
    const values = names.filter(key => Object.hasOwn(data, key)).map(key => data[key]);
    if (!values.length) return inherited;
    return values.every(value => value === values[0]) ? values[0] : null;
  };
  const market = get(["pais", "país", "market", "country"], parent.market);
  const language = get(["idioma", "language"], parent.language);
  if ((market !== undefined && market !== target.market) ||
      (language !== undefined && language !== target.language)) return null;
  return { market, language };
}

function radar(text, { fromApi = false } = {}) {
  if (typeof text !== "string" || Buffer.byteLength(text) > MAX_BYTES) throw new SourceInputError("A pesquisa deve ter até 5 MB.");
  // O Node 26 fornece o token original para preservar IDs numéricos longos.
  let doc;
  try {
    doc = JSON.parse(text, (key, value, ctx) =>
      key === "id" && typeof value === "number" ? ctx.source : value);
  } catch {
    throw new SourceInputError();
  }
  if ((doc?.versao !== 2 && !(fromApi && doc?.versao === undefined)) || !Array.isArray(doc?.lotes) || doc.lotes.length > MAX_ROWS ||
      doc.error || doc.erro || (doc.estado && !["ok", "vazio"].includes(doc.estado))) throw new SourceInputError();
  let count = 0;
  for (const lot of doc.lotes) {
    if (!sources.includes(lot?.fonte) || !Array.isArray(lot.registros)) throw new SourceInputError();
    count += lot.registros.length;
    if (count > MAX_ROWS) throw new SourceInputError("Importe até 5.000 registros por vez.");
  }
  return doc;
}

// Um campo entre aspas pode conter separadores, aspas duplicadas e quebras de linha.
function tableRows(text, tsv = false, maxRows = MAX_ROWS) {
  const header = text.split(/\r?\n/, 1)[0];
  const sep = tsv ? "\t" : header.includes(";") ? ";" : ",";
  const lots = [];
  let names;
  let row = [], field = "", quoted = false, closed = false;
  for (let i = 0; i <= text.length; i++) {
    const c = text[i] ?? "\n";
    if (quoted) {
      if (c !== '"') field += c;
      else if (text[i + 1] === '"') { field += '"'; i++; }
      else { quoted = false; closed = true; }
    } else if (c === sep || c === "\n" || c === "\r") {
      row.push(field.trim());
      field = "";
      closed = false;
      if (row.length > 64 || lots.length > maxRows) throw new SourceInputError();
      if (c === sep) continue;
      if (row.some(Boolean)) {
        if (!names) {
          names = row.map(normalize);
          if (new Set(names).size !== names.length) throw new SourceInputError();
        } else {
          if (row.length !== names.length) throw new SourceInputError();
          lots.push(Object.fromEntries(names.map((name, j) => [name, row[j]])));
        }
      }
      row = [];
    } else if (closed || (c === '"' && field)) throw new SourceInputError();
    else if (c === '"') quoted = true;
    else field += c;
  }
  if (quoted || !names || lots.length > maxRows) throw new SourceInputError();
  return { names, rows: lots };
}

function table(text, tsv) {
  const aliases = new Map([["title", "titulo"], ["text", "texto"], ["author", "autor"], ["source", "fonte"], ["topic", "tema"]]);
  const parsed = tableRows(text, tsv);
  const names = parsed.names.map(name => aliases.get(name) || name);
  if (!names.includes("fonte") || !names.some(k => k === "titulo" || k === "texto") ||
      new Set(names).size !== names.length) throw new SourceInputError();
  const lotes = parsed.rows.map(row => {
    const record = Object.fromEntries(parsed.names.map((name, j) => [names[j], row[name]]));
    const fonte = sources.find(s => s.toLowerCase() === normalize(record.fonte));
    if (!fonte) throw new SourceInputError("Fonte desconhecida na tabela de anúncios.");
    return { fonte, tema: record.tema, registros: [record] };
  });
  return { lotes };
}

async function readInput(file) {
  if (typeof file !== "string" || /^(?:[\\/]{2}|[a-z][\w+.-]+:)/i.test(file) ||
      ![".json", ".csv", ".tsv"].includes(extname(file).toLowerCase())) {
    throw new SourceInputError("Forneça um caminho local para um arquivo JSON, CSV ou TSV.");
  }
  let fd;
  try {
    fd = await open(file, "r");
    const stat = await fd.stat();
    if (!stat.isFile() || stat.size > MAX_BYTES) throw new SourceInputError("O arquivo deve ter até 5 MB.");
    const text = new TextDecoder("utf-8", { fatal: true }).decode(await fd.readFile());
    const extension = extname(file).toLowerCase();
    return extension === ".json" ? radar(text) : table(text, extension === ".tsv");
  } catch (error) {
    if (error instanceof SourceInputError) throw error;
    throw new SourceInputError("Não foi possível ler o arquivo local. Confira o caminho e a codificação UTF-8.");
  } finally {
    await fd?.close();
  }
}

module.exports = { MAX_BYTES, normalize, SourceInputError, radar, readInput, isSample, localeOf, tableRows };
