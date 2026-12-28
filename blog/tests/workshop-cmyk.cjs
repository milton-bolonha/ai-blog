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

function lessonPath(course, lesson) {
  return course.route + lesson.slug + "/";
}

async function checkWidth(page, width) {
  const overflow = await page.evaluate(async () => {
    await document.fonts.ready;
    return document.documentElement.scrollWidth - innerWidth;
  });
  assert.equal(overflow, 0, "Rolagem horizontal a " + width + " px");
}

async function checkSimulator(page, width) {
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
  const main = page.locator("main");
  const links = main.locator("ol a[href]");
  const name = page.getByLabel("Nome no certificado");
  const progress = main.locator("progress");
  assert.equal(lessons.length, 8);
  await expect(links).toHaveCount(lessons.length);
  for (const [index, lesson] of lessons.entries()) {
    await expect(links.nth(index)).toHaveAttribute("href", lessonPath(course, lesson));
    await expect(links.nth(index)).toContainText(lesson.title);
  }
  await expect(progress).toHaveJSProperty("value", 0);
  await expect(main.locator('input[type="radio"]')).toHaveCount(0);
  await expect(name).toBeHidden();
  await expect(page.locator("[data-certificate-preview], [data-certificate-print]")).toHaveCount(0);
  await checkStorage(page, previous);
  await checkWidth(page, width);
  await links.first().click();

  for (const [index, lesson] of lessons.entries()) {
    await page.waitForURL(url => url.pathname === lessonPath(course, lesson));
    await expect(main.locator("h1")).toHaveText(lesson.title);
    await expect(main.locator("h1")).toBeInViewport();
    const nav = main.getByRole("navigation", { name: "Aulas do workshop" });
    await expect(nav.locator('[aria-current="page"]')).toContainText(lesson.title);
    const numbersFit = await nav.locator("a span").evaluateAll(nodes => nodes.every(node =>
      node.getBoundingClientRect().height <= Math.ceil(parseFloat(getComputedStyle(node).lineHeight))));
    assert.ok(numbersFit, "Número da aula quebrado no roteiro");
    await expect(progress).toHaveJSProperty("value", index);
    await expect(name).toBeHidden();
    if (course === coverCourse && index === 3) {
      assert.equal(lesson.slug, "gabarito-e-viradas");
      await checkSimulator(page, width);
    }
    const confirmation = main.getByRole("checkbox");
    const options = main.getByRole("radio");
    const check = main.getByRole("button", { name: "Conferir resposta", exact: true });
    const feedback = main.locator('div[role="status"]');
    await expect(confirmation).toHaveCount(1);
    await expect(options).toHaveCount(3);
    await confirmation.check();
    if (index === 0) {
      await options.nth((lesson.correctIndex + 1) % lesson.answers.length).check();
      await check.click();
      await expect(feedback).toContainText(lesson.explanation);
      await expect(progress).toHaveJSProperty("value", 0);
      await expect(check).toBeVisible();
      await checkStorage(page, previous);
    }
    await options.nth(lesson.correctIndex).check();
    await check.click();
    await expect(feedback).toContainText(lesson.explanation);
    await expect(progress).toHaveJSProperty("value", index + 1);
    await checkWidth(page, width);
    await expect(name).toBeHidden();
    if (index + 1 < lessons.length) {
      const next = main.getByRole("link", { name: "Próxima aula", exact: true });
      await expect(next).toHaveAttribute("href", lessonPath(course, lessons[index + 1]));
      await next.click();
    }
  }

  const certificate = main.getByRole("link", { name: /^Gerar meu certificado de participação/ });
  await expect(certificate).toHaveAttribute("href", route + "#certificate-heading");
  await certificate.click();
  await page.waitForURL(url => url.pathname === route && url.hash === "#certificate-heading");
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

  // Favoritos antigos apontavam para âncoras no índice do curso.
  const legacy = lessons[3];
  await page.goto("/blog/");
  await page.goto(route + "#" + legacy.slug);
  await page.waitForURL(url => url.pathname === lessonPath(course, legacy));
  await expect(main.locator("h1")).toHaveText(legacy.title);
  await expect(progress).toHaveJSProperty("value", lessons.length);
  await page.reload();
  await expect(main.getByRole("radio").nth(legacy.correctIndex)).toBeChecked();
  await expect(name).toBeHidden();
}

