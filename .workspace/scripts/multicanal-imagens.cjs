// O Canvas do Node usa o mesmo desenho do diálogo, sem Chrome ou rede no build.
const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
const { createRequire } = require("node:module");
const { createCanvas, GlobalFonts, loadImage } = require("@napi-rs/canvas");
const blogRequire = createRequire(require.resolve("../../blog/package.json"));
const { zipSync, strToU8 } = blogRequire("fflate");
const { directory, save } = require("./editorial-output.cjs");
const { generate } = require("./multicanal.cjs");
const { siteUrl, brandName } = require("../../content/settings/business.json");
const { markLogo } = require("../../content/settings/logos.json");
const { paint, formats } = require("../../blog/src/lib/social-cards.mjs");

const output = path.resolve(__dirname, "../../.build/cmyk/landing-page/out");
const font = blogRequire.resolve("@fontsource-variable/inter/files/inter-latin-wght-normal.woff2");
const digest = bytes => createHash("sha256").update(bytes).digest("hex");
const fileHash = file => digest(fs.readFileSync(file));

function readAsset(src, root = output) {
  if (typeof src !== "string" || !src.startsWith("/") || src.includes("\\") ||
      !/^\/[\w./-]+\.(?:png|jpe?g|webp|avif|svg)$/i.test(src) ||
      src.split("/").slice(1).some(part => !part || part === ".." || part === ".")) return null;
  const target = path.join(root, src);
  if (!fs.lstatSync(target, { throwIfNoEntry: false })?.isFile()) return null;
  if (path.relative(fs.realpathSync(root), fs.realpathSync(target)).startsWith("..")) return null;
  return fs.readFileSync(target);
}

function cached(folder, previous, fingerprint, slug, total) {
  if (previous?.fingerprint !== fingerprint || previous.files?.length !== formats.length) return false;
  return formats.every(({ id, height }, index) => {
    const file = previous.files[index];
    if (file?.name !== slug + "-" + id + ".zip" || file.width !== 1080 || file.height !== height ||
        file.images !== (id === "summary" ? 1 : total)) return false;
    const target = path.join(folder, file.name);
    return fs.lstatSync(target, { throwIfNoEntry: false })?.isFile() && fileHash(target) === file.sha256;
  });
}

async function render({ slug, title, url }, folder, context) {
  const storyFile = path.join(output, "blog/amp", slug + ".stories.json");
  const story = JSON.parse(fs.readFileSync(storyFile, "utf8"));
  if (story.slug !== slug || !story.pages?.length) throw Error("Story inválido. Refaça o build.");
  const destination = directory(directory(folder, slug), "imagens");
  const manifest = path.join(destination, "campanha.json");
  const assets = new Map();
  for (const { image } of story.pages) if (!assets.has(image)) assets.set(image, readAsset(image));
  const fingerprint = digest(JSON.stringify([context.version, title, url, story,
    Array.from(assets.values(), data => data && digest(data))]));
  if (fs.lstatSync(manifest, { throwIfNoEntry: false })?.isFile()) {
    let previous;
    try { previous = JSON.parse(fs.readFileSync(manifest, "utf8")); } catch { /* recompor */ }
    if (cached(destination, previous, fingerprint, slug, story.pages.length)) {
      return { slug, files: previous.files, reused: true };
    }
  }

  for (const [src, data] of assets) assets.set(src, data && await loadImage(data));
  const caption = [title, story.pages[0].text, brandName + " · " + url].filter(Boolean).join("\n\n");
  const files = [];
  // Um ZIP de cada vez. O restante do acervo nunca fica na memória.
  const canvas = createCanvas(1080, 1350);
  for (const format of formats) {
    const entries = { "legenda.txt": strToU8(caption) };
    const images = format.id === "summary" ? 1 : story.pages.length;
    for (let index = 0; index < images; index++) {
      const image = assets.get(story.pages[index].image);
      paint(canvas, { story, format, index, logo: context.logo, image, brand: brandName, host: context.host });
      const filename = slug + "-" + format.id + "-" + String(index + 1).padStart(2, "0") + ".png";
      entries[filename] = await canvas.encode("png");
    }
    const name = slug + "-" + format.id + ".zip";
    const zip = Buffer.from(zipSync(entries, { level: 0 }));
    save(destination, name, zip);
    files.push({ name, images, width: 1080, height: format.height, sha256: digest(zip) });
  }
  save(destination, "campanha.json", { fingerprint, files });
  return { slug, files, reused: false };
}

async function main(args) {
  if (args[0] === "--help") return console.log("npm run multicanal:imagens [-- slug] · usa o último build integrado.");
  if (args.length > 1) throw Error("Informe um slug ou omita para gerar todo o acervo.");
  const exported = path.join(output, "llms.txt");
  if (!fs.existsSync(exported) || !fs.readFileSync(exported, "utf8").includes("](" + siteUrl + "/blog/)")) {
    throw Error("Confira a edição e rode npm run build antes de gerar as imagens.");
  }
  const mark = readAsset(markLogo);
  if (!mark || !GlobalFonts.registerFromPath(font, "Inter Variable")) throw Error("Confira a marca e a fonte local.");
  const version = digest(JSON.stringify([brandName, siteUrl, digest(mark), fileHash(font), fileHash(__filename),
    fileHash(require.resolve("../../blog/src/lib/social-cards.mjs")), require("@napi-rs/canvas/package.json").version]));
  const context = { logo: await loadImage(mark), host: new URL(siteUrl).host, version };
  const { folder, articles } = generate({ slug: args[0] });
  const results = [];
  for (const article of articles) {
    try { results.push(await render(article, folder, context)); }
    catch (error) { throw new Error("Falha na arte de " + article.slug + ". " + error.message); }
  }
  const manifest = { site: siteUrl, generatedAt: new Date().toISOString(), articles: results };
  if (!args.length) save(folder, "imagens.json", manifest);
  const cards = results.flatMap(row => row.files).reduce((n, file) => n + file.images, 0);
  console.log("Multicanal · " + cards + " imagens · " + results.length * formats.length + " ZIPs · " +
    results.filter(row => row.reused).length + "/" + results.length + " campanhas reaproveitadas.");
  console.log("Arquivos locais em .build/multicanal/<slug>/imagens/. Nenhuma publicação ou envio.");
}

if (require.main === module) main(process.argv.slice(2)).catch(error => {
  console.error(error.code ? "Confira o build e as pastas de saída." : error.message);
  process.exitCode = 1;
});
module.exports = { readAsset, cached };
