// After npm run build:landing: node landing-page/tests/graphic-apps.cjs
const { chromium, expect } = require('@playwright/test');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { createExportServer } = require('../../.workspace/scripts/serve-export.cjs');

(async () => {
  const root = path.resolve(process.env.APP_EXPORT_DIR || path.join(__dirname, '../../.build/cmyk/landing-page/out'));
  const server = createExportServer(root);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({ headless: true, channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome' });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const base = process.env.APP_BASE_URL || `http://127.0.0.1:${server.address().port}`;
  page.setDefaultNavigationTimeout(60000);
  await page.context().route('**/*', route => {
    const request = route.request();
    const local = new URL(request.url()).origin === new URL(base).origin;
    return local && ['GET', 'HEAD'].includes(request.method()) ? route.continue() : route.abort();
  });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const slugs = ['imposicao', 'op', 'modelagem', 'preflight', 'livro'];
  try {
    for (const slug of slugs) {
      const response = await page.goto(`${base}/apps/${slug}/`, { waitUntil: 'load' });
      expect(response.status()).toBe(200);
      await expect(page.locator('h1.app-page-title')).toBeVisible();
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.getByRole('link', { name: 'Voltar à escola' })).toBeVisible();
      const help = page.getByRole('navigation', { name: 'Leituras para este exercício' });
      await expect(help.locator('a[href^="/blog/"]').first()).toBeVisible();
      if (slug === 'preflight') await expect(help.locator('a[href="/blog/workshop/"]')).toBeVisible();
      expect(await page.locator('a[href^="/apps/"]').count()).toBe(0);
      expect(await page.getByTitle('Início / Onboarding').count()).toBe(0);
      await page.screenshot({ path: path.join(os.tmpdir(), `graphic-${slug}-desktop.png`) });
      console.log(`OK /apps/${slug}/`);
    }

    await page.getByRole('button', { name: 'Calcular Medidas' }).click();
    await expect(page.getByRole('row').filter({ hasText: 'Lombada (Spine)' })).toContainText('17.16');
    const downloadButton = page.getByRole('button', { name: 'Baixar Blueprint (PDF)' });
    const pageCount = page.getByRole('spinbutton');
    await pageCount.fill('0');
    await page.getByRole('button', { name: 'Calcular Medidas' }).click();
    await expect(page.getByText('Informe um número inteiro de pelo menos 24 páginas.')).toBeVisible();
    await expect(downloadButton).toHaveCount(0);
    await pageCount.fill('600');
    await expect(downloadButton).toHaveCount(0);
    await page.getByRole('button', { name: 'Calcular Medidas' }).click();
    await expect(page.getByRole('row').filter({ hasText: 'Lombada (Spine)' })).toContainText('34.32');
    // The document exporter must also work when third-party hosts are unavailable.
    await page.route('**/*', route => new URL(route.request().url()).origin === new URL(base).origin
      ? route.continue() : route.abort());
    const downloadPromise = page.waitForEvent('download');
    await downloadButton.click();
    const pdf = await downloadPromise;
    expect(pdf.suggestedFilename()).toBe('blueprint-livro-600p.pdf');
    const bytes = await fs.readFile(await pdf.path());
    expect(bytes.subarray(0, 4).toString()).toBe('%PDF');
    expect(bytes.toString('latin1')).toContain('34.32 x');
    await page.unroute('**/*');
    console.log('OK medidas e exportação PDF');

    await page.goto(`${base}/apps/modelagem/`);
    await page.locator('input[type="number"]').first().fill('120');
    const jsonPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Exportar JSON' }).click();
    const json = JSON.parse(await fs.readFile(await (await jsonPromise).path(), 'utf8'));
    expect(json.width).toBe(120);
    console.log('OK modelagem e exportação JSON');

    await page.goto(`${base}/apps/imposicao/`);
    await page.getByRole('button', { name: /Fração F4/ }).click();
    await page.getByRole('button', { name: 'F8', exact: true }).click();
    await expect(page.getByRole('button', { name: /Fração F8/ })).toBeVisible();
    await page.getByRole('button', { name: 'Ajustes técnicos', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Ajustes Técnicos' })).toBeVisible();
    console.log('OK imposição e ajustes');

    await page.goto(`${base}/apps/preflight/`);
    await page.locator('input[type="file"]').setInputFiles({ name: 'exemplo.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\n%%EOF') });
    await expect(page.getByRole('button', { name: /Riscos/ })).toBeVisible({ timeout: 10000 });
    console.log('OK demonstração de preflight');

    for (const slug of slugs) {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(`${base}/apps/${slug}/`, { waitUntil: 'load' });
      await expect(page.locator('h1.app-page-title')).toBeVisible();
      await expect(page.locator('h1')).toHaveCount(1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      if (slug === 'imposicao') {
        const button = page.getByRole('button', { name: /Fração F4/ });
        await button.click();
        await page.getByRole('button', { name: 'F8', exact: true }).click();
        await expect(page.getByRole('button', { name: /Fração F8/ })).toBeVisible();
      }
      if (slug === 'modelagem') {
        const fields = page.locator('.app-toolbar input[type="number"]');
        for (let i = 0; i < await fields.count(); i++) await expect(fields.nth(i)).toBeVisible();
        await expect(page.locator('.app-toolbar select')).toBeVisible();
      }
      if (slug === 'op') {
        await page.getByRole('button', { name: /Entregue/ }).click();
        await expect(page.getByRole('button', { name: /Entregue/ })).toHaveAttribute('aria-pressed', 'true');
      }
      await page.screenshot({ path: path.join(os.tmpdir(), `graphic-${slug}-mobile.png`) });
    }
    console.log('OK rotas em viewport mobile');
    await page.goto(`${base}/`, { waitUntil: 'domcontentloaded' });
    for (const slug of ['op', 'modelagem', 'livro']) {
      await expect(page.locator('#apps a[href="/apps/' + slug + '/"]')).toHaveCount(1);
    }
    await expect(page.locator('#apps a[href^="/apps/"]')).toHaveCount(3);
    await expect(page.locator('#apps a[href="/contato/?produto=kit-premium"]')).toHaveCount(2);
    expect(errors).toEqual([]);
    console.log('OK links da landing e ausência de erros JavaScript');
    await require('./home-navigation.cjs')(browser, base);
  } finally {
    await browser.close();
    server.close();
  }
})().catch((error) => { console.error(error); process.exitCode = 1; });
