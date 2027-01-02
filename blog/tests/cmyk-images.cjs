// Testa o export real. Nenhum contato externo ou compartilhamento sai do navegador.
const assert = require("node:assert/strict");
const { once } = require("node:events");
const { createRequire } = require("node:module");
const path = require("node:path");
const fs = require("node:fs");
const { unzipSync, strFromU8 } = require("fflate");
const { createExportServer } = require("../../.workspace/scripts/serve-export.cjs");
const { chromium, expect } = createRequire(require.resolve("../../landing-page/package.json"))("@playwright/test");
const root = path.resolve(__dirname, "../../.build/cmyk/landing-page/out");
const folder = path.resolve(root, "../../../evidencias-cmyk");
const slug = "o-que-e-arte-final";
const post = "/blog/" + slug + "/";
const story = require(path.join(root, "blog/amp", slug + ".stories.json"));
const controls = { Carrossel: 1350, Quadrado: 1080, Story: 1920, Resumo: 1350 };

function size(data, height) {
  const image = Buffer.from(data);
  assert.equal(image.toString("ascii", 1, 4), "PNG");
  assert.equal(image.readUInt32BE(16), 1080);
  assert.equal(image.readUInt32BE(20), height);
}

async function download(page, button) {
  const [file] = await Promise.all([page.waitForEvent("download"), button.click()]);
  return fs.readFileSync(await file.path());
}

async function check(browser, baseURL, width) {
  const context = await browser.newContext({ baseURL, viewport: { width, height: 860 }, serviceWorkers: "block" });
  await context.route("**/*", route => new URL(route.request().url()).origin === baseURL ? route.continue() : route.abort());
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.addInitScript(supported => {
    Object.defineProperty(navigator, "canShare", { value: ({ files }) => supported && files.length > 0 });
    Object.defineProperty(navigator, "share", { value: async ({ files }) => { window.received = files.map(f => f.name); } });
  }, width === 390);
  await page.goto(post);
  await expect(page.getByRole("button", { name: "Imagens para redes" })).toHaveCount(0);
  await page.locator(".story-link").click();
  const reader = page.getByRole("dialog", { name: "Leitor de stories" });
  await reader.getByRole("button", { name: "Próxima tela", exact: true }).click();
  await expect(reader.getByRole("button", { name: "Compartilhar imagens do story" })).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(reader).toHaveCount(0);

  // A sessão da equipe e a reescrita de SPA da Netlify existem só neste contexto de teste.
  await page.route(baseURL + "/api/me", route => route.fulfill({
    json: { role: "manager", name: "Equipe", id: "test", csrf: "local-test" }
  }));
  await page.route(baseURL + "/dashboard/redes**", route => route.fulfill({
    path: path.join(root, "dashboard/index.html"), contentType: "text/html"
  }));
  await page.goto("/dashboard/redes");
  await page.getByRole("searchbox", { name: "Buscar artigo" }).fill("arte finalista");
  await page.locator('a[href="/dashboard/redes/' + slug + '"]').click();
  const editor = page.getByRole("region", { name: "Imagens para redes" });
  const button = name => editor.getByRole("button", { name, exact: true });
  const single = editor.getByRole("link", { name: "Baixar imagem PNG" });
  await expect(editor).toBeVisible();
  for (const [name, height] of Object.entries(controls)) {
    await button(name).click();
    await expect(single).toBeVisible();
    const image = await download(page, single);
    size(image, height);
    if (width === 1440) fs.writeFileSync(path.join(folder, name + ".png"), image);
    if (name === "Carrossel") {
      await button("Próxima imagem").click();
      await expect(single).toHaveAttribute("download", /02\.png$/);
      const files = unzipSync(await download(page, button("Baixar todas em ZIP")));
      assert.equal(Object.keys(files).length, story.pages.length + 1);
      assert.ok(strFromU8(files["legenda.txt"]).includes(post));
      for (const key of Object.keys(files)) if (key.endsWith(".png")) size(files[key], height);
      if (width === 390) {
        await button("Compartilhar todas").click();
        const sent = await page.evaluate(() => window.received);
        assert.equal(sent.length, story.pages.length);
        assert.ok(sent[1].endsWith("02.png"));
      } else await expect(button("Compartilhar imagem")).toHaveCount(0);
      await expect(editor.locator("img")).toBeVisible();
      await page.screenshot({ path: path.join(folder, "imagens-" + width + ".png") });
    }
    assert.equal(await editor.evaluate(el => el.scrollWidth <= el.clientWidth + 1), true);
  }
  // A foto do primeiro artigo redirecionava da porta 3001 para a 3000.
  // Mesmo sem essa foto, o desenho CMYK local precisa continuar exportável.
  await page.route(baseURL + "/box-1.jpg", route => route.fulfill({
    status: 307, headers: { Location: "http://127.0.0.1:1/box-1.jpg" }
  }));
  await button("Story").click();
  await expect(single).toHaveAttribute("download", /story-01\.png$/);
  size(await download(page, single), 1920);
  await page.getByRole("link", { name: "Todos os artigos" }).click();
  await expect(page.getByRole("searchbox", { name: "Buscar artigo" })).toBeVisible();
  assert.deepEqual(errors, []);
  await context.close();
  console.log(width + "px · artigo e Story sem editor. No CRM, quatro formatos, ZIP, legenda e compartilhamento OK");
}

async function main() {
  fs.mkdirSync(folder, { recursive: true });
  const server = createExportServer(root);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  let browser;
  try {
    browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || "chrome", headless: true });
    for (const width of [390, 1440]) await check(browser, "http://127.0.0.1:" + server.address().port, width);
  } finally {
    await browser?.close();
    server.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
