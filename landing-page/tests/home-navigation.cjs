const { expect } = require('@playwright/test');

async function checkMode(browser, base, mode) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  try {
    await context.addInitScript(() => localStorage.setItem('hasSeenImmersiveModal', 'true'));
    const page = await context.newPage();
    page.setDefaultNavigationTimeout(120000);
    let servedMode = false;
    // A client transition consumes the exported JSON. Supply the other supported
    // theme through the same props boundary, leaving the HTML and files on disk intact.
    await page.route('**/_next/data/**/index.json*', async route => {
      // Production prefetch also probes this URL with HEAD, which has no body.
      if (route.request().method() !== 'GET') return route.continue();
      const response = await route.fetch();
      expect(response.status(), route.request().url()).toBe(200);
      const data = await response.json();
      servedMode = true;
      if (data.pageProps.layoutMode === mode) return route.fulfill({ response });
      await route.fulfill({ response, json: { ...data, pageProps: { ...data.pageProps, layoutMode: mode } } });
    });
    await page.goto(`${base}/apps/modelagem/`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('link', { name: 'Voltar à escola' }).click();
    const visible = async id => {
      await expect(page).toHaveURL(new RegExp('#' + id + '$'));
      await expect(page.locator('#' + id)).toBeInViewport({ timeout: 12000 });
    };
    // The sections above Apps change its position when their JS chunks arrive.
    await expect(page.locator('#panorama, #planos, #contato')).toHaveCount(3, { timeout: 20000 });
    await visible('apps');
    expect(servedMode).toBe(true);
    if (mode === 'horizontal') await expect(page.locator('#intro').locator('..')).toHaveAttribute('inert', '');
    await page.locator('nav a[href="#intro"]:visible').first().click();
    await visible('intro');
    await page.getByRole('button', { name: 'Conheça o Manual' }).click();
    await visible('inicio');
    await page.locator('#inicio a[href="/#planos"]').click();
    await visible('planos');
    await page.goBack();
    await visible('inicio');
    await page.goForward();
    await visible('planos');
    if (mode === 'horizontal') {
      await page.keyboard.press('ArrowRight');
      await visible('contato');
      await page.keyboard.press('ArrowLeft');
      await visible('planos');
    }
  } finally {
    await context.close();
  }
}

module.exports = async function checkHomeNavigation(browser, base) {
  for (const mode of ['vertical', 'horizontal']) {
    await checkMode(browser, base, mode);
    console.log('OK navegação, hash e histórico no modo', mode);
  }
};
