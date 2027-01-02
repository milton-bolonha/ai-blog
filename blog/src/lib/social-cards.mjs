// Imagens verticais e quadradas da mesma edição pública que alimenta o Story.
export const formats = [
  { id: "feed", label: "Carrossel", height: 1350 },
  { id: "square", label: "Quadrado", height: 1080 },
  { id: "story", label: "Story", height: 1920 },
  { id: "summary", label: "Resumo", height: 1350 },
];

const width = 1080;
const ink = "#121214";
const paper = "#fffdf7";
const yellow = "#ffd000";
const colors = ["#00b2cb", "#ee2174", yellow, ink];
const font = '"Inter Variable", Inter, Arial, sans-serif';
const label = number => String(number).padStart(2, "0");

function box(ctx, x, y, w, h, color, radius = 0) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
}

// Mede com a própria fonte da arte. Uma palavra longa também precisa caber.
function linesFor(ctx, content, maxWidth) {
  const lines = [];
  let line = "";
  for (const word of content.trim().split(/\s+/u)) {
    const next = line ? line + " " + word : word;
    if (ctx.measureText(next).width <= maxWidth) {
      line = next;
      continue;
    }
    if (line) lines.push(line);
    line = word;
    if (ctx.measureText(word).width <= maxWidth) continue;
    line = "";
    for (const character of word) {
      if (ctx.measureText(line + character).width > maxWidth) {
        lines.push(line);
        line = "";
      }
      line += character;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function block(ctx, text, x, y, w, h, size, weight, color, spacing = 1.15) {
  let lines;
  let lineHeight;
  for (; size >= 26; size -= 2) {
    ctx.font = weight + " " + size + "px " + font;
    lines = linesFor(ctx, text, w);
    lineHeight = Math.ceil(size * spacing);
    if (lineHeight * lines.length <= h) break;
  }
  if (size < 26) throw new Error("Texto além da área da arte.");
  ctx.fillStyle = color;
  for (const line of lines) {
    ctx.fillText(line, x, y);
    y += lineHeight;
  }
  return y;
}

function contain(ctx, image, x, y, w, h) {
  const scale = Math.min(w / image.naturalWidth, h / image.naturalHeight);
  const dw = image.naturalWidth * scale;
  const dh = image.naturalHeight * scale;
  ctx.drawImage(image, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
}

function artwork(ctx, image, x, y, w, h, accent) {
  box(ctx, x + 12, y + 12, w, h, accent, 26);
  box(ctx, x, y, w, h, paper, 26);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 26);
  ctx.clip();
  ctx.fillStyle = "#dfddd5";
  for (let i = 10; i < w; i += 18) {
    for (let j = 10; j < h; j += 18) ctx.fillRect(x + i, y + j, 3, 3);
  }
  if (image) contain(ctx, image, x, y, w, h);
  else {
    ctx.globalCompositeOperation = "multiply";
    const r = Math.min(w / 5, h / 3);
    colors.slice(0, 3).forEach((color, i) => box(ctx, x + w/2 + (i-2) * r, y + h/2 - r, r*2, r*2, color, r));
  }
  ctx.restore();
}

function digest(ctx, story, image) {
  const [cover, ...pages] = story.pages;
  block(ctx, cover.title, 66, 198, 930, 300, 86, 850, ink, 1.06);
  artwork(ctx, image, 66, 536, 300, 470, ink);
  const topics = pages.filter(page => page.title && page.title !== "Na prática").slice(0, 4);
  if (!topics.length) {
    block(ctx, cover.text, 420, 545, 584, 480, 46, 600, ink);
  }
  const step = Math.floor(520 / Math.max(1, topics.length));
  topics.forEach((topic, i) => {
    const top = 540 + i * step;
    block(ctx, label(i + 1), 418, top, 70, 60, 37, 850, ink);
    block(ctx, topic.title, 495, top, 505, step - 21, 40, 700, ink);
  });
  block(ctx, "Confira o passo a passo no blog", 66, 1090, 945, 88, 43, 750, ink);
}

function panel(ctx, page, image, height, fg, accent, top, bottom) {
  const square = height === 1080;
  const artHeight = square ? 240 : height === 1350 ? 360 : 526;
  const y = top + 128;
  artwork(ctx, image, 68, y, 928, artHeight, accent);
  const start = y + artHeight + (square ? 47 : 66);
  const area = bottom - start;
  const end = block(ctx, page.title, 68, start, 944, area * .51, square ? 64 : 81, 850, fg, 1.08);
  const bodyY = end + (square ? 19 : 30);
  block(ctx, page.text, 68, bodyY, 936, bottom - bodyY, square ? 38 : 46, 500, fg, 1.24);
}

export function paint(canvas, { story, format, index, brand, host, logo, image }) {
  const { height, id } = format;
  const summary = id === "summary";
  const last = index === story.pages.length - 1;
  const dark = !summary && !last && index % 2 === 0;
  const fg = dark ? paper : ink;
  const accent = dark ? yellow : ink;
  const top = id === "story" ? 204 : 48;
  const bottom = height - (id === "story" ? 323 : 133);
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.textBaseline = "top";
  box(ctx, 0, 0, width, height, last || summary ? yellow : dark ? ink : "#f3f1e9");
  colors.forEach((color, i) => box(ctx, i * 270, 0, 270, 15, color));
  if (logo) {
    box(ctx, 66, top, 80, 80, paper, 18);
    contain(ctx, logo, 73, top + 7, 66, 66);
  }
  block(ctx, brand, logo ? 165 : 66, top + 1, 630, 41, 32, 800, fg);
  block(ctx, story.category.toLocaleUpperCase("pt-BR"), logo ? 165 : 66, top + 47, 630, 38, 26, 600, fg);
  box(ctx, 836, top + 7, 172, 62, accent, 31);
  const count = summary ? "GUIA" : label(index + 1) + " / " + label(story.pages.length);
  ctx.textAlign = "center";
  block(ctx, count, 922, top + 21, 158, 45, 31, 800, dark ? ink : paper);
  ctx.textAlign = "left";
  if (summary) digest(ctx, story, image);
  else panel(ctx, story.pages[index], image, height, fg, accent, top, bottom);
  box(ctx, 68, bottom + 20, 940, 3, fg);
  block(ctx, host + "/blog/", 68, bottom + 46, 680, 50, 32, 700, fg);
  ctx.textAlign = "right";
  block(ctx, summary || last ? "Ler artigo ↗" : "Continue →", 1006, bottom + 46, 258, 50, 32, 750, fg);
}

// Imagens externas ou indisponíveis recebem uma ilustração CMYK local.
async function loadArt(src, signal) {
  let objectURL;
  try {
    const url = new URL(src, location.origin);
    if (url.origin !== location.origin || !/^https?:$/.test(url.protocol)) return null;
    // Um redirecionamento para outra porta contaminaria o canvas e bloquearia o PNG.
    const response = await fetch(url, {
      mode: "same-origin", credentials: "omit", redirect: "error",
      signal: AbortSignal.any([signal, AbortSignal.timeout(12000)]),
    });
    if (!response.ok || !response.headers.get("content-type")?.startsWith("image/")) return null;
    objectURL = URL.createObjectURL(await response.blob());
    const img = new Image();
    img.src = objectURL;
    await img.decode();
    return img;
  } catch {
    return null;
  } finally {
    if (objectURL) URL.revokeObjectURL(objectURL);
  }
}

export async function prepareCards({ story, format, brand, host, mark, signal, onCard }) {
  const pages = format.id === "summary" ? story.pages.slice(0, 1) : story.pages;
  const canvas = document.createElement("canvas");
  const fonts = [500, 700, 850].map(weight => document.fonts.load(weight + " 42px " + font, "Impressão gráfica").catch(() => []));
  let previous = pages[0].image;
  const [logo, cover] = await Promise.all([loadArt(mark, signal), loadArt(previous, signal), ...fonts]);
  let image = cover;
  for (const [index, page] of pages.entries()) {
    signal.throwIfAborted();
    if (previous !== page.image) {
      image = await loadArt(page.image, signal);
      previous = page.image;
    }
    signal.throwIfAborted();
    paint(canvas, { story, format, index, brand, host, logo, image });
    const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/png"));
    signal.throwIfAborted();
    if (!blob) throw new Error("Falha ao exportar a imagem.");
    onCard(new File([blob], story.slug + "-" + format.id + "-" + label(index + 1) + ".png", { type: blob.type }));
  }
  canvas.width = canvas.height = 1;
}
