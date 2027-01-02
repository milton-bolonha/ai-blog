const assert = require("node:assert/strict");
const { test } = require("node:test");
const { randomUUID } = require("node:crypto");
const fs = require("node:fs/promises");
const path = require("node:path");
const { localHistory } = require("./historico-local.cjs");
const { readReferences, maxReportBytes } = require("./referencias.ts");

const site = "https://escola.example";
const time = minute => new Date(Date.UTC(2027, 0, 2, 12, minute)).toISOString();
const cli = (term, minute) => ({
  mode: "pesquisa", site, market: "BR", source: "publico", started: time(minute),
  archive: { term }, matches: [{ fonte: "meta", id: randomUUID(), title: "Papel para o seu projeto" }], other: []
});
const entry = (term, minute) => ({
  id: randomUUID(), createdAt: time(minute), report: readReferences(cli(term, minute), site, "BR")
});

async function fixture(t) {
  const base = path.resolve(__dirname, "../../.build");
  await fs.mkdir(base, { recursive: true });
  const tmp = await fs.mkdtempDisposable(path.join(base, "teste-historico-"));
  t.after(() => tmp.remove());
  const root = tmp.path;
  const folder = path.join(root, ".build", "ads", "BR");
  async function write(minute, changes) {
    const name = time(minute).replace(/[:.]/g, "-") + "-a00bbccc";
    await fs.mkdir(path.join(folder, name), { recursive: true });
    const text = typeof changes === "string" ? changes : JSON.stringify({ ...cli("Termo " + minute, minute), ...changes });
    await fs.writeFile(path.join(folder, name, "relatorio.json"), text);
    return name;
  }
  return { root, folder, write, history: localHistory(root, site, "BR") };
}

test("Histórico · combina a CLI com o painel e descarta duplicatas, dados alheios e inválidos", async t => {
  const { root, folder, write, history } = await fixture(t);
  assert.deepEqual(await history.list(), []);
  await assert.rejects(fs.stat(folder), { code: "ENOENT" });
  await write(0, { site: undefined, token: "interno" });
  await write(1, { archive: { term: "Impressão" } });
  await write(2, { site: "https://outra.example" });
  await write(3, { market: "PT" });
  await write(4, { mode: "noticias" });
  await write(5, "{");
  await write(6, " ".repeat(maxReportBytes) + "{}");
  await write(7, { sample: true });
  const other = await write(8, { site: undefined });
  await fs.writeFile(path.join(folder, "origens.json"), JSON.stringify({ [other]: "https://outra.example" }));
  const latest = entry("impressao", 9);
  latest.report.matches = [];
  await history.save(latest);
  const rows = await localHistory(root, site, "BR").list();
  assert.equal(rows.length, 2);
  assert.deepEqual(rows[0], latest);
  assert.equal(rows[1].report.legacy, true);
  assert.equal(rows[1].report.term, "Termo 0");
  assert.equal(JSON.stringify(rows).includes("interno"), false);
  assert.deepEqual(rows, await history.list());
});

test("Histórico · preserva gravações concorrentes e limita a 20 por marca e país", async t => {
  const { root, history } = await fixture(t);
  const queries = Array.from({ length: 22 }, (_, i) => entry("Tema " + i, i));
  await Promise.all(queries.map(query => localHistory(root, site, "BR").save(query)));
  assert.deepEqual(await history.list(), queries.slice(2).reverse());
  assert.deepEqual(await localHistory(root, "https://outra.example", "BR").list(), []);
  assert.deepEqual(await localHistory(root, site, "PT").list(), []);
  await assert.rejects(history.save({ ...queries[0], id: "../x" }), /inválida/);
  await assert.rejects(history.save({ ...queries[0], report: {} }), /inválida/);
});

test("Histórico · rejeita caminhos externos e atalhos de diretório", async t => {
  const { root, folder, history } = await fixture(t);
  assert.throws(() => localHistory(root, site, "../BR"));
  await fs.mkdir(path.dirname(folder), { recursive: true });
  const target = path.join(root, "outro");
  await fs.mkdir(target);
  await fs.symlink(target, folder, process.platform === "win32" ? "junction" : "dir");
  await assert.rejects(history.list(), /inválido/);
  await assert.rejects(history.save(entry("Papel", 1)), /inválido/);
  assert.deepEqual(await fs.readdir(target), []);
});
