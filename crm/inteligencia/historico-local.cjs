// Somente no servidor local. A CLI mantém cada rodada intacta no próprio diretório.
const fs = require("node:fs/promises");
const path = require("node:path");
const { createHash, randomUUID } = require("node:crypto");
const { isSample, normalize } = require("../../blog/src/lib/ads-post/sources-import.cjs");
const { readReferences, validReferences, maxReportBytes } = require("./referencias.ts");

const uuid = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i;
const round = /^\d{4}-\d\d-\d\dT\d\d-\d\d-\d\d-\d{3}Z-[a-f0-9]{8}$/;
const hash = value => createHash("sha256").update(value).digest("hex");
const limit = 20;
const writes = new Map();

async function directory(root, market, create) {
  let folder = root;
  for (const name of [".build", "ads", market]) {
    folder = path.join(folder, name);
    if (create) await fs.mkdir(folder, { mode: 0o700 }).catch(error => {
      if (error.code !== "EEXIST") throw error;
    });
    const stat = await fs.lstat(folder).catch(error => {
      if (error.code !== "ENOENT") throw error;
    });
    if (!stat && !create) return;
    if (!stat?.isDirectory()) throw Error("Diretório de pesquisas inválido.");
  }
  return folder;
}

async function json(file) {
  const info = await fs.lstat(file).catch(error => {
    if (error.code !== "ENOENT") throw error;
  });
  if (!info) return;
  if (!info.isFile() || info.nlink !== 1 || info.size > maxReportBytes) throw Error("Arquivo de pesquisa inválido.");
  return JSON.parse((await fs.readFile(file, "utf8")).replace(/^\uFEFF/, ""));
}

function validEntry(item) {
  return typeof item?.id === "string" && uuid.test(item.id) &&
    typeof item.createdAt === "string" && Number.isFinite(Date.parse(item.createdAt)) &&
    new Date(item.createdAt).toISOString() === item.createdAt && validReferences(item.report);
}

function recent(entries) {
  const result = [], terms = new Set(), ids = new Set();
  let bytes = 1024;
  for (const item of entries.sort((a, b) => b.createdAt.localeCompare(a.createdAt))) {
    const key = normalize(item.report.term).replace(/\s+/g, " ") || item.id;
    if (terms.has(key) || ids.has(item.id)) continue;
    terms.add(key);
    ids.add(item.id);
    bytes += Buffer.byteLength(JSON.stringify(item)) + 1;
    if (bytes > maxReportBytes) break;
    result.push(item);
    if (result.length === limit) break;
  }
  return result;
}

async function cliEntries(folder, site, market) {
  const origins = await json(path.join(folder, "origens.json"));
  const names = (await fs.readdir(folder, { withFileTypes: true }))
    .filter(row => row.isDirectory() && round.test(row.name))
    .map(row => row.name).sort().reverse().slice(0, 100);
  const entries = [];
  for (const name of names) {
    const file = await json(path.join(folder, name, "relatorio.json")).catch(() => null);
    if (!file || file.research || isSample(file) || (origins?.[name] ?? site) !== site) continue;
    const report = readReferences(file, site, market);
    if (!report || !validReferences(report)) continue;
    const id = typeof file.requestId === "string" && uuid.test(file.requestId) ? file.requestId :
      hash(name).slice(0, 32).replace(/^(.{8})(.{4})(.{4})(.{4})(.+)$/, "$1-$2-$3-$4-$5");
    entries.push({ id, createdAt: new Date(file.started).toISOString(), report });
  }
  return entries;
}

function localHistory(root, site, market) {
  if (!path.isAbsolute(root) || typeof market !== "string" || !/^[A-Z]{2}$/.test(market) ||
      typeof site !== "string" || !site.startsWith("https://") || URL.parse(site)?.origin !== site)
    throw Error("Edição inválida.");
  const file = path.join(root, ".build", "ads", market, ".crm-" + hash(site).slice(0, 24) + ".json");

  async function saved() {
    const data = await json(file);
    if (data === undefined) return [];
    if (data?.site !== site || data.market !== market || !Array.isArray(data.items) ||
        data.items.length > limit || !data.items.every(validEntry)) throw Error("Histórico local inválido.");
    return data.items.map(({ id, createdAt, report }) => ({ id, createdAt, report }));
  }

  async function list() {
    const folder = await directory(root, market, false);
    if (!folder) return [];
    return recent([...(await saved()), ...(await cliEntries(folder, site, market))]);
  }

  async function write({ id, createdAt, report }) {
    await directory(root, market, true);
    const items = recent([{ id, createdAt, report }, ...(await saved())]);
    if (!items.length) throw Error("Pesquisa muito grande.");
    const temp = file + "." + randomUUID();
    await fs.writeFile(temp, JSON.stringify({ site, market, items }), { mode: 0o600, flag: "wx" });
    await fs.rename(temp, file).catch(async error => {
      await fs.unlink(temp);
      throw error;
    });
  }

  async function save(entry) {
    if (!validEntry(entry)) throw Error("Pesquisa inválida.");
    // A navegação em duas abas pode produzir duas conclusões ao mesmo tempo.
    const previous = writes.get(file) ?? Promise.resolve();
    const pending = previous.catch(() => {}).then(() => write(entry));
    writes.set(file, pending);
    try { await pending; } finally { if (writes.get(file) === pending) writes.delete(file); }
  }

  return { list, save };
}

module.exports = { localHistory };
