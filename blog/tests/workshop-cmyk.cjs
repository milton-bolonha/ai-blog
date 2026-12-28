const assert = require("node:assert/strict");
const { once } = require("node:events");
const { createRequire } = require("node:module");
const path = require("node:path");
const { chromium, expect } = createRequire(require.resolve("../../landing-page/package.json"))("@playwright/test");
const { createExportServer } = require("../../.workspace/scripts/serve-export.cjs");
const lessons = require("../src/workshop/lessons.json");

const root = path.resolve(__dirname, "../../.build/cmyk/landing-page/out");
const recipient = "Participante CMYK de Teste";

async function checkWidth(page, width) {
  const overflow = await page.evaluate(async () => {
    await document.fonts.ready;
    return document.documentElement.scrollWidth - innerWidth;
  });
  assert.equal(overflow, 0, "Rolagem horizontal a " + width + " px");
}

async function completeWorkshop(page, width) {
  await page.goto("/blog/");
  await page.locator('main a[href="/blog/workshop/"]').click();
  await page.waitForURL(url => url.pathname === "/blog/workshop/");
  const panels = page.locator("main details");
  const name = page.getByLabel("Nome no certificado");
  assert.equal(lessons.length, 8);
  await expect(panels).toHaveCount(lessons.length);
  await expect(name).toBeHidden();

  for (const [index, lesson] of lessons.entries()) {
    const panel = panels.nth(index);
    const summary = panel.locator("summary");
    await expect(summary).toContainText(lesson.title);
    if (await panel.getAttribute("open") === null) await summary.click();
    await panel.locator('input[type="checkbox"]').check();
    const options = panel.locator('input[type="radio"]');
    const check = panel.getByRole("button", { name: "Conferir resposta" });
    const feedback = panel.getByRole("status");
    const next = panel.getByRole("button", { name: "Próxima aula" });
    await expect(options).toHaveCount(lesson.answers.length);
    if (index === 0) {
      await options.nth((lesson.correctIndex + 1) % lesson.answers.length).check();
      await check.click();
      await expect(feedback).toHaveText(/\S/);
      await expect(next).toBeHidden();
    }
    await options.nth(lesson.correctIndex).check();
    await check.click();
    await expect(feedback).toHaveText(/\S/);
    await checkWidth(page, width);
    if (index + 1 < lessons.length) {
      await expect(name).toBeHidden();
      await next.click();
      await expect(panels.nth(index + 1).locator('input[type="checkbox"]')).toBeVisible();
    }
  }

  await expect(name).toBeVisible();
  await page.reload();
  await expect(name).toBeVisible();
  await name.fill(recipient);
  await page.getByRole("button", { name: "Gerar certificado" }).click();
  const preview = page.locator("[data-certificate-preview]");
  const print = page.locator("[data-certificate-print]");
  await expect(preview).toBeVisible();
  await expect(preview).toContainText(recipient);
  await expect(print).toBeHidden();
  await checkWidth(page, width);
  await page.emulateMedia({ media: "print" });
  await expect(print).toBeVisible();
  await expect(print).toContainText(recipient);
  await expect(preview).toBeHidden();
  const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true });
  assert.equal(pdf.toString("latin1").match(/\/Type\s*\/Page\b/g)?.length, 1, "Certificado em uma única página");
  await page.emulateMedia({ media: "screen" });
  assert.equal(await page.evaluate(value => JSON.stringify(localStorage).includes(value), recipient), false);
  await page.reload();
  await expect(name).toHaveValue("");
  await expect(preview).toHaveCount(0);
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
    await context.addInitScript(() => {
      window.print = () => { throw Error("Impressão real bloqueada no teste"); };
    });
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    page.on("pageerror", error => failures.push(error.message));
    page.on("response", response => {
      if (response.status() >= 400 && new URL(response.url()).origin === baseURL) failures.push(response.url());
    });
    await completeWorkshop(page, width);
    assert.deepEqual(failures, []);
    console.log("Workshop CMYK " + width + "px OK · 8 aulas, progresso e certificado em tela e mídia de impressão");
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
    for (const width of [390, 1440]) await runViewport(browser, origin, width);
  } finally {
    await browser?.close();
    server.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
