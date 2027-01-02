const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readGuide } = require("./io-guidance.cjs");
test("Guia local cobre as áreas da CMYK e encontra termos sem acentos",()=>{
  for (const section of ["cadastro","catalog","contato","blog","interface","testing","ferramentas","recursos","transferencia","updates"]) {
    assert.match(readGuide("ler",section),/^## /);
  }
  assert.match(readGuide("buscar","catalogo"),/catalog · Catálogo/);
  assert.match(readGuide("buscar","Tenor Sans"),/recursos · Imagens, fontes e Sass/);
  assert.match(readGuide("ler","catalog"),/produto=kit-premium/);
});
test("O identificador não abre arquivos externos ao guia",()=>{
  assert.throws(()=>readGuide("ler","../outro"),/desconhecida/);
});

const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
const sources = require("./sources.json");
const { readUpdates, overview } = require("./updates.cjs");

test("o diário acompanha as edições sem copiar as pesquisas internas para o export", () => {
  const records = readUpdates();
  assert.ok(overview(records).includes(records.find(r => !r.origem).id));
  const { sources: inputs } = require("../scripts/cmyk-workspace.cjs");
  assert.ok(!inputs.some(source => source === ".workspace" || source.startsWith(".workspace/updates")));
});

test("uma transferência usa o último recibo do destino e conserva a origem", t => {
  const temp = fs.mkdtempSync(path.join(require("node:os").tmpdir(), "updates-"));
  t.after(() => fs.rmSync(temp, { recursive: true, force: true }));
  const write = (id, data) => {
    const file = path.join(temp, id + ".log");
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(data));
  };
  const base = { versao: 1, resumo: "Teste", modulos: ["blog"], arquivos: ["blog/src"],
    testes: ["Teste local"], pendencias: [], destinos: [] };
  const origem = "um/2027-01-01-01-post";
  write(origem, { ...base, destinos: ["dois", "tres"] });
  assert.throws(() => overview(readUpdates(temp), "quatro"), /Nenhuma transferência/);
  assert.match(overview(readUpdates(temp), "dois"), /sem recibo/);
  write("dois/2027-01-02-01-pendente", { ...base, origem, estado: "pendente", pendencias: ["Comparar rotas"] });
  assert.match(overview(readUpdates(temp), "dois"), /Comparar rotas/);
  write("dois/2027-01-02-02-aceite", { ...base, origem, estado: "aplicado" });
  assert.match(overview(readUpdates(temp), "dois"), /aplicado/);
  assert.match(overview(readUpdates(temp), "tres"), /sem recibo/);
  write("quatro/2027-01-02-01-aceite", { ...base, origem, estado: "aplicado" });
  assert.throws(() => readUpdates(temp), /incompatível/);
  write("quatro/2027-01-02-01-aceite", { ...base, arquivos: [".env.local"] });
  assert.throws(() => readUpdates(temp), /campos e caminhos/);
});

for (const skill of sources.skills) {
  test("Guia da Vercel instalado e íntegro · " + skill.name, () => {
    const folder = path.resolve(__dirname, "../../.agents/skills", skill.name);
    assert.ok(fs.existsSync(path.join(folder, "SKILL.md")), "Confira .agents/skills e docs/guidance.md");
    const files = fs.readdirSync(folder, { recursive: true })
      .filter(file => fs.statSync(path.join(folder, file)).isFile())
      .map(file => file.split(path.sep).join("/")).sort();
    assert.equal(files.length, skill.files);
    const hash = createHash("sha256");
    for (const file of files) {
      const text = fs.readFileSync(path.join(folder, file), "utf8").replace(/\r\n/g, "\n");
      hash.update(file + "\0" + text + "\0");
    }
    assert.equal(hash.digest("hex"), skill.sha256, "Revisar a cópia local e o registro de origem.");
  });
}
