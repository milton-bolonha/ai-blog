// Após o build integrado, execute node landing-page/tests/cmyk-buy.cjs.
const path = require("node:path");
const { once } = require("node:events");
const { chromium, expect } = require("@playwright/test");
const { createExportServer } = require("../../.workspace/scripts/serve-export.cjs");
const { brandPhone, siteUrl } = require("../../content/settings/business.json");

const book = "arte-final-para-designers";

async function checkWhatsAppHeading(page) {
  const heading = page.getByRole("heading", { name: "Atendimento pelo WhatsApp" });
  await expect(heading).toBeVisible();
  const aligned = await heading.evaluate(async element => {
    await document.fonts.ready;
    const icon = element.querySelector("svg").getBoundingClientRect();
    const text = document.createRange();
    text.selectNodeContents(element.querySelector("span > span"));
    const lines = text.getClientRects();
    const bounds = element.getBoundingClientRect();
    return lines.length === 1 && icon.width > 0 && icon.left >= bounds.left - 1 &&
      icon.right <= lines[0].left && lines[0].right <= bounds.right + 1 &&
      Math.abs(icon.top + icon.height / 2 - lines[0].top - lines[0].height / 2) < 4;
  });
  expect(aligned, "Ícone e título do WhatsApp na mesma linha, sem corte").toBe(true);
}

