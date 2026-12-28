// Exercise next/dynamic on a client transition using only the published CMYK files.
const assert = require("node:assert/strict");
const { once } = require("node:events");
const fs = require("node:fs");
const { createRequire } = require("node:module");
const path = require("node:path");
const { setTimeout: wait } = require("node:timers/promises");
const { chromium } = createRequire(require.resolve("../../landing-page/package.json"))("@playwright/test");
const { createExportServer } = require("../../.workspace/scripts/serve-export.cjs");

const root = path.resolve(__dirname, "../../.build/cmyk/landing-page/out");

function findArticleChunk() {
  // Only hold the module rendering the article, never a route or a vendor chunk.
  const directory = "/blog/_next/static/chunks/";
  const chunks = fs.readdirSync(path.join(root, directory)).filter(file =>
    file.endsWith(".js") && fs.readFileSync(path.join(root, directory, file), "utf8").includes("post-article-content"));
  assert.equal(chunks.length, 1, "Não foi possível identificar o módulo isolado do artigo.");
  return directory + chunks[0];
}

async function checkTransition(browser, origin, chunk, width, failFirst) {
  const mobile = width === 390;
  const context = await browser.newContext({
    baseURL: origin, locale: "pt-BR", serviceWorkers: "block",
    viewport: { width, height: mobile ? 844 : 900 }, isMobile: mobile, hasTouch: mobile,
  });
  const gate = Promise.withResolvers();
  let requested = 0;
  const documents = [];
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(18000);
    await context.route("**/*", async route => {
      const request = route.request();
      const url = new URL(request.url());
      if (url.origin !== origin || request.method() !== "GET") return route.abort("blockedbyclient");
      if (request.isNavigationRequest()) documents.push(url.pathname);
      if (url.pathname === chunk && ++requested === 1) {
        await gate.promise;
        if (failFirst) return route.abort("failed");
      }
      return route.continue();
    });
    await page.goto("/blog/tutoriais/");
    await page.waitForFunction(() => window.next?.router?.isReady);
    const link = page.getByRole("link", { name: "Começar pelos tutoriais" });
    const target = new URL(await link.getAttribute("href"), origin);
    assert.equal(target.hash, "#tutorial");
    await link.click();
    await page.waitForURL(target.href);
    assert.deepEqual(documents, ["/blog/tutoriais/"], "A navegação não foi feita no cliente.");
    // A URL pode mudar antes de o contador de resultados dos tutoriais sair da tela.
    const status = page.locator('main [role="status"]').filter({ hasText: /Carregando artigo/ });
    await status.waitFor();
    const title = page.locator("main h1");
    const heading = await title.innerText();
    const excerpt = page.locator("main .excerpt");
    const text = await excerpt.innerText();
    assert.match(heading, /\S/);
    assert.match(text, /\S/);
    assert.equal(requested, 1);

    if (!failFirst) {
      await wait(750);
      assert.equal(await title.innerText(), heading);
      assert.equal(await excerpt.innerText(), text);
      assert.ok(await status.isVisible());
    }
    gate.resolve();
    if (failFirst) {
      const alert = page.getByRole("alert").filter({ hasText: "Não foi possível carregar o artigo completo" });
      await alert.waitFor();
      assert.equal(await title.innerText(), heading);
      assert.equal(await excerpt.innerText(), text);
      await alert.getByRole("button", { name: "Tentar novamente" }).click();
    }

    const article = page.locator("main .post-article-content").first();
    await article.waitFor();
    assert.ok((await article.innerText()).length > 200);
    assert.equal(await title.innerText(), heading);
    assert.equal(await excerpt.count(), 0);
    assert.equal(await page.getByRole("button", { name: "Tentar novamente" }).count(), 0);
    await page.getByRole("navigation", { name: "Ordem dos tutoriais" }).waitFor();
    assert.equal(page.url(), target.href);
    assert.equal(requested, failFirst ? 2 : 1);
    assert.deepEqual(documents, ["/blog/tutoriais/"]);
    console.log("CMYK " + width + "px OK · " + (failFirst ? "falha e recuperação" : "espera de 750 ms") + " sem recarregar");
  } finally {
    gate.resolve();
    await context.close();
  }
}

async function main() {
  const chunk = findArticleChunk();
  const server = createExportServer(root);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  let browser;
  try {
    const origin = "http://127.0.0.1:" + server.address().port;
    browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || "chrome", headless: true });
    for (const width of [390, 1440]) {
      await checkTransition(browser, origin, chunk, width, false);
      await checkTransition(browser, origin, chunk, width, true);
    }
  } finally {
    await browser?.close();
    server.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
