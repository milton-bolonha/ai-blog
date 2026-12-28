const assert = require("node:assert/strict");
const { once } = require("node:events");
const { createRequire } = require("node:module");
const path = require("node:path");
const { chromium, expect } = createRequire(require.resolve("../../landing-page/package.json"))("@playwright/test");
const { createExportServer } = require("../../.workspace/scripts/serve-export.cjs");
const root = path.resolve(__dirname, "../../.build/cmyk/landing-page/out");
const pdfCourse = {
  route: "/blog/workshop/",
  title: "Fechamento de PDF para impressão",
  recipient: "Participante de Teste do PDF",
  lessons: require("../src/workshop/lessons.json"),
  key: "escola:workshop:pdf:v1",
};
const coverCourse = {
  route: "/blog/workshop/capa-dura/",
  title: "Capa dura, do gabarito ao livro pronto",
  recipient: "Participante de Teste da Capa",
  lessons: require("../src/workshop/capa-dura.json"),
  key: "escola:workshop:capa-dura:v1",
};

async function checkWidth(page, width) {
  const overflow = await page.evaluate(async () => {
    await document.fonts.ready;
    return document.documentElement.scrollWidth - innerWidth;
  });
  assert.equal(overflow, 0, "Rolagem horizontal a " + width + " px");
}

async function checkSimulator(page, width) {
  const lesson = page.locator("details#gabarito-e-viradas summary");
  await lesson.click();
  const simulator = page.locator("[data-cover-simulator]");
  const flap = simulator.getByLabel("Virada por lado (mm)");
  const size = simulator.locator("output");
  await expect(flap).toHaveValue("18");
  await expect(size).toContainText("398 × 272 mm");
  await flap.fill("");
  await expect(size).not.toContainText("398 × 272 mm");
  await flap.fill("20");
  await expect(size).toContainText("402 × 276 mm");
  await simulator.getByRole("button", { name: "Usar ficha B" }).click();
  await expect(size).toContainText("396 × 282 mm");
  await expect(simulator).toContainText("23 · 183 · 188 · 208 · 213 · 373 mm");
  await checkWidth(page, width);
  await simulator.getByRole("button", { name: "Restaurar exemplo" }).click();
  await expect(flap).toHaveValue("18");
  await expect(size).toContainText("398 × 272 mm");
  await lesson.click();
}

async function checkStorage(page, completed) {
  for (const course of [pdfCourse, coverCourse]) {
    const saved = await page.evaluate(key => JSON.parse(localStorage.getItem(key) || "[]"), course.key);
    const expected = completed.includes(course) ? course.lessons.map(lesson => lesson.slug) : [];
    assert.deepEqual(saved, expected, course.route);
    assert.ok(!decodeURIComponent(page.url()).includes(course.recipient));
    assert.equal(await page.evaluate(value =>
      [localStorage, sessionStorage].some(storage => JSON.stringify(storage).includes(value)), course.recipient), false);
  }
}

async function completeWorkshop(page, width, course, previous) {
  const { route, lessons, recipient, title } = course;
  await page.goto("/blog/");
  const link = page.locator('main a[href="' + route + '"]');
  await expect(link).toHaveCount(1);
  if (course === coverCourse) await expect(link.locator("img")).toBeVisible();
  await link.click();
  await page.waitForURL(url => url.pathname === route);
  await expect(page.locator("main h1")).toHaveText(title);
  const panels = page.locator("main details");
  const name = page.getByLabel("Nome no certificado");
  const progress = page.locator("main progress");
  assert.equal(lessons.length, 8);
  await expect(panels).toHaveCount(lessons.length);
  await expect(progress).toHaveJSProperty("value", 0);
  await expect(panels.locator('input[type="checkbox"]')).toHaveCount(lessons.length);
  await expect(name).toBeHidden();
  await expect(page.locator("[data-certificate-preview], [data-certificate-print]")).toHaveCount(0);
  await checkStorage(page, previous);
  if (course === coverCourse) await checkSimulator(page, width);

  for (const [index, lesson] of lessons.entries()) {
    const panel = panels.nth(index);
    const summary = panel.locator("summary");
    await expect(summary).toContainText(lesson.title);
    if (await panel.getAttribute("open") === null) await summary.click();
    await panel.locator('input[type="checkbox"]').check();
    const options = panel.locator('input[type="radio"]');
    const check = panel.getByRole("button", { name: "Conferir resposta" });
    const feedback = panel.locator('div[role="status"]');
    const next = panel.getByRole("button", { name: "Próxima aula" });
    await expect(options).toHaveCount(lesson.answers.length);
    if (index === 0) {
      await options.nth((lesson.correctIndex + 1) % lesson.answers.length).check();
      await check.click();
      await expect(feedback).toContainText(lesson.explanation);
      await expect(progress).toHaveJSProperty("value", 0);
      await expect(next).toBeHidden();
    }
    await options.nth(lesson.correctIndex).check();
    await check.click();
    await expect(feedback).toContainText(lesson.explanation);
    await expect(progress).toHaveJSProperty("value", index + 1);
    await checkWidth(page, width);
    if (index + 1 < lessons.length) {
      await expect(name).toBeHidden();
      await next.click();
      await expect(panels.nth(index + 1).locator('input[type="checkbox"]')).toBeVisible();
    }
  }

  await expect(name).toBeVisible();
  await page.reload();
  await expect(progress).toHaveJSProperty("value", lessons.length);
  await expect(name).toHaveValue("");
  await name.fill(recipient);
  await page.getByRole("button", { name: "Gerar certificado" }).click();
  const preview = page.locator("[data-certificate-preview]");
  const print = page.locator("[data-certificate-print]");
  await expect(preview).toBeVisible();
  await expect(preview).toContainText(recipient);
  await expect(preview).toContainText(title);
  await expect(print).toBeHidden();
  await checkWidth(page, width);
  await page.emulateMedia({ media: "print" });
  await expect(print).toBeVisible();
  await expect(print).toContainText(recipient);
  await expect(print).toContainText(title);
  for (const other of previous) {
    for (const sheet of [preview, print]) {
      await expect(sheet).not.toContainText(other.recipient);
      await expect(sheet).not.toContainText(other.title);
    }
  }
  await expect(preview).toBeHidden();
  const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true });
  assert.equal(pdf.toString("latin1").match(/\/Type\s*\/Page\b/g)?.length, 1, "Certificado em uma única página");
  await page.emulateMedia({ media: "screen" });
  await checkStorage(page, [...previous, course]);
  await page.reload();
  await expect(name).toHaveValue("");
  await expect(preview).toHaveCount(0);
  await expect(print).toHaveCount(0);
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
    // A mesma aba mantém o progresso. A ordem inversa cobre os dois sentidos.
    const [first, second] = mobile ? [pdfCourse, coverCourse] : [coverCourse, pdfCourse];
    await completeWorkshop(page, width, first, []);
    await completeWorkshop(page, width, second, [first]);
    await page.goto(first.route);
    await expect(page.locator("main progress")).toHaveJSProperty("value", first.lessons.length);
    await expect(page.getByLabel("Nome no certificado")).toHaveValue("");
    await expect(page.locator("[data-certificate-preview], [data-certificate-print]")).toHaveCount(0);
    assert.deepEqual(failures, []);
    console.log("Workshops CMYK " + width + "px OK · 16 aulas, simulador, progresso separado e certificados de uma página");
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
