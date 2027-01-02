// Rodar após iniciar a demonstração local. Uma execução assume uma entrada fictícia.
const path = require('node:path')
const { chromium, expect } = require('@playwright/test')

const base = 'http://localhost:3003/dashboard'
const shots = process.argv.includes('--screenshots')
const sizes = [
  { width: 390, height: 844 },
  { width: 320, height: 680 },
  { width: 1440, height: 960 }
]

async function inspect(page, screen) {
  for (const size of sizes) {
    await page.setViewportSize(size)
    await page.evaluate(() => document.fonts.ready.then(() => true))
    const label = `${screen} · ${size.width}px`
    await expect
      .poll(
        () =>
          page.evaluate(() => {
            const panels = [document.documentElement, ...document.querySelectorAll('dialog[open]')]
            return Math.max(...panels.map((el) => el.scrollWidth - el.clientWidth))
          }),
        label
      )
      .toBeLessThanOrEqual(1)
    await expect(page.getByRole('button', { name: '', exact: true }), label).toHaveCount(0)
    if (shots)
      await page.screenshot({
        path: path.join(__dirname, '../.local/', `${screen}-${size.width}.png`),
        animations: 'disabled'
      })
  }
  await page.setViewportSize(sizes[0])
}

async function testPanel(browser) {
  const page = await browser.newPage({ viewport: sizes[0], locale: 'pt-BR', timezoneId: 'America/Sao_Paulo' })
  page.setDefaultTimeout(8000)
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.route('**/*', (route) => {
    if (new URL(route.request().url()).origin === new URL(base).origin) return route.continue()
    errors.push('Requisição externa na demonstração.')
    return route.abort()
  })
  const button = (name) => page.getByRole('button', { name })
  const dialog = page.getByRole('dialog')
  await page.goto(new URL('/', base).href)
  const guest = await page.request.get(new URL('/api/me', base).href, { maxRedirects: 0 })
  expect(guest.status()).toBe(401)
  await expect(page.getByRole('heading', { name: 'Demonstração local' })).toBeVisible()
  await inspect(page, 'entrada')
  await button('Abrir demonstração').click()
  await expect(page).toHaveURL(base)
  const profile = await page.request.get(new URL('/api/me', base).href, { maxRedirects: 0 })
  expect((await profile.json()).demo, 'Interrompido fora da demonstração').toBe(true)
  const fresh = button(/Novas entradas/i)
  await expect(fresh).toBeVisible()
  await inspect(page, 'inicio')
  await button('Menu principal').click()
  await expect(page.getByRole('navigation')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('navigation')).toBeHidden()
  await button('Abrir assistente').click()
  await expect(dialog).toBeVisible()
  await inspect(page, 'assistente')
  await button(/#hoje/i).click()
  await expect(dialog.getByText(/Retornos que ainda/)).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()

  await page.goto(base)
  await button('Abrir oportunidades').click()
  await expect(page.getByRole('heading', { name: /Em conversa/ })).toBeVisible()
  await inspect(page, 'kanban')

  await page.goto(base)
  await fresh.focus()
  await page.keyboard.press('Enter')
  const row = page.locator('.list-row.record').first()
  await expect(row).toBeVisible()
  await inspect(page, 'fila')
  await row.click()
  await button('Assumir entrada').click()
  await button('Registrar conversa').click()
  const note = "D'Ávila · <b>amostra</b> & 10%"
  const editor = dialog.locator('textarea:visible').first()
  await expect(editor).toHaveAccessibleName(/.+/)
  await editor.fill(note)
  await button('Salvar nota').click()
  await expect(dialog.getByText(note, { exact: true })).toBeVisible()
  await expect(dialog.locator('b').filter({ hasText: 'amostra' })).toHaveCount(0)
  await inspect(page, 'ficha')
  await button('Agendar retorno').click()
  await dialog.locator('[name="task"]').fill('Apresentar o kit')
  await dialog.locator('[name="at"]').fill('2030-07-23T16:00')
  await button('Salvar retorno').click()
  await expect(button('Retorno realizado')).toBeVisible()
  await button('Nova oportunidade').click()
  await dialog.locator('[name="price"]').fill('400')
  await button('Abrir oportunidade').click()
  await button('Mudar etapa').click()
  await dialog.locator('.action-form select').selectOption('proposal')
  await button('Salvar etapa').click()
  await expect(dialog.locator('.deal-info')).toContainText('Proposta enviada')
  await page.keyboard.press('Escape')
  await page.setViewportSize(sizes[2])
  await button('Expandir menu').click()
  await expect(button('Recolher menu')).toBeVisible()
  await button('Recolher menu').click()
  await page.getByRole('textbox', { name: 'Buscar contatos' }).fill('Aurora')
  await page.keyboard.press('Enter')
  await expect(page.locator('.list-row.record').first()).toContainText('Clínica Aurora')
  expect(page.url()).not.toContain('Aurora')
  await page.locator('.list-row.record').first().click()
  await expect(dialog.getByText('Ana Ribeiro')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await button(/^Minha conta$/).click()
  await expect(page.getByRole('heading', { name: 'Pedidos do site' })).toBeVisible()
  await expect(page.getByText('Importar o histórico')).toHaveCount(0)
  await inspect(page, 'conta')
  await button('Abrir fila de novos pedidos').click()
  await expect(page.getByRole('heading', { name: 'Entradas' })).toBeVisible()
  await page.setViewportSize(sizes[2])
  await button('Sair').click()
  await expect(button('Abrir demonstração')).toBeVisible()
  expect((await page.request.get(new URL('/api/meu-dia', base).href)).status()).toBe(401)
  expect(errors).toEqual([])
}

async function main() {
  const browser = await chromium.launch({
    channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome',
    headless: true
  })
  try {
    await testPanel(browser)
    console.log('CRM verificado em 390, 320 e 1440 px.')
  } finally {
    await browser.close()
  }
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