async function shop(browser, base, width) {
  const mobile = width === 390;
  const context = await browser.newContext({
    viewport: { width, height: mobile ? 844 : 900 },
    locale: "pt-BR", isMobile: mobile, hasTouch: mobile, serviceWorkers: "block",
  });
  const messages = [];
  const posts = [];
  const errors = [];
  try {
    // Intercepta inclusive a nova aba do WhatsApp antes de qualquer saída de rede.
    await context.route("**/*", route => {
      const request = route.request();
      const url = new URL(request.url());
      if (url.origin === "https://wa.me" && request.isNavigationRequest()) {
        messages.push({ path: url.pathname, text: url.searchParams.get("text") });
        return route.fulfill({ contentType: "text/html", body: "<p>Simulação</p>" });
      }
      if (url.origin !== base) return route.abort();
      if (["GET", "HEAD"].includes(request.method())) return route.continue();
      if (request.method() !== "POST") return route.abort();
      posts.push({ path: url.pathname, data: request.postDataJSON() });
      return route.fulfill({ status: posts.length === 1 ? 503 : 200, json: { ok: posts.length > 1 } });
    });
    await context.addInitScript(() => {
      localStorage.setItem("hasSeenImmersiveModal", "true");
      if (!Object.hasOwn(document, "modelContext")) Object.defineProperty(document, "modelContext", { configurable: true, value: undefined });
    });
    const page = await context.newPage();
    page.setDefaultTimeout(20000);
    page.on("pageerror", error => errors.push(error.message));
    const visit = async route => {
      const response = await page.goto(base + route);
      expect(response.status()).toBe(200);
    };
    const checkPage = async () => {
      await expect(page.locator("main")).toHaveCount(1);
      await expect(page.locator("h1")).toHaveCount(1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    };
    await visit("/#contato");
    await checkWhatsAppHeading(page);
    if (mobile) {
      await page.setViewportSize({ width: 320, height: 640 });
      await checkWhatsAppHeading(page);
      await page.setViewportSize({ width, height: 844 });
    }
    await visit("/blog/calcular-lombada-de-livro/");
    const app = page.locator('a[href$="/apps/livro/"]').first();
    const href = new URL(await app.getAttribute("href"), base);
    expect(href.pathname).toBe("/apps/livro/");
    expect([base, siteUrl]).toContain(href.origin);
    if (href.origin === base && await app.getAttribute("target") !== "_blank") await app.click();
    else await visit(href.pathname);
    await expect(page).toHaveURL(base + "/apps/livro/");
    await checkPage();
    await page.getByLabel("Tipo de encadernação").selectOption("capa-comum");
    await page.getByLabel("Número de páginas").fill("300");
    await page.getByRole("button", { name: "Calcular Medidas" }).click();
    await expect(page.getByRole("row").filter({ hasText: "Lombada (Spine)" })).toContainText("17.16");
    await page.getByRole("link", { name: "Consultar o manual" }).click();
    await expect(page).toHaveURL(base + "/catalogo/" + book + "/");
    await checkPage();
    await page.locator('a[href="/catalogo/kit-premium/"]').first().click();
    await expect(page).toHaveURL(base + "/catalogo/kit-premium/");
    await page.locator('a[href="/contato/?produto=kit-premium"]').first().click();

    const subject = page.locator("#produto");
    const message = page.locator("#whatsapp-message");
    const checkProduct = async (slug, title) => {
      await expect(page).toHaveURL(base + "/contato/?produto=" + slug);
      await expect(subject).toHaveValue(slug);
      await expect(message).toHaveValue(new RegExp(title));
      await checkPage();
    };
    async function simulateWhatsApp() {
      const text = await message.inputValue();
      const open = context.waitForEvent("page");
      await page.getByRole("button", { name: "Continuar no WhatsApp" }).click();
      const tab = await open;
      await tab.waitForLoadState();
      await tab.close();
      expect(messages.at(-1)).toEqual({ path: "/" + brandPhone.replace(/\D/g, ""), text });
    }

    await checkProduct("kit-premium", "Kit Premium");
    await checkWhatsAppHeading(page);
    const draft = (await message.inputValue()) + " Quero conferir os moldes.";
    await message.fill(draft);
    await subject.selectOption("kit-completo");
    await checkProduct("kit-completo", "Kit Completo");
    expect(await message.inputValue()).not.toContain("conferir os moldes");
    await subject.selectOption("kit-premium");
    await expect(message).toHaveValue(draft);
    await simulateWhatsApp();
    await page.getByRole("button", { name: "Abrir e-mail" }).click();
    const mail = page.locator('#contato a[href^="mailto:"]').first();
    expect(new URL(await mail.getAttribute("href")).searchParams.get("body")).toBe(draft);
    await page.getByRole("button", { name: "Abrir formulário de contato" }).click();
    await expect(page.locator("#message")).toHaveValue(draft);
    await page.locator("#name").fill("Leitora de teste");
    await page.locator("#email").fill("leitura@example.invalid");
    const send = page.getByRole("button", { name: "Enviar mensagem" });
    const trap = page.locator('#contato input[name="bot-field"]');
    await expect(trap).toHaveAttribute("tabindex", "-1");
    await expect(trap).toBeHidden();
    await trap.evaluate(node => { node.value = "preenchido"; });
    await send.click();
    await expect(page.getByText("Falha no envio.", { exact: false })).toBeFocused();
    expect(posts).toHaveLength(0);
    await trap.evaluate(node => { node.value = ""; });
    await page.locator("#name").fill("Leitora");
    await send.click();
    await expect(page.getByText("Falha no envio.", { exact: false })).toBeFocused();
    expect(posts).toHaveLength(1);
    await expect(page.locator("#message")).toHaveValue(draft);
    await send.click();
    await expect(page.locator("#contato")).toContainText("Mensagem enviada.");
    await expect(page.locator("#message")).toHaveValue("");
    expect(posts).toHaveLength(2);
    expect(posts[0].data.message).toBe(draft);

    await visit("/catalogo/");
    await checkPage();
    if (mobile) {
      const trigger = page.getByRole("button", { name: "Abrir Menu" });
      await trigger.focus();
      await page.keyboard.press("Enter");
      await expect(page.getByRole("button", { name: "Fechar Menu" })).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(trigger).toBeFocused();
    }
    await page.locator('a[href="/contato/?produto=kit-completo"]').first().click();
    await checkProduct("kit-completo", "Kit Completo");
    await simulateWhatsApp();
    await visit("/catalogo/" + book + "/");
    await page.locator('a[href="/contato/?produto=' + book + '"]:visible').last().click();
    await checkProduct(book, "Arte-Final para Designers");
    await simulateWhatsApp();
    expect(messages).toHaveLength(3);

    // Sem uma API nativa, a compra acima segue o fluxo normal. O registro aqui é local.
    await page.addInitScript(() => {
      Object.defineProperty(document, "modelContext", {
        configurable: true,
        value: { registerTool(tool, { signal }) { window.catalogQuery = { tool, signal }; } },
      });
    });
    // Adiciona o stub apenas no novo documento.
    await visit("/catalogo/");
    await page.waitForFunction(() => window.catalogQuery?.tool.name === "consultar_catalogo");
    const result = await page.evaluate(async () => {
      const { tool } = window.catalogQuery;
      const all = await tool.execute({});
      const kits = await tool.execute({ categoria: "kits" });
      const invalid = await Promise.all([null, [], { categoria: "nao-existe" }, { email: "x" }].map(async input => {
        try { await tool.execute(input); return false; } catch { return true; }
      }));
      return { all: all.itens, kits: kits.itens, invalid, readOnly: tool.annotations.readOnlyHint };
    });
    expect(result.readOnly).toBe(true);
    expect(result.all).toHaveLength(await page.locator("#catalogo-resultados h3").count());
    expect(result.kits.map(item => item.titulo).sort()).toEqual(["Empresarial", "Kit Completo", "Kit Premium"]);
    expect(result.invalid.every(Boolean)).toBe(true);
    expect(result.all.every(item => item.ficha.startsWith(siteUrl + "/catalogo/"))).toBe(true);
    expect(posts).toHaveLength(2);
    await page.locator('a[href="/catalogo/kit-premium/"]').first().click();
    await expect(page).toHaveURL(base + "/catalogo/kit-premium/");
    await page.waitForFunction(() => !window.catalogQuery || window.catalogQuery.signal.aborted);
    expect(errors).toEqual([]);
    console.log(width + " px · lombada, manual, kits, WhatsApp e formulário simulados, teclado e WebMCP OK");
  } finally {
    await context.close();
  }
}

(async () => {
  const root = path.resolve(__dirname, "../../.build/cmyk/landing-page/out");
  const server = createExportServer(root);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  let browser;
  try {
    browser = await chromium.launch({ headless: true, channel: process.env.PLAYWRIGHT_CHANNEL || "chrome" });
    for (const width of [390, 1440]) await shop(browser, "http://127.0.0.1:" + server.address().port, width);
  } finally {
    await browser?.close();
    server.close();
    server.closeAllConnections();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
