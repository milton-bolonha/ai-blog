// Ilustração sem texto para preservar o recorte nas miniaturas e nos Stories.
// A capa social recebe a manchete separadamente no build do blog.
const { createHash } = require("node:crypto");
const path = require("node:path");
const sharp = require("sharp");

const { root } = require("./settings.cjs");
const { coverPath, cover: { art, general, background, defaultLanguage } } = require("./profile.cjs");

async function createCover({ title, slug, category, tags = [], language, market }) {
  if (typeof slug !== "string" || slug.length > 140 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    throw new Error("Slug inválido para a capa editorial.");
  }
  const subject = [title, ...tags, category].map(text => String(text).toLowerCase()
    .normalize("NFD").replace(/\p{M}/gu, "").replace(/-/g, " "));
  const selected = subject.map(text => art.find(item => item.match.test(text))).find(Boolean) || general;
  const locale = String(language).toLowerCase().split("-")[0];
  const lang = /^[a-z]{2}$/.test(locale) && selected[locale] ? locale : defaultLanguage;
  const asset = path.resolve(root, selected.file);
  const seed = createHash("sha256").update([slug, market, lang].join("/")).digest();
  const input = await sharp(asset, { density: 180 }).trim().resize(850, 518, { fit: "inside" }).png().toBuffer();
  const buffer = await sharp(background(seed)).composite([{ input, gravity: "centre" }])
    .jpeg({ quality: 88, mozjpeg: true }).toBuffer();
  if (buffer.length > 500000) throw new Error("A capa editorial ultrapassa 500 KB.");
  return { buffer, image: coverPath + slug + ".jpg", alt: selected[lang] };
}

module.exports = { createCover };
