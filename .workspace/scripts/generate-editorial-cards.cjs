// Gera arte social local a partir das imagens da escola. Sem baixar URLs do Markdown.
const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
const { createElement: h } = require("react");
const { ImageResponse } = require("next/og");
const sharp = require("sharp");
const { adsCoverFile, socialCardFile, storyPosterFile } = require("../../blog/src/lib/post-image.cjs");
const { brandName } = require("../../content/settings/business.json");
const cover = require("../../blog/src/workshop/cover.json");
const base = path.resolve(__dirname, "../..");
const fonts = [
  { name: "Poppins", weight: 800, data: fs.readFileSync(require.resolve("@fontsource/poppins/files/poppins-latin-800-normal.woff")) },
  { name: "Space Mono", weight: 700, data: fs.readFileSync(require.resolve("@fontsource/space-mono/files/space-mono-latin-700-normal.woff")) },
];
const panels = new Map();
function artwork(image) {
  const coverName = adsCoverFile(image);
  if (coverName) return path.join(base, "content/public/posts/capas", coverName);
  if (image === "caderno-de-familia.svg") return path.join(base, "content/public/brandimages", image);
  const match = /^\/(?:box-[1-5]\.jpg|3d-mark[\w-]*\.png|bg-fundo-white\.jpg|img\/foto-perfil-png\.png)$/.exec(image);
  return path.join(base, "landing-page/public", match?.[0] || "/img/foto-perfil-png.png");
}

function picture(file, width, height) {
  const key = [file, width, height].join(":");
  if (!panels.has(key)) {
    panels.set(key, sharp(file).resize(width, height, {
      fit: "contain", background: "#fff6fa",
    }).png().toBuffer().then(data => "data:image/png;base64," + data.toString("base64")));
  }
  return panels.get(key);
}
function caption(value) {
  return value.normalize("NFC").replace(/[^\x20-\x7e\u00a0-\u00ff–—‘’“”…]/gu, " ").replace(/\s+/g, " ").trim();
}
const box = (style, ...children) => h("div", { style: { display: "flex", ...style } }, ...children);

async function renderCard({ title, image, label }, vertical) {
  const width = vertical ? 720 : 1200;
  const height = vertical ? 1280 : 630;
  const w = vertical ? 624 : 460;
  const a = vertical ? 530 : 382;
  const [logo, photo] = await Promise.all([
    picture(path.join(base, "content/public/brandimages/escola-marca.png"), 76, 76),
    picture(artwork(image), w, a),
  ]);
  const headline = caption(title);
  const ink = "#141219";
  const page = box({ width, height, flexDirection: "column", color: ink,
    backgroundColor: "#fff", fontFamily: "Poppins", fontWeight: 800, padding: "48px" },
    box({ alignItems: "center", height: 76 },
      h("img", { src: logo, width: 76, height: 76 }),
      box({ fontSize: vertical ? 25 : 32, marginLeft: 16, letterSpacing: -1 }, caption(brandName))),
    box({ marginTop: vertical ? 54 : 46, alignSelf: "flex-start", backgroundColor: "#ffde00",
      padding: "7px 14px", fontSize: 23, fontFamily: "Space Mono", fontWeight: 700 }, caption(label).toUpperCase()),
    box({ width: vertical ? 624 : 592, fontSize: headline.length > 72 ? 43 : headline.length > 46 ? 48 : 56,
      marginTop: 24, letterSpacing: -1.6, lineHeight: 1.13, lineClamp: 6 }, headline),
    box({ position: "absolute", top: vertical ? 650 : 146, right: 48,
      width: w, height: a, boxShadow: "10px 10px 0 #ec007d" },
      h("img", { src: photo, width: w, height: a })),
    box({ position: "absolute", bottom: 0, left: 0 },
      ...["#00a7e0", "#ec007d", "#ffde00", ink].map(color => box({ width: width / 4, height: 20, backgroundColor: color }))));
  const png = new ImageResponse(page, { width, height, fonts, renderer: "sharp" });
  return Buffer.from(await png.arrayBuffer());
}

async function main() {
  if (!fs.statSync(path.join(base, ".cmyk-workspace")).isFile()) throw Error("Use o build isolado da loja.");
  const output = path.join(base, "content/public/social");
  fs.mkdirSync(output, { recursive: true });
  const posts = require("../../content/cache/postsDatas.json");
  const cards = posts.map(({ slug, frontmatter }) => ({ slug, title: frontmatter.title, image: frontmatter.image, label: frontmatter.categories?.[0] || "Arte-final" }));
  cards.push({ slug: "manual-impresso", title: "Arte-Final para Designers", label: "Manual de impressão digital e offset" });
  cards.push({ slug: cover.socialImage, title: cover.title, image: "caderno-de-familia.svg", label: "Workshop de encadernação", horizontalOnly: true });
  const record = path.join(base, "content/cache/social-cards.json");
  const old = fs.existsSync(record) ? JSON.parse(fs.readFileSync(record, "utf8")) : {};
  const hashes = {};
  const seed = createHash("sha256").update(fs.readFileSync(__filename)).update(brandName)
    .update(fs.readFileSync(path.join(base, "content/public/brandimages/escola-marca.png")));
  for (const card of cards) {
    const hash = seed.copy().update(JSON.stringify(card)).update(fs.readFileSync(artwork(card.image))).digest("hex");
    for (const vertical of card.horizontalOnly ? [false] : [false, true]) {
      const name = vertical ? storyPosterFile(card.slug) : socialCardFile(card.slug);
      const file = path.join(output, name);
      hashes[name] = hash;
      if (old[name] !== hash || !fs.existsSync(file)) fs.writeFileSync(file, await renderCard(card, vertical));
    }
  }
  for (const name of fs.readdirSync(output)) {
    if (name.endsWith(".png") && !Object.hasOwn(hashes, name)) fs.unlinkSync(path.join(output, name));
  }
  fs.writeFileSync(record, JSON.stringify(hashes));
  console.log("[editorial] " + posts.length + " artigos e manual com capa e pôster, mais capa do workshop.");
}
if (require.main === module) main().catch(error => { console.error(error.message); process.exitCode = 1; });
