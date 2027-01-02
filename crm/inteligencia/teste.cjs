const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const { createRequire } = require('node:module')
const { chromium, expect } = createRequire(require.resolve('../../landing-page/package.json'))('@playwright/test')
const { start, localNavigation } = require('./atalhos.cjs')
const { segments, profiles } = require('../../content/settings/marketResearch.json')

async function main() {
  const navigation = (headers = {}, remoteAddress = '::1') => localNavigation({
    method: 'GET', socket: { remoteAddress }, headers: { host: 'localhost:3000', ...headers }
  })
  assert.ok(navigation({ 'sec-fetch-mode': 'navigate', 'sec-fetch-dest': 'document' }))
  assert.ok(navigation({ host: '127.0.0.1:3000', 'x-forwarded-for': '127.0.0.1' }, '::ffff:127.0.0.1'))
  assert.ok(!navigation({}, '192.0.2.1'))
  for (const headers of [
    { host: 'example.org:3000' }, { 'x-forwarded-host': 'example.org' },
    { 'x-forwarded-for': '192.0.2.1, ::1' }, { origin: 'https://example.org' },
    { 'sec-fetch-mode': 'cors' }, { 'sec-fetch-dest': 'iframe' }
  ]) assert.ok(!navigation(headers))
  const output = path.resolve(__dirname,'../../.build/evidencias-cmyk')
  fs.mkdirSync(output, { recursive: true })
  const folder = fs.mkdtempDisposableSync(path.join(output, 'pesquisa-'))
  const { readReferences } = require('./referencias.ts')
  const calls = []
  const collector = async (term, site, market) => {
    calls.push(term)
    if (term === 'sem resposta') throw Error('unavailable')
    return readReferences({ mode: 'pesquisa', site, market, started: new Date().toISOString(),
      source: 'publico', archive: { term }, matches: [{ title: 'Gráfica com entrega rápida', fonte: 'meta' }],
      other: [] }, site, market)
  }
  const { server, link } = await start(0, { historyRoot: folder.path, collector })
  const origin = new URL(link).origin
  let browser
  try {
    const endpoint = origin + '/api/inteligencia'
    assert.equal((await fetch(endpoint)).status, 401)
    assert.equal((await fetch(endpoint + '/anuncios')).status, 401)
    assert.equal((await fetch(endpoint + '/anuncios', { method: 'POST', headers: { Origin: origin } })).status, 401)
    assert.equal((await fetch(endpoint + '/anuncios', { method: 'POST', headers: { Origin: 'https://example.org' } })).status, 403)
    assert.equal((await fetch(endpoint, { method: 'POST' })).status, 403)
    assert.equal((await fetch(origin + '/content/settings/marketResearch.json')).status, 404)
    const script = await (await fetch(origin + '/centro.js')).text()
    for (const item of segments) assert.ok(!script.includes(item.question))
    browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome' })
    for (const width of [320,390,1440]) {
      const context = await browser.newContext({ viewport: { width, height: 920 }, serviceWorkers: 'block' })
      await context.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort())
      const page = await context.newPage()
      const errors = []
      page.on('pageerror', e => errors.push(e.message))
      const fits = async () => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      await page.goto(origin)
      await expect(page.getByRole('alert')).toBeVisible()
      await page.goto(origin + '/dashboard/ads')
      await expect(page.getByRole('alert')).toBeVisible()
      await expect(page.locator('canvas')).toHaveCount(0)
      await page.goto(link)
      await expect(page.getByRole('heading', { name: 'Meu dia' })).toBeVisible()
      if (width < 801) await page.getByRole('button', { name: 'Menu principal' }).click()
      await page.getByRole('button', { name: 'Centro de Inteligência', exact: true }).click()
      await page.reload()
      const list = page.getByRole('group', { name: 'Escolha um segmento' })
      await expect(list.getByRole('button')).toHaveCount(segments.length)
      await expect(page).toHaveURL(origin + '/dashboard/inteligencia')
      await fits()
      await page.screenshot({path: path.join(output, 'centro-' + width + '.png'), fullPage: true})
      for (const segment of segments) {
        await list.getByRole('button', { name: new RegExp(segment.name) }).click()
        const detail = page.getByRole('article')
        await expect(detail).toContainText(segment.question)
        await expect(detail).toContainText(segment.offer)
        await expect(detail).toContainText(segment.buyer)
        await fits()
      }
      const query = page.getByRole('searchbox')
      await query.fill('graficas')
      await expect(list.getByRole('button').first()).toBeVisible()
      await query.fill('xyz123456789')
      await expect(page.getByRole('status')).toContainText('Nenhum resultado')
      await page.getByRole('button', { name: /Empresas/ }).click()
      await expect(page.getByRole('article')).toHaveCount(profiles.length)
      await fits()
      await page.getByRole('button', { name: /Equipamentos/ }).click()
      await expect(page.getByRole('article')).toHaveCount(profiles.filter(p=>p.model).length)
      await fits()

      await page.getByRole('button', { name: /Segmentos/ }).click()
      await list.getByRole('button').nth(1).click()
      await page.getByRole('link', { name: /Criar anúncio/ }).click()
      await expect(page).toHaveURL(origin + '/dashboard/ads')
      await expect(page.getByRole('combobox')).toHaveValue(segments[1].name)
      const canvas = page.locator('canvas')
      const save = page.getByRole('button', { name: 'Baixar PNG' })
      for (const item of segments) {
        await page.getByRole('combobox').selectOption(item.name)
        await expect(canvas).toBeVisible()
        for (const variant of item.creative.variants) {
          await page.getByRole('button', { name: new RegExp('· ' + variant.angle) }).click()
          await expect(page.getByLabel('Título', { exact: true })).toHaveValue(variant.headline)
          for (const [kind, height] of [['Quadrado',1080],['Story',1920],['Feed',1350]]) {
            await page.getByRole('button', { name: kind, exact: true }).click()
            await expect(canvas).toHaveAttribute('height',String(height))
            await expect(save).toBeEnabled()
            await expect(page.getByText(/Ilustração alternativa/)).toHaveCount(0)
          }
        }
        await fits()
      }
      await page.getByRole('combobox').selectOption(segments[0].name)
      await expect(canvas).toBeVisible()
      await page.screenshot({ path:path.join(output, 'ads-ads-' + width + '.png'), fullPage:true })
      const headline = page.getByLabel('Título', { exact:true })
      await headline.fill('')
      await expect(save).toBeDisabled()
      await headline.fill('Seu arquivo está pronto?')
      for (const button of [save, page.getByRole('button', { name:'Baixar legenda' })]) {
        const [download] = await Promise.all([page.waitForEvent('download'), button.click()])
        const bytes = fs.readFileSync(await download.path())
        if (button === save) {
          assert.equal(bytes.readUInt32BE(16), 1080)
          assert.equal(bytes.readUInt32BE(20), 1350)
        } else {
          assert.match(bytes.toString(), /Seu arquivo está pronto\?/)
          assert.ok(bytes.toString().includes(segments[0].creative.path + '?utm_source=social&utm_medium=paid_social'))
        }
      }
      await page.getByRole('button', { name:'Pesquisar anúncios' }).click()
      const find = page.getByLabel('O que você quer pesquisar?')
      const submit = page.getByRole('button', { name:'Pesquisar', exact:true })
      await expect(page.locator('input[type=file]')).toHaveCount(0)
      await find.fill('impressão de adesivos')
      await submit.click()
      const generate = page.getByRole('button', { name:'Gerar meu anúncio' }).first()
      await expect(generate).toBeVisible()
      await fits()
      await find.fill('sem resposta')
      await submit.click()
      await expect(page.getByRole('alert')).toContainText('fonte de anúncios')
      await expect(page.getByText(/Mostrando a pesquisa salva de “impressão de adesivos”/)).toBeVisible()
      await generate.click()
      await expect(headline).not.toHaveValue('Gráfica com entrega rápida')
      await expect(page.getByRole('button', { name: /Sugestão ·/ })).toHaveAttribute('aria-pressed', 'true')
      await expect(save).toBeEnabled()
      await headline.fill('Uma oferta personalizada')
      await page.getByRole('button', { name:'Pesquisar anúncios' }).click()
      await page.getByRole('button', { name:'Meu anúncio', exact:true }).click()
      await expect(headline).toHaveValue('Uma oferta personalizada')
      await fits()
      console.log(width + ' px · Ads → Ads, 36 combinações, edição e downloads validados')

      await page.goto(origin + '/dashboard/ads/')
      await expect(generate).toBeVisible()
      assert.equal(calls.length, (1 + [320,390,1440].indexOf(width)) * 2)
      await page.goto(origin + '/dashboard/')
      await expect(page.getByRole('heading', { name: 'Meu dia' })).toBeVisible()
      await fits()
      assert.deepEqual(errors, [])
      await context.close()
      console.log(width + ' px · acesso local, segmentos, pesquisa, empresas e comparação OK')
    }
  } finally {
    await browser?.close()
    server.close()
    server.closeAllConnections()
    folder.remove()
  }
}
main().catch(error => { console.error(error.message.replace(/#[a-z0-9_-]{43}/gi, '#privado').slice(0,800)); process.exitCode = 1 })
