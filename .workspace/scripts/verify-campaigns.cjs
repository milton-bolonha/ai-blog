// Validação opcional do lote local. Não cria imagens nem inicia serviços.
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const { createHash } = require("node:crypto");
const { createRequire } = require("node:module");
const blog = createRequire(require.resolve("../../blog/package.json"));
const { unzipSync } = blog("fflate");
const { formats } = require("../../blog/src/lib/social-cards.mjs");
const { siteUrl } = require("../../content/settings/business.json");
const root = path.resolve(__dirname, "../../.build");
const campaigns = path.join(root, "multicanal");
const stories = path.join(root, "cmyk/landing-page/out/blog/amp");
const json = file => JSON.parse(fs.readFileSync(file, "utf8"));

function verifyPackage(folder, file, { id, height }, slug, count) {
  const prefix = slug + "-" + id;
  assert.equal(file.name, prefix + ".zip");
  const bytes = fs.readFileSync(path.join(folder, file.name));
  assert.equal(createHash("sha256").update(bytes).digest("hex"), file.sha256, file.name);
  const entries = unzipSync(bytes);
  assert.equal(file.images, count);
  assert.equal(file.height, height);
  assert.equal(file.width, 1080);
  assert.equal(Object.keys(entries).length, count + 1);
  const caption = Buffer.from(entries["legenda.txt"]).toString("utf8");
  assert.ok(caption.includes(siteUrl + "/blog/" + encodeURIComponent(slug) + "/"), file.name);
  for (let index = 1; index <= count; index++) {
    const name = prefix + "-" + String(index).padStart(2, "0") + ".png";
    const png = Buffer.from(entries[name]);
    assert.equal(png.subarray(0, 8).toString("hex"), "89504e470d0a1a0a", name);
    assert.equal(png.readUInt32BE(16), 1080, name);
    assert.equal(png.readUInt32BE(20), height, name);
  }
  return count;
}

function main() {
  const manifest = json(path.join(campaigns, "imagens.json"));
  assert.equal(manifest.site, siteUrl, "Confira a origem do lote.");
  const expected = new Set(fs.readdirSync(stories).filter(name => name.endsWith(".stories.json")));
  let total = 0;
  for (const { slug, files } of manifest.articles) {
    const name = slug + ".stories.json";
    assert.ok(expected.delete(name), "Campanha duplicada ou fora do export em " + name);
    const story = json(path.join(stories, name));
    assert.equal(story.slug, slug);
    const folder = path.join(campaigns, slug, "imagens");
    assert.equal(files.length, formats.length);
    formats.forEach((format, i) => {
      total += verifyPackage(folder, files[i], format, slug, format.id === "summary" ? 1 : story.pages.length);
    });
  }
  assert.equal(expected.size, 0, "Faltam campanhas. Confira o manifesto e os Stories do export.");
  console.log(manifest.articles.length + " campanhas · " + total + " imagens · legendas e dimensões conferidas.");
}

try { main(); } catch (error) {
  console.error("Confira o build e o lote multicanal. " + error.message);
  process.exitCode = 1;
}
