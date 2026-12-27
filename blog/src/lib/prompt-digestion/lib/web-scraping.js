const { default: puppeteer } = require("puppeteer");

async function readPage(url, waitUntil, extract) {
  const browser = await puppeteer.launch({ headless: true });
  try {
    const page = await browser.newPage();
    await page.goto(url, { waitUntil });
    return await page.evaluate(extract);
  } finally {
    await browser.close();
  }
}

function firstArticleLink() {
  for (const selector of ["h2 a, a h2", "h3 a, a h3"]) {
    for (const element of document.querySelectorAll(selector)) {
      const link = element.closest("a");
      if (link?.href && element.innerText.trim()) return link.href;
    }
  }
  return null;
}

function articleText() {
  const pieces = [];
  const lastParagraph = document.body.querySelector("p:last-of-type");
  let capture = false;
  for (const element of document.body.querySelectorAll("h1, h2, h3, h4, h5, h6, p, a, ul, li, ol")) {
    if (element.matches("h2, h3") || (element.matches("h1") && !element.querySelector("img"))) {
      capture = true;
    }
    if (capture) pieces.push(element.innerText);
    if (element === lastParagraph) capture = false;
  }
  return pieces.join(" ");
}

async function webScraping(urls, autoPost) {
  if (!Array.isArray(urls) || !urls.length) return null;
  const links = [];
  const bodies = [];
  for (const source of urls) {
    try {
      const url = source?.linkUrl || source;
      if (!url) continue;
      const link = autoPost ? await readPage(url, "domcontentloaded", firstArticleLink) : url;
      if (!link) continue;
      links.push(link);
      const body = await readPage(link, "networkidle0", articleText);
      if (body) bodies.push(body);
    } catch {
      console.error("Falha na coleta de uma fonte editorial.");
    }
  }
  return bodies.length ? { content: bodies.join("\n").trim(), scrapeLink: links } : null;
}

module.exports = webScraping;
