// Ilustração sem texto para preservar o recorte nas miniaturas e nos Stories.
// A capa social recebe a manchete separadamente no build do blog.
const { createHash } = require("node:crypto");
const path = require("node:path");
const sharp = require("sharp");

const width = 1200;
const height = 630;
const inks = ["#00b5df", "#ec007d", "#ffde00", "#16141c"];
const art = [
  {
    match: /\b(sangria|margem|margens|bleed|sangrado|margenes|margins?)\b/,
    file: "obj-5.png",
    pt: "Lupa sobre as indicações de sangria, corte e margem de segurança.",
    es: "Lupa sobre las marcas de sangrado, corte y margen de seguridad.",
    en: "Magnifier over the bleed, trim and safe area of a print.",
  },
  {
    match: /\b(faca|corte|embalage\w*|rotulos?|adesivos?|vitrine|laminacao|acabamento|imposicao|troquel|etiquetas?|envase|packaging|cut|stickers?|labels?|finishing|imposition)\b/,
    file: "3d-mark-3-e.png",
    pt: "Régua, estilete e amostras de cor sobre uma base de corte.",
    es: "Regla, cúter y muestras de color sobre una base de corte.",
    en: "Ruler, craft knife and color samples on a cutting mat.",
  },
  {
    match: /\b(livros?|capas?|lombada|encadernacao|libros?|lomo|encuadernacion|books?|binding|spine|covers?)\b/,
    file: "caderno-de-familia.svg",
    pt: "Livro de capa dura com marcador, miolo e lombada em destaque.",
    es: "Libro de tapa dura con marcapáginas, páginas interiores y lomo.",
    en: "A hardcover book showing the bookmark, pages and spine.",
  },
  {
    match: /\b(cmyk|rgb|cor|cores|tintas?|colou?rs?|colores|inks?|offset|verniz)\b/,
    file: "3d-mark-3-d.png",
    pt: "Conta-fios, leque de cores e rolo com as tintas da impressão CMYK.",
    es: "Cuentahílos, muestrario de colores y rodillo con tintas CMYK.",
    en: "Print loupe, color swatches and a roller with CMYK inks.",
  },
  {
    match: /\b(pdf|preflight|arquivo|dados|digital|resolucao|archivo|file|resolution|prepress|preimpresion|pre impressao)\b/,
    file: "3d-mark-3.png",
    pt: "Diagramação na tela ao lado de impressos e uma escala de cores.",
    es: "Maquetación en pantalla junto a muestras impresas y una carta de colores.",
    en: "Page layout on a monitor beside printed samples and a color chart.",
  },
  {
    match: /\b(papel|tiragem|prova|gramatura|impressao|paper|proof|print|printing|impresion|prueba)\b/,
    file: "3d-mark-2.png",
    pt: "Prova de impressão em rolo, conta-fios e pilha de papel.",
    es: "Prueba de impresión en rollo, cuentahílos y pila de papel.",
    en: "Rolled print proof, print loupe and a stack of paper.",
  },
];
const general = {
  file: "3d-mark-2-d.png",
  pt: "Mesa digitalizadora com caneta, círculo cromático e marcas de registro.",
  es: "Tableta gráfica con lápiz, círculo cromático y marcas de registro.",
  en: "Drawing tablet with stylus, color wheel and registration marks.",
};

function background(seed) {
  const [a, b, c] = [0, 1, 2].map(i => inks[(i + seed[0]) % 3]);
  const r = 210 + seed[1] % 64;
  // Somente números e cores locais entram no SVG. O texto da fonte nunca é interpretado.
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
    <defs>
      <pattern id="dots" width="13" height="13" patternUnits="userSpaceOnUse" patternTransform="rotate(27)">
        <circle cx="5" cy="5" r="3.5" fill="${inks[3]}"/>
      </pattern>
      <g id="target" fill="none" stroke="${inks[3]}" stroke-width="2">
        <circle r="14"/><path d="M-23 0h46M0-23v46"/>
      </g>
    </defs>
    <rect width="1200" height="630" fill="#f8f6ef"/>
    <g transform="${seed[2] % 2 ? "translate(1200 0) scale(-1 1)" : "translate(0 0)"}">
      <circle cx="88" cy="66" r="${r}" fill="${a}"/>
      <circle cx="0" cy="163" r="${r - 42}" fill="url(#dots)"/>
      <circle cx="1048" cy="624" r="${r + 18}" fill="${b}"/>
      <circle cx="1063" cy="646" r="${r - 52}" fill="url(#dots)"/>
      <path d="M935 0H1200V180Z" fill="${c}"/>
      <path d="M0 604L244 360L295 411L76 630H0Z" fill="${c}"/>
    </g>
    <use href="#target" x="58" y="58"/><use href="#target" x="1142" y="572"/>
    <rect x="1066" y="36" width="108" height="36" fill="white"/>
    ${inks.map((color, i) => `<rect x="${1072 + 24 * i}" y="42" width="24" height="24" fill="${color}"/>`).join("")}
  </svg>`);
}

async function createCover({ title, slug, category, tags = [], language, market }) {
  if (typeof slug !== "string" || slug.length > 140 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    throw new Error("Slug inválido para a capa editorial.");
  }
  const subject = [title, ...tags, category].map(text => String(text).toLowerCase()
    .normalize("NFD").replace(/\p{M}/gu, "").replace(/-/g, " "));
  const selected = subject.map(text => art.find(item => item.match.test(text))).find(Boolean) || general;
  const locale = String(language).toLowerCase().split("-")[0];
  const lang = ["pt", "es", "en"].includes(locale) ? locale : "pt";
  const folder = selected.file.endsWith(".svg") ? "content/public/brandimages" : "landing-page/public";
  const asset = path.resolve(__dirname, "../../../..", folder, selected.file);
  const seed = createHash("sha256").update([slug, market, lang].join("/")).digest();
  const input = await sharp(asset, { density: 180 }).trim().resize(850, 518, { fit: "inside" }).png().toBuffer();
  const buffer = await sharp(background(seed)).composite([{ input, gravity: "centre" }])
    .jpeg({ quality: 88, mozjpeg: true }).toBuffer();
  if (buffer.length > 500000) throw new Error("A capa editorial ultrapassa 500 KB.");
  return { buffer, image: "/blog/posts/capas/" + slug + ".jpg", alt: selected[lang] };
}

module.exports = { createCover };
