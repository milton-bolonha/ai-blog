// Diário de entregas das edições. Lê somente dados locais, sem executar instruções dos registros.
const fs = require("node:fs");
const path = require("node:path");

const editions = /^[a-z][a-z0-9-]{0,39}$/;
const name = /^(\d{4}-\d{2}-\d{2})-(?!00)\d{2}-[a-z0-9]+(?:-[a-z0-9]+)*\.log$/;
const text = value => typeof value === "string" && value.trim() && !/\p{Cc}/u.test(value);
const list = items => Array.isArray(items) && items.every(text) && new Set(items).size === items.length;

function readUpdates(folder = path.join(__dirname, "../updates")) {
  const records = [];
  for (const dir of fs.readdirSync(folder, { withFileTypes: true })) {
    const edition = dir.name;
    if (!dir.isDirectory() || !editions.test(edition)) throw Error("Pasta de edição inválida em updates.");
    const base = path.join(folder, edition);
    for (const file of fs.readdirSync(base, { withFileTypes: true })) {
      const id = edition + "/" + file.name.replace(/\.log$/, "");
      const date = file.name.match(name)?.[1];
      if (!file.isFile() || !date || !Number.isFinite(Date.parse(date)) ||
          new Date(date).toISOString().slice(0, 10) !== date) throw Error("Nome ou data inválidos em " + id);
      let data;
      try { data = JSON.parse(fs.readFileSync(path.join(base, file.name), "utf8")); }
      catch { throw Error("JSON inválido em " + id); }
      const fields = ["modulos", "arquivos", "testes", "pendencias", "destinos"];
      if (data?.versao !== 1 || !text(data.resumo) ||
          Object.keys(data).some(k => ![...fields, "versao", "resumo", "origem", "estado"].includes(k)) ||
          !fields.every(k => list(data[k])) || !data.modulos.length || !data.arquivos.length || !data.testes.length ||
          data.destinos.some(d => d === edition || !editions.test(d)) ||
          data.arquivos.some(f => /(^\/|\\|:|(?:^|\/)(?:\.\.?|\.env[^/]*|\.build)(?:\/|$))/i.test(f))) {
        throw Error("Confira os campos e caminhos de " + id);
      }
      if ("origem" in data || "estado" in data) {
        if (!text(data.origem) || !["aplicado", "pendente", "dispensado"].includes(data.estado) ||
            data.destinos.length || (data.estado === "pendente" && !data.pendencias.length)) {
          throw Error("Recibo inválido em " + id);
        }
      }
      records.push({ ...data, id, edition, order: file.name.slice(0, 13) });
    }
  }
  if (!records.length) throw Error("Histórico de atualizações vazio.");
  const byId = new Map(records.map(r => [r.id, r]));
  const slots = new Set();
  for (const r of records) {
    const slot = r.edition + "/" + r.order;
    if (slots.has(slot)) throw Error("Sequência repetida em " + slot);
    slots.add(slot);
    const source = byId.get(r.origem);
    if (r.origem && (!source?.destinos.includes(r.edition) || source.order.slice(0, 10) > r.order.slice(0, 10))) {
      throw Error("Origem ausente ou destino incompatível em " + r.id);
    }
  }
  return records.sort((a, b) => a.order.localeCompare(b.order) || a.id.localeCompare(b.id));
}

function overview(records, destination) {
  const receipts = new Map();
  const changes = records.filter(r => !r.origem);
  for (const r of records) if (r.origem) receipts.set(r.origem + ":" + r.edition, r);
  const lines = [];
  for (const change of changes) {
    const targets = destination ? change.destinos.filter(d => d === destination) : change.destinos;
    if (destination && !targets.length) continue;
    lines.push(change.id + " · " + change.resumo);
    for (const target of targets) {
      const receipt = receipts.get(change.id + ":" + target);
      lines.push("  " + target + " · " + (receipt ? receipt.estado + " · " + receipt.id : "sem recibo"));
      if (receipt?.estado === "pendente") lines.push("    " + receipt.pendencias.join(" / "));
    }
  }
  if (!lines.length) throw Error("Nenhuma transferência prevista para esse destino.");
  return lines.join("\n");
}

if (require.main === module) {
  try {
    if (process.argv.length > 4) throw Error("Use npm run updates ou npm run updates -- destino.");
    console.log(overview(readUpdates(), process.argv[2]));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
module.exports = { readUpdates, overview };
