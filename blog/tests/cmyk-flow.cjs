// Run against the integrated static export. No requests leave the local server.
const assert = require("node:assert/strict");
const { once } = require("node:events");
const { createRequire } = require("node:module");
const path = require("node:path");
const { createExportServer } = require("../../.workspace/scripts/serve-export.cjs");
const { chromium, expect } = createRequire(require.resolve("../../landing-page/package.json"))("@playwright/test");
const { levels } = require("../../content/trilha-arte-final.json");

const root = path.resolve(__dirname, "../../.build/cmyk/landing-page/out");
const trail = levels.flatMap(level => level.posts);
const tutorials = trail.filter(entry => entry.tutorial);
const hrefs = links => links.evaluateAll(nodes => nodes.map(node => node.getAttribute("href")));
const article = ({ slug }, tutorial) => "/blog/" + slug + "/" + (tutorial ? "#tutorial" : "");

async function inspect(page, name) {
  await page.locator("main h1").waitFor();
  assert.equal(await page.locator("main").count(), 1, name);
  assert.equal(await page.locator("h1").count(), 1, name);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, name);
  if (!await page.evaluate(() => Boolean(window.axe))) await page.addScriptTag({ path: require.resolve("axe-core") });
  const issues = await page.evaluate(async () => {
    await document.fonts.ready;
    const { violations } = await window.axe.run({
      runOnly: { type: "rule", values: [
        "color-contrast", "label-content-name-mismatch", "button-name", "link-name", "image-alt",
        "landmark-one-main", "aria-valid-attr", "aria-valid-attr-value",
      ] },
    });
    return violations.map(rule => [rule.id, rule.nodes.slice(0, 3).map(node => [node.target, node.failureSummary])]);
  });
  assert.deepEqual(issues, [], name + " " + JSON.stringify(issues));
}

function installTools(enabled) {
  window.tools = new Map();
  const modelContext = {
    registerTool(tool, { signal }) {
      window.tools.set(tool.name, tool);
      signal.addEventListener("abort", () => window.tools.delete(tool.name), { once: true });
    },
  };
  Object.defineProperty(document, "modelContext", { value: enabled ? modelContext : undefined });
}

async function checkTool(page, enabled) {
  if (!enabled) {
    assert.equal(await page.evaluate(() => document.modelContext), undefined);
    return;
  }
  await page.waitForFunction(() => window.tools.has("localizar_leitura"));
  const result = await page.evaluate(async () => {
    const tool = window.tools.get("localizar_leitura");
    const { leituras } = await tool.execute({});
    return {
      readOnly: tool.annotations.readOnlyHint,
      strict: !tool.inputSchema.additionalProperties,
      urls: leituras.map(row => new URL(row.url).pathname),
    };
  });
  const urls = await hrefs(page.locator("main ol li a"));
  assert.deepEqual(result, { readOnly: true, strict: true, urls: urls.slice(0, 5).map(url => url.split("#")[0]) });
}

async function checkShelf(page, category) {
  const shelf = page.locator('main section[aria-label="Stories"]');
  await expect(shelf).toHaveCount(1);
  const bubbles = shelf.locator('a[href$=".stories.amp.html"]');
  const urls = await hrefs(bubbles);
  assert.ok(urls.length >= 2 && urls.length <= 20);
  const positions = await bubbles.evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().top));
  assert.ok(Math.max(...positions) - Math.min(...positions) < 1, "Uma linha horizontal de Stories em " + page.url());
  const slugs = urls.map(url => url.match(/^\/blog\/amp\/([a-z0-9-]+)\.stories\.amp\.html$/)[1]);
  assert.equal(new Set(slugs).size, slugs.length);
  if (category) {
    const directory = await hrefs(page.locator('section[aria-labelledby="mais-artigos"] article a'));
    assert.deepEqual(slugs.map(slug => article({ slug })), directory.slice(0, 20));
  } else {
    const cards = await hrefs(page.locator("main article a"));
    for (const slug of slugs) assert.ok(!cards.includes(article({ slug })), slug);
  }
  const overflow = await shelf.locator("ol").evaluate(node => node.scrollWidth - node.clientWidth > 1);
  const later = shelf.getByRole("button", { name: "Mostrar próximos stories" });
  const earlier = shelf.getByRole("button", { name: "Mostrar stories anteriores" });
  await expect(earlier).toHaveCount(0);
  await expect(later).toHaveCount(overflow ? 1 : 0);
  return { later, earlier, bubbles, slugs };
}

async function checkCategorySwitches(page, mobile) {
  // Navegação interna em [slug]. Recarregar o documento ocultaria a faixa órfã.
  const start = await page.evaluate(() => performance.timeOrigin);
  for (const slug of ["pre-impressao", "producao-grafica", "fundamentos"]) {
    const route = "/blog/" + slug + "/";
    if (mobile) await page.getByRole("button", { name: "Abrir menu do blog" }).click();
    const link = page.locator('header a[href="' + route + '"]');
    await link.click();
    await page.waitForURL(url => url.pathname === route);
    await expect(link).toHaveAttribute("aria-current", "page");
    assert.equal(await page.evaluate(() => performance.timeOrigin), start, route);
    await checkShelf(page, true);
  }
}