async function createContext(browser, baseURL, width, javaScriptEnabled) {
  const mobile = width === 390;
  const context = await browser.newContext({
    baseURL, javaScriptEnabled, viewport: { width, height: mobile ? 844 : 960 }, locale: "pt-BR",
    reducedMotion: "reduce", isMobile: mobile, hasTouch: mobile, serviceWorkers: "block",
  });
  await context.route("**/*", route => new URL(route.request().url()).origin === baseURL
    ? route.continue() : route.abort("blockedbyclient"));
  return context;
}

async function checkWithoutScripts(browser, baseURL, width) {
  const context = await createContext(browser, baseURL, width, false);
  try {
    const page = await context.newPage();
    const main = page.locator("main");
    for (const course of [pdfCourse, coverCourse]) {
      const lesson = course.lessons[3];
      await page.goto(course.route);
      await main.locator('ol a[href="' + lessonPath(course, lesson) + '"]').click();
      await expect(main.locator("h1")).toHaveText(lesson.title);
      await expect(main.getByText(lesson.summary, { exact: true })).toBeVisible();
      for (const step of lesson.steps) {
        await expect(main.getByText(step.text, { exact: true })).toBeVisible();
      }
      await expect(main.getByText(lesson.exercise, { exact: true })).toBeVisible();
      await expect(main.locator('form button[type="submit"]')).toBeHidden();
      await expect(main.locator('a[href="/blog/' + lesson.postSlug + '/"]')).toBeVisible();
      for (const neighbor of [course.lessons[2], course.lessons[4]]) {
        await expect(main.locator('a[href="' + lessonPath(course, neighbor) + '"]').first()).toBeVisible();
      }
      await checkWidth(page, width);
    }
  } finally {
    await context.close();
  }
}

async function checkTemporaryProgress(browser, baseURL) {
  const context = await createContext(browser, baseURL, 320, true);
  try {
    await context.addInitScript(() => {
      Object.defineProperty(window, "localStorage", {
        get() { throw new DOMException("Armazenamento indisponível", "SecurityError"); },
      });
    });
    const page = await context.newPage();
    const [first, second] = coverCourse.lessons;
    const main = page.locator("main");
    await page.goto(lessonPath(coverCourse, first));
    await expect(main.getByText(/O armazenamento está indisponível/)).toBeVisible();
    await main.getByRole("checkbox").check();
    await main.getByRole("radio").nth(first.correctIndex).check();
    await main.getByRole("button", { name: "Conferir resposta" }).click();
    await main.getByRole("link", { name: "Próxima aula", exact: true }).click();
    await expect(main.locator("h1")).toHaveText(second.title);
    await expect(main.locator("progress")).toHaveJSProperty("value", 1);
    await checkWidth(page, 320);
    await main.getByRole("link", { name: "Aula anterior", exact: true }).click();
    await expect(main.locator("h1")).toHaveText(first.title);
    await expect(main.getByRole("radio").nth(first.correctIndex)).toBeChecked();
    await page.reload();
    await expect(main.getByText(/O armazenamento está indisponível/)).toBeVisible();
    await expect(main.locator("progress")).toHaveJSProperty("value", 0);
    console.log("Workshops CMYK 320px OK · armazenamento bloqueado, ida e volta entre aulas, recarga");
  } finally {
    await context.close();
  }
}

async function runViewport(browser, baseURL, width) {
  const context = await createContext(browser, baseURL, width, true);
  const failures = [];
  try {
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
    const [first, second] = width === 390 ? [pdfCourse, coverCourse] : [coverCourse, pdfCourse];
    await completeWorkshop(page, width, first, []);
    await completeWorkshop(page, width, second, [first]);
    await page.goto(first.route);
    await expect(page.locator("main progress")).toHaveJSProperty("value", first.lessons.length);
    await expect(page.getByLabel("Nome no certificado")).toHaveValue("");
    await expect(page.locator("[data-certificate-preview], [data-certificate-print]")).toHaveCount(0);
    assert.deepEqual(failures, []);
    await checkWithoutScripts(browser, baseURL, width);
    console.log("Workshops CMYK " + width + "px OK · 16 rotas, leitura sem JS, âncoras, simulador, progresso separado e certificados de uma página");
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
    await checkTemporaryProgress(browser, origin);
    for (const width of [390, 1440]) await runViewport(browser, origin, width);
  } finally {
    await browser?.close();
    server.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
