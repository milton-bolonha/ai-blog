// Gera material para a equipe. Não altera o acervo do blog nem envia campanhas.
const fs = require("node:fs");
const path = require("node:path");
const { parseArgs } = require("node:util");
const { createRequire } = require("node:module");
const { directory, save } = require("./editorial-output.cjs");
const { campaignSignals } = require("./ads-to-ads.cjs");
const radar = require("./radar.cjs");
const { normalize } = require("../../blog/src/lib/ads-post/sources-import.cjs");
const { searchMatcher } = require("../../blog/src/lib/ads-post/selection.cjs");
const { root, check, line, EditorialError } = require("../../blog/src/lib/ads-post/settings.cjs");

const help = [
  "npm run ads:ads · cria duas variações com o histórico local e os textos da marca.",
  'npm run ads:ads -- --segmento "Gráficas" · filtra por parte do nome.',
  'npm run ads:ads -- --search "impressão offset" · pesquisa sem IA. A fonte pode cobrar pelo acesso.',
  "As duas opções podem ser combinadas. Não há publicação automática.",
].join("\n");

function options(args) {
  const { values, tokens } = parseArgs({ args, tokens: true, options: {
    search: { type: "string" }, segmento: { type: "string" }, help: { type: "boolean", short: "h" },
  } });
  for (const name of ["segmento", "search"]) {
    if (values[name] === undefined) continue;
    check(tokens.filter(t => t.name === name).length === 1, "Informe cada opção uma única vez.");
    values[name] = line(values[name], 100);
    check(values[name].length >= (name === "search" ? 3 : 1), "Confira o termo da pesquisa e o nome do segmento.");
  }
  return values;
}

// Uma peça vista em duas rodadas pode ter outras consultas associadas.
// Para uma busca explícita, só a consulta e as peças desta rodada influenciam a arte.
function currentSearch(report, search, now) {
  const started = now.toISOString();
  const sameTerm = value => normalize(value) === normalize(search);
  const matched = report.searches.some(row => row.started === started && sameTerm(row.term) && row.matches > 0);
  const contains = searchMatcher(search);
  const ads = matched ? report.ads.filter(ad => ad.observations.includes(started) &&
    ad.queries.some(sameTerm) && contains(ad.title + " " + ad.text)).map(ad => ({ ...ad, queries: [search] })) : [];
  check(ads.length, "A nova busca não trouxe correspondências completas. Nenhum anúncio foi gerado.");
  return { ...report, ads };
}

async function generate(project, data, selected, variants, now) {
  const { createCanvas, GlobalFonts, loadImage } = require("@napi-rs/canvas");
  const { drawAd, heights, destination } = await import("../../crm/inteligencia/arte.ts");
  const { artwork, product, url, cta } = selected.creative;
  // A projeção do CRM só permite nomes locais da landing. Nunca passar uma URL ao decodificador.
  const file = path.join(project, "landing-page/public", artwork);
  check(artwork && fs.lstatSync(file, { throwIfNoEntry: false })?.isFile() &&
    fs.realpathSync(file) === path.join(fs.realpathSync(project), "landing-page/public", artwork),
  "Confira a imagem local do produto na landing.");
  const image = await loadImage(fs.readFileSync(file));
  const blogRequire = createRequire(require.resolve("../../blog/package.json"));
  const font = blogRequire.resolve("@fontsource-variable/inter/files/inter-latin-wght-normal.woff2");
  check(GlobalFonts.registerFromPath(font, "Inter Variable"), "Confira a fonte Inter local do blog.");
  const canvas = createCanvas(1080, heights[0]);
  const outputs = [];
  for (const { angle, headline, body } of variants) {
    const link = destination(url, angle);
    const files = new Map([["legenda.txt", [headline, body, cta, link].join("\n\n")]]);
    for (const height of heights) {
      drawAd(canvas, { brand: data.brand, site: data.site, product, headline, body, cta, image, height });
      files.set("1080x" + height + ".png", await canvas.encode("png"));
    }
    outputs.push(files);
  }
  const base = directory(directory(project, ".build"), "ads-criativos");
  const folder = fs.mkdtempSync(path.join(base, now.toISOString().replace(/[:.]/g, "-") + "-"));
  outputs.forEach((files, i) => {
    const variation = directory(folder, "variacao-" + (i + 1));
    for (const [name, bytes] of files) save(variation, name, bytes);
  });
  return folder;
}

async function run(args = [], { project = root, now = new Date(), log = console.log, collect } = {}) {
  const { search, segmento, help: showHelp } = options(args);
  if (showHelp) return log(help);
  const { snapshot } = await import("../../crm/inteligencia/privado.ts");
  const { variantsFor } = await import("../../crm/inteligencia/sinais.ts");
  const settings = name => JSON.parse(fs.readFileSync(path.join(project, "content/settings", name + ".json"), "utf8"));
  const catalog = settings("marketResearch");
  const config = settings("adsPost");
  const data = snapshot(catalog, settings("business"), []);
  check(data && config.market === data.market && config.language === catalog.language, "Confira o domínio, o país e o idioma da edição.");
  const candidates = data.segments.filter(row => row.creative && (!segmento || normalize(row.name).includes(normalize(segmento))));
  check(candidates.length, "Nenhum segmento com anúncio cadastrado para essa seleção.");
  if (search) log("Atualizando o radar sem IA. A fonte de anúncios pode cobrar pelo acesso.");
  const report = await radar.run(search ? ["--search", search] : [], { project, now, collect, log() {} });
  const signals = campaignSignals(search ? currentSearch(report, search, now) : report, catalog, config);
  const readings = new Map(signals?.segments.map(item => [item.name, item]));
  const total = row => readings.get(row.name)?.total ?? 0;
  const selected = candidates.sort((a, b) => total(b) - total(a))[0];
  check(!search || total(selected), "A nova pesquisa não corresponde aos segmentos escolhidos. Nenhuma arte foi gerada.");
  const variants = variantsFor(selected.creative, readings.get(selected.name));
  check(variants.length === 2 && variants[0].angle !== variants[1].angle, "Cadastre duas variações com argumentos distintos.");
  const folder = await generate(project, data, selected, variants, now);
  log("Segmento · " + selected.name + " · " + selected.creative.product);
  log(total(selected) ? (search ? "Nova busca" : "Histórico local") + " · " + total(selected) + " peças distintas no segmento."
    : "Sem sinais para o segmento. Ordem editorial do cadastro.");
  variants.forEach(({ angle, headline }, i) => log("Variação " + (i + 1) + " · " + angle + " · " + headline));
  log("6 PNGs e 2 legendas com links de campanha. Nenhum envio ou publicação.");
  log(path.relative(project, folder));
  return folder;
}

if (require.main === module) run(process.argv.slice(2)).catch(error => {
  if (error instanceof EditorialError) console.error(error.message);
  else if (error.code?.startsWith("ERR_PARSE_ARGS")) console.error("Opção inválida. Use npm run ads:ads -- --help.");
  else console.error("Confira o cadastro de anúncios, o radar, as imagens e a pasta de saída.");
  process.exitCode = 1;
});
module.exports = { run };