async function checkStories(page, read) {
  const originalHash = new URL(page.url()).hash;
  const { earlier, later, bubbles, slugs } = await checkShelf(page, read);
  await later.click();
  await earlier.click();
  await earlier.waitFor({ state: "detached" });
  await bubbles.first().focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Leitor de stories" });
  const link = dialog.getByRole("link", { name: "Ler artigo" });
  await link.waitFor();
  const hash = (index, slide) => "#story=" + slugs[index] + "&slide=" + slide;
  await page.waitForURL(url => url.hash === hash(0, 1));
  await page.keyboard.press("ArrowRight");
  await page.waitForURL(url => url.hash === hash(0, 2));
  if (!read) {
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    assert.equal(new URL(page.url()).hash, originalHash);
    assert.ok(await bubbles.first().evaluate(element => document.activeElement === element));
    return;
  }
  // Continue from the current slide after a reload, then advance in this category.
  await page.reload();
  await link.waitFor();
  assert.equal(new URL(page.url()).hash, hash(0, 2));
  const next = dialog.getByRole("button", { name: "Próxima tela" });
  for (let step = 0; step < 25 && await next.isVisible(); step++) await next.click();
  await dialog.getByRole("button", { name: "Próximo story" }).click();
  await page.waitForURL(url => url.hash === hash(1, 1));
  const expected = article({ slug: slugs[1] });
  await dialog.locator('a[href="' + expected + '"]').waitFor();
  assert.equal(await link.getAttribute("href"), expected);
  await link.click();
  await page.waitForURL(url => url.pathname === expected);
}

async function checkDirectory(page, enabled, tutorial) {
  const title = tutorial ? "Tutoriais" : "Trilha";
  const route = tutorial ? "/blog/tutoriais/" : "/blog/trilha/";
  await page.goto(route);
  await inspect(page, title);
  await checkTool(page, enabled);
  const entries = tutorial ? tutorials : trail;
  const links = page.locator("main ol li a");
  assert.deepEqual(await hrefs(links), entries.map(entry => article(entry, tutorial)));
  await page.getByRole("button", { name: "Avançado" }).click();
  await page.waitForURL(/\?nivel=avancado$/);
  await page.reload();
  await page.getByRole("button", { name: "Avançado", pressed: true }).waitFor();
  assert.equal(await page.locator("main #basico").count(), 0);
  await page.getByRole("button", { name: "Todos os níveis" }).click();
  await page.locator("main #basico").waitFor();
  const chosen = article(entries[1], tutorial);
  await links.nth(1).click();
  await page.waitForURL(url => url.pathname + url.hash === chosen);
  await page.getByRole("navigation", { name: tutorial ? "Ordem dos tutoriais" : "Ordem de leitura" }).waitFor();
  assert.equal(await page.evaluate(() => window.tools.size), 0);
  if (tutorial) {
    await page.locator(".blog-skip").focus();
    await page.keyboard.press("Enter");
    await page.locator("main:focus").waitFor();
    assert.equal(new URL(page.url()).hash, "#tutorial");
    await page.locator(".story-link").click();
    await page.locator('dialog[open] a[href="' + chosen + '"]').waitFor();
    await page.keyboard.press("Escape");
    await page.waitForURL(url => url.pathname + url.hash === chosen);
    await page.locator("dialog[open]").waitFor({ state: "detached" });
  }
  assert.deepEqual(await hrefs(page.locator(".reading-step")), [article(entries[0], tutorial), article(entries[2], tutorial)]);
  await page.getByRole("button", { name: "Marcar como lido" }).click();
  await page.getByRole("button", { name: "Desfazer marcação" }).waitFor();
  const related = page.locator(".trail-related a");
  await page.waitForFunction(() => {
    const slug = location.pathname.split("/")[2];
    const target = document.querySelector(".trail-related a")?.getAttribute("href");
    return target && target === "/blog/" + localStorage.getItem("arte-final:related:" + slug) + "/";
  });
  const previous = await related.getAttribute("href");
  const recommendations = (await hrefs(page.locator(".related-reading a, .trail-related a, .reading-step")))
    .map(url => url.split("#")[0]);
  assert.ok(recommendations.length >= 4 && new Set(recommendations).size === recommendations.length);
  await page.reload();
  await page.getByRole("button", { name: "Desfazer marcação" }).waitFor();
  await page.waitForFunction(last => {
    const current = document.querySelector(".trail-related a")?.getAttribute("href");
    const slug = location.pathname.split("/")[2];
    return current && current !== last && current === "/blog/" + localStorage.getItem("arte-final:related:" + slug) + "/";
  }, previous);
  await page.locator('.post-reading-position a[href="' + route + '"]').click();
  await page.waitForURL(url => url.pathname === route);
  await links.nth(1).getByText("Lido", { exact: true }).waitFor();
}

