const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { run } = require("../../.workspace/scripts/ads-criativos.cjs");
const business = require("../../content/settings/business.json");
const market = require("../../content/settings/marketResearch.json");
const now = new Date("2031-05-23T12:30:01Z");

function fixture(t) {
  const project = fs.mkdtempSync(path.join(os.tmpdir(), "criativos-"));
  t.after(() => fs.rmSync(project, { recursive: true, force: true }));
  const save = (name, object) => {
    const file = path.join(project, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(object));
  };
  const setup = catalog => save("content/settings/marketResearch.json", catalog);
  setup(market);
  save("content/settings/business.json", business);
  save("content/settings/competitors.json", { competitors: [] });
  save("content/settings/adsPost.json", { market: "BR", language: "pt-BR", timezone: "America/Sao_Paulo" });
  for (const { creative } of market.segments) {
    const target = path.join(project, "landing-page/public", creative.artwork);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(path.join(__dirname, "../../landing-page/public", creative.artwork), target);
  }
  const history = (id, matches, theme = "impressão offset", started = "2031-05-22T12:30:01Z") =>
    save(".build/ads/BR/" + id + "/relatorio.json", {
      started, market: "BR", language: "pt-BR", site: business.siteUrl,
      source: "meta", matches, request: { theme },
    });
  const logs = [];
  const options = { project, now, log: message => logs.push(message), collect: () => assert.fail("Pesquisa inesperada") };
  return { project, options, logs, history, setup };
}

function validate(folder, angle, slug) {
  assert.deepEqual(fs.readdirSync(folder).sort(), ["variacao-1", "variacao-2"]);
  for (const index of [1, 2]) {
    const dir = path.join(folder, "variacao-" + index);
    assert.equal(fs.readdirSync(dir).length, 4);
    for (const height of [1080, 1350, 1920]) {
      const png = fs.readFileSync(path.join(dir, "1080x" + height + ".png"));
      assert.equal(png.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
      assert.equal(png.readUInt32BE(16), 1080);
      assert.equal(png.readUInt32BE(20), height);
    }
    const caption = fs.readFileSync(path.join(dir, "legenda.txt"), "utf8");
    assert.doesNotMatch(caption, /texto da outra empresa|segredo/);
    const link = new URL(caption.trim().split("\n").at(-1));
    assert.equal(link.origin, business.siteUrl);
    assert.equal(link.pathname, "/catalogo/" + slug + "/");
    assert.equal(link.searchParams.get("utm_campaign"), slug);
    assert.equal(link.searchParams.get("utm_source"), "social");
    assert.equal(link.searchParams.get("utm_medium"), "paid_social");
    assert.equal(link.searchParams.get("utm_content") === angle, index === 1);
  }
}

test("criativos · ordena segmentos e argumentos com histórico local e guarda uma pasta por rodada", async t => {
  const { options, history, logs } = fixture(t);
  history("a", [{ fonte: "meta", id: "44", title: "Impressão offset de qualidade" }]);
  history("b", ["51", "52"].map(id => ({ fonte: "meta", id,
    title: "Impressão de livros por especialistas", text: "texto da outra empresa" })), "impressão de livros");
  const first = await run([], options);
  validate(first, "experiência", "arte-final-para-designers");
  assert.ok(logs.some(line => line.includes("Editoras e encadernadoras")));
  const second = await run(["--segmento", "graficAS"], options);
  assert.notEqual(first, second);
  validate(second, "qualidade", "kit-premium");
  assert.ok(fs.existsSync(first));
  assert.doesNotMatch(logs.join(" "), /texto da outra empresa/);
});

test("criativos · sem pesquisa nova informa seleção editorial quando o histórico está vazio", async t => {
  const { options, logs } = fixture(t);
  const folder = await run(["--segmento", "gráficas"], options);
  validate(folder, "rapidez", "kit-premium");
  assert.ok(logs.some(line => /Ordem editorial/.test(line)));
});

test("criativos · só considera correspondências da consulta solicitada, sem IA", async t => {
  const { options, history, project } = fixture(t);
  history("anterior", [{ fonte: "meta", id: "89", title: "Impressão offset rápida" }]);
  const args = ["--search", "impressão offset"];
  let matches = [];
  options.collect = async (received, { now: date }) => {
    assert.deepEqual(received, [...args, "--sem-ia"]);
    history("recente", matches, args[1], date.toISOString());
  };
  await assert.rejects(run(args, options), /não trouxe correspondências/);
  matches = [{ fonte: "meta", id: "50", title: "Outro assunto" }];
  await assert.rejects(run(args, options), /não trouxe correspondências/);
  matches = [{ fonte: "meta", id: "88", title: "Impressão offset de qualidade" }];
  await assert.rejects(run([...args, "--segmento", "Editoras"], options), /não corresponde aos segmentos/);
  assert.equal(fs.existsSync(path.join(project, ".build/ads-criativos")), false);
  validate(await run(args, options), "qualidade", "kit-premium");
});

test("criativos · bloqueia domínio, imagem, destino e seleção inválidos antes da saída", async t => {
  const { options, setup, project } = fixture(t);
  await assert.rejects(run(["--segmento", "Inexistente", "--search", "impressão"], options), /Nenhum segmento/);
  await assert.rejects(run(["--segmento", "A", "--segmento", "B"], options), /única vez/);
  setup({ ...market, site: "https://outra.example" });
  await assert.rejects(run([], options), /domínio/);
  const [first] = market.segments;
  for (const invalid of [{ artwork: "https://segredo.example/teste.jpg" }, { artwork: "/../pasta/box.jpg" },
    { path: "/dashboard/" }, { path: "//segredo.example/" }]) {
    setup({ ...market, segments: [{ ...first, creative: { ...first.creative, ...invalid } }] });
    await assert.rejects(run([], options), /imagem local|Nenhum segmento/);
  }
  assert.equal(fs.existsSync(path.join(project, ".build/ads-criativos")), false);
});