async function runViewport(browser, baseURL, width) {
  const mobile = width === 390;
  const context = await browser.newContext({
    baseURL, viewport: { width, height: mobile ? 844 : 960 }, locale: "pt-BR",
    reducedMotion: "reduce", isMobile: mobile, hasTouch: mobile, serviceWorkers: "block",
  });
  const failures = [];
  try {
    await context.route("**/*", route => new URL(route.request().url()).origin === baseURL
      ? route.continue() : route.abort("blockedbyclient"));
    await context.addInitScript(installTools, !mobile);
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    page.on("pageerror", error => failures.push(error.message));
    page.on("response", response => {
      if (response.status() >= 400 && new URL(response.url()).origin === baseURL) failures.push(response.url());
    });
    await page.goto("/blog/");
    await inspect(page, "Blog");
    await page.keyboard.press("Tab");
    assert.ok(await page.locator(".blog-skip:focus").count());
    await page.keyboard.press("Enter");
    await page.locator("main:focus").waitFor();
    await checkStories(page, false);
    if (!mobile) await page.setViewportSize({ width: 1366, height: 768 });
    await checkCategorySwitches(page, mobile);
    if (!mobile) await page.setViewportSize({ width, height: 960 });
    await inspect(page, "Fundamentos");
    await checkStories(page, true);
    await page.locator(".post-reading-path").waitFor();
    await inspect(page, "Artigo");
    await checkDirectory(page, !mobile, false);
    await checkDirectory(page, !mobile, true);
    assert.deepEqual(failures, []);
    console.log("CMYK " + width + "px OK · stories, teclado, leitura, recomendações e WebMCP " + (mobile ? "ausente" : "simulado"));
  } finally {
    await context.close();
  }
}

// Sem depender de Stories, dados do Next, links do rodapé ou JavaScript.
async function checkCategoryCoverage(page) {
  const posts = require("../../.build/cmyk/content/cache/postsDatas.json");
  const expected = new Map(posts.map(post => [article(post), post.frontmatter.title]));
  const covered = new Set();
  await page.goto("/blog/");
  const categories = await hrefs(page.locator("header .blog-menu__category"));
  assert.deepEqual(categories.slice().sort(), ["/blog/fundamentos/", "/blog/pre-impressao/", "/blog/producao-grafica/"]);
  for (const route of categories) {
    await page.goto(route);
    const cards = page.locator("main article a");
    const links = await hrefs(cards);
    assert.equal(new Set(links).size, links.length, route);
    const titles = cards.locator("h3:visible");
    assert.deepEqual(await titles.allInnerTexts(), links.map(url => expected.get(url)), route);
    const schema = JSON.parse(await page.locator('script[data-schema="CollectionPage"]').textContent());
    const list = schema.mainEntity;
    assert.equal(list.numberOfItems, links.length, route);
    assert.deepEqual(list.itemListElement.map(item => new URL(item.url).pathname), links, route);
    for (const url of links) covered.add(url);
  }
  assert.deepEqual(covered, new Set(expected.keys()), "Artigos disponíveis nos cartões das categorias do menu");
}

async function checkStaticArticle(browser, baseURL) {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false, serviceWorkers: "block" });
  try {
    await context.route("**/*", route => new URL(route.request().url()).origin === baseURL
      ? route.continue() : route.abort("blockedbyclient"));
    const page = await context.newPage();
    await checkCategoryCoverage(page);
    const index = trail.findIndex(post => post.slug === "calcular-lombada-de-livro");
    assert.ok(index > 0 && index < trail.length - 1);
    const response = await page.goto(article(trail[index]));
    assert.equal(response.status(), 200);
    assert.match(await page.locator("main article h1").innerText(), /lombada/i);
    const paragraphs = await page.locator("main .post-article-content p").allInnerTexts();
    assert.ok(paragraphs.length > 1 && paragraphs.join(" ").length > 200);
    const steps = page.locator("main .reading-step");
    assert.deepEqual(await hrefs(steps), [article(trail[index - 1]), article(trail[index + 1])]);
    await steps.last().click();
    await page.waitForURL(url => url.pathname === article(trail[index + 1]));
    assert.ok(await page.locator("main .post-article-content p").first().isVisible());
    console.log("CMYK sem JavaScript OK · artigo completo e navegação nativa da trilha");
  } finally {
    await context.close();
  }
}

async function main() {
  const server = createExportServer(root);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  let browser;
  try {
    browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || "chrome", headless: true });
    const origin = "http://127.0.0.1:" + server.address().port;
    await checkStaticArticle(browser, origin);
    for (const width of [390, 1440]) await runViewport(browser, origin, width);
  } finally {
    await browser?.close();
    server.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
