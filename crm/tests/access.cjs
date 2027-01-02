// Run after the CRM build. The static app sees a simulated Functions origin.
// No service, account, third-party host or public DNS is used.
const assert = require('node:assert/strict')
const { brandName } = require('../../content/settings/business.json')
const { chromium, expect } = require('@playwright/test')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')

const base = 'https://example.test'
const config = readFileSync(join(__dirname, '../../netlify.toml'), 'utf8')
const csp = config.split('for = "/login"')[1].match(/Content-Security-Policy = "([^"]+)"/)[1]
for (const path of ['/login', '/login/*', '/dashboard', '/dashboard/*']) {
  const headers = config.split('for = "' + path + '"')[1].split('[[headers]]')[0]
  expect(headers).toContain('private, no-store')
  expect(headers).toContain('noindex')
  expect(headers).toContain(csp)
}
const site = process.argv.includes('--site') ? join(__dirname, '../../.build/cmyk/landing-page/out') : null
const root = site ? join(site, '_crm') : join(__dirname, '../dist')

async function exercise(browser, width, height) {
  const page = await browser.newPage({ viewport: { width, height }, serviceWorkers: 'block' })
  const errors = []
  let enabled = true
  let signedIn = false
  let identityConfirmed = false
  let beginRequests = 0
  let temporarilyUnavailable = false
  let providers = { github: true, google: false }
  const profile = { id: 'test', name: 'Teste', role: 'agent', csrf: 'example' }
  page.on('pageerror', (error) => errors.push(error.message))
  await page.route('**/*', async (route) => {
    const req = route.request()
    const { origin, pathname } = new URL(req.url())
    if (req.url().includes('simulado')) errors.push('O token saiu do fragmento de URL.')
    if (site && origin === base && pathname === '/')
      return route.fulfill({ path: join(site, 'index.html') })
    // The homepage can preload styles and images while the Identity redirect starts.
    // Refuse these locally. Only the CRM may load its dependencies in this test.
    if (site && !req.isNavigationRequest() && req.frame().url().split('#')[0] === base + '/')
      return route.abort()
    if (origin === base && req.method() === 'GET') {
      if (pathname === '/.netlify/identity/settings') {
        if (!providers) return route.fulfill({ status: 503, json: {} })
        return route.fulfill({
          json: { external: { ...providers, email: true, gitlab: true }, disable_signup: true, autoconfirm: false }
        })
      }
      if (pathname === '/.netlify/identity/authorize') {
        expect(new URL(req.url()).search).toBe('?provider=github')
        return route.fulfill({ contentType: 'text/html', body: '<p>Provedor simulado</p>' })
      }
      if (pathname === '/api/me') {
        if (enabled && signedIn) return route.fulfill({ json: profile })
        return route.fulfill({ status: enabled ? 401 : 404, json: { error: 'Indisponível.' } })
      }
      if (pathname === '/api/auth/passkeys' && signedIn) return route.fulfill({ json: [] })
      if (pathname === '/api/meu-dia' && signedIn)
        return route.fulfill({
          json: {
            counts: { new: 0, today: 0, overdue: 0, proposals: 0 },
            funnel: { conversation: 0, proposal: 0, negotiation: 0, won: 0, lost: 0 },
            agents: [],
            agenda: [],
            recent: [],
            sync: { lastImport: null }
          }
        })
      if (pathname === '/.netlify/identity/user')
        return route.fulfill({ json: { id: profile.id, email: 'teste@example.test' } })
      if (/^\/(login|dashboard(?:\/(?:ads|inteligencia|redes(?:\/[a-z0-9-]+)?))?)\/?$/.test(pathname))
        return route.fulfill({
          path: site ? join(site, pathname.startsWith('/dashboard') ? 'dashboard' : 'login', 'index.html') : join(root, 'index.html'),
          headers: { 'Content-Security-Policy': csp }
        })
      if (/^\/_crm\/(marca\.svg|assets\/[\w.-]+)$/.test(pathname))
        return route.fulfill({ path: join(root, pathname.slice('/_crm/'.length)) })
    }
    if (origin === base && req.method() === 'POST') {
      if (pathname === '/.netlify/identity/logout' && !signedIn && req.headers().authorization?.startsWith('Bearer test.'))
        return route.fulfill({ status: 204 })
      if (pathname === '/api/auth/logout' && signedIn && req.headers()['x-csrf-token'] === profile.csrf) {
        signedIn = false
        return route.fulfill({ json: { ok: true } })
      }
      if (
        pathname === '/.netlify/identity/verify' &&
        ['recovery', 'signup'].includes(req.postDataJSON().type)
      ) {
        const claims = Buffer.from(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 3600 })).toString(
          'base64url'
        )
        return route.fulfill({
          json: { access_token: 'test.' + claims + '.test', token_type: 'bearer', expires_in: 3600 }
        })
      }
      if (pathname === '/api/auth/begin') {
        beginRequests++
        if (!identityConfirmed)
          return route.fulfill({ status: 401, json: { error: 'Entre com a conta convidada.' } })
        if (temporarilyUnavailable)
          return route.fulfill({
            status: 503,
            headers: { 'X-CRM-Reference': 'CRM-D16-12abcdef' },
            json: { error: 'Acesso indisponível.' }
          })
        const body = req.postDataJSON()
        if (body.operation === 'login') return route.fulfill({ json: { needsCode: true } })
        if (body.operation === 'enroll' && body.code === '00000000-1111-4111-8111-000000000001')
          return route.fulfill({ json: { register: true, options: {}, csrf: 'teste' } })
      }
    }
    errors.push('Requisição inesperada em ' + pathname)
    return route.abort()
  })
  const heading = (name) => page.getByRole('heading', { name })
  async function checkPrivatePage() {
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
    await expect(page).toHaveTitle('CRM · ' + brandName)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true)
    await expect(page.locator('link[rel="describedby"], [toolname], [toolautosubmit]')).toHaveCount(0)
    expect(await page.evaluate(async () => (await document.modelContext?.getTools?.())?.length ?? 0)).toBe(0)
  }
  for (const path of ['/login', '/dashboard', '/dashboard/', '/dashboard/ads', '/dashboard/inteligencia',
    '/dashboard/redes', '/dashboard/redes/o-que-e-arte-final/']) {
    await page.goto(base + path)
    await expect(heading('Entrar no painel')).toBeVisible()
    await checkPrivatePage()
    await expect(page).toHaveURL(base + '/login')
    await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', '/_crm/marca.svg')
    await expect(page.getByRole('button', { name: 'Entrar com GitHub' })).toBeVisible()
    await expect(page.getByRole('button', { name: /Google|GitLab/ })).toHaveCount(0)
    await expect(page.getByLabel('E-mail')).toBeVisible()
    await expect(page.getByRole('navigation')).toHaveCount(0)
    await expect(page.getByText('Abrir demonstração')).toHaveCount(0)
  }
  const activate = page.getByRole('button', { name: 'Retomar ativação com sessão aberta' })
  await activate.click()
  await expect(page.getByRole('status')).toContainText('Continuar')
  expect(beginRequests).toBe(0)
  await expect(page.getByRole('alert')).toHaveCount(0)
  const session = Buffer.from(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url')
  await page.context().addCookies([{ name: 'nf_jwt', value: 'test.' + session + '.test', url: base }])
  await activate.click()
  await expect(page.getByRole('alert')).toHaveText('Entre com a conta convidada.')
  expect(beginRequests).toBe(1)
  await expect(heading('Entrar no painel')).toBeVisible()
  await expect(page.getByLabel('Código de ativação', { exact: true })).toHaveCount(0)
  await expect(page.getByText('Solicite uma nova verificação da sua chave de acesso.')).toHaveCount(0)
  identityConfirmed = true
  temporarilyUnavailable = true
  await activate.click()
  const activationCode = page.getByLabel('Código de ativação', { exact: true })
  await expect(page.getByRole('alert')).toContainText('Referência CRM-D16-12abcdef.')
  await expect(activationCode).toHaveCount(0)
  temporarilyUnavailable = false
  await page.getByRole('button', { name: 'Tentar novamente' }).click()
  await expect(activationCode).toBeFocused()
  await expect(activationCode).toHaveAttribute('type', 'password')
  await activationCode.fill('00000000-1111-4111-8111-000000000001')
  await page.getByRole('button', { name: 'Validar código' }).click()
  await expect(heading('Cadastrar passkey')).toBeVisible()
  await expect(activationCode).toHaveCount(0)
  await page.context().clearCookies()
  await page.goto(base + '/login')
  await page.getByRole('button', { name: 'Entrar com GitHub' }).click()
  await expect(page).toHaveURL(base + '/.netlify/identity/authorize?provider=github')
  providers = { github: false, google: true }
  await page.goto(base + '/login')
  await expect(page.getByRole('button', { name: 'Entrar com Google' })).toBeVisible()
  await expect(page.getByRole('button', { name: /GitHub|GitLab/ })).toHaveCount(0)
  providers = null
  await page.goto(base + '/login')
  await expect(page.getByLabel('E-mail')).toBeVisible()
  await expect(page.getByRole('button', { name: /Entrar com/ })).toHaveCount(0)
  providers = { github: true, google: true }
  await page.reload()
  await expect(page.getByRole('button', { name: /Entrar com/ })).toHaveCount(2)
  await page.goto(base + (site ? '/' : '/login') + '#invite_token=simulado')
  await expect(heading('Aceitar convite')).toBeVisible()
  await expect(page).toHaveURL(base + '/login')

  signedIn = true
  await page.reload()
  await expect(heading('Meu dia')).toBeVisible()
  await checkPrivatePage()
  await expect(page.getByText('Nenhum retorno agendado.')).toBeVisible()
  await expect(page).toHaveURL(base + '/dashboard')
  await expect(page.locator('.rail-logo img')).toHaveAttribute('src', '/_crm/marca.svg')
  await page.reload()
  await expect(heading('Meu dia')).toBeVisible()
  await expect(page.getByText('Nenhum retorno agendado.')).toBeVisible()
  await expect(page).toHaveURL(base + '/dashboard')
  const refresh = page.waitForResponse((resp) => resp.url().startsWith(base + '/api/meu-dia'))
  await page.getByRole('button', { name: 'Atualizar', exact: true }).click()
  await refresh
  await page.getByRole('button', { name: /Minha conta ·/ }).click()
  await expect(heading('Chaves de acesso')).toBeVisible()
  await expect(heading('Pedidos do site')).toBeVisible()
  await checkPrivatePage()
  if (width < 768) await page.setViewportSize({ width: 1440, height: 900 })
  await page.getByRole('button', { name: 'Sair' }).click()
  await expect(heading('Entrar no painel')).toBeVisible()
  await expect(page).toHaveURL(base + '/login')
  expect(signedIn).toBe(false)
  await expect(page.getByRole('navigation')).toHaveCount(0)

  signedIn = true
  await page.goto(base + '/dashboard#invite_token=simulado')
  await expect(heading('Aceitar convite')).toBeVisible()
  await expect(page).toHaveURL(base + '/login')
  signedIn = false
  await page.goto(base + '/login#recovery_token=simulado')
  await expect(heading('Criar nova senha')).toBeVisible()
  await expect(page).toHaveURL(base + '/login')
  await page.goto(base + '/login#confirmation_token=simulado')
  await expect(heading('Ativar sua conta')).toBeVisible()
  await expect(page.getByLabel('Código de ativação')).toBeVisible()
  await expect(page).toHaveURL(base + '/login')

  enabled = false
  await page.goto(base + '/dashboard#invite_token=simulado')
  await expect(page.getByRole('alert')).toContainText('O acesso ao CRM está indisponível')
  await expect(page).toHaveURL(base + '/dashboard')
  await expect(heading('Aceitar convite')).toHaveCount(0)
  await expect(page.getByRole('form')).toHaveCount(0)
  expect(errors).toEqual([])
  await page.close()
  console.log('CRM ' + width + ' × ' + height + ' · acesso e conta conferidos')
}

async function checkAnalytics(browser) {
  // Reproduz o início exato do <head> publicado sem carregar o restante da landing.
  // A execução normal precisa continuar funcionando depois de proteger o callback.
  const html = readFileSync(join(site, 'index.html'), 'utf8')
    const start = html.match(/<head>([\s\S]*?)<\/head>/)?.[1].match(/<script\b[^>]*>[\s\S]*?<\/script>/g)?.filter(script => !script.includes(' src=')).join('')
  assert.ok(start?.includes('id="identity-redirect"'))
  const expected = ['www.googletagmanager.com', 'www.clarity.ms'].filter((host) => start.includes(host))
  for (const token of ['invite', 'recovery', 'confirmation', 'access', 'email_change', 'normal']) {
    const requests = []
    const context = await browser.newContext({ serviceWorkers: 'block' })
    try {
      await context.route('**/*', (route) => {
        const { origin: destination, hostname, pathname } = new URL(route.request().url())
        if (destination === base && pathname === '/') {
          return route.fulfill({
            contentType: 'text/html',
            body: '<!doctype html><head>' + start + '</head>'
          })
        }
        if (destination === base && pathname === '/login')
          return route.fulfill({ contentType: 'text/html', body: '<p>Login</p>' })
        requests.push(hostname)
        return route.fulfill({ contentType: 'application/javascript', body: '' })
      })
      const page = await context.newPage()
      const fragment = '#' + token + '_token=simulado'
      await page.goto(base + '/' + fragment, { waitUntil: 'commit' })
      if (token !== 'normal') await page.waitForURL(base + '/login' + fragment)
      await page.waitForLoadState('load')
      assert.deepEqual(requests.sort(), token === 'normal' ? [...expected].sort() : [], token)
    } finally {
      await context.close()
    }
  }
  console.log('CRM · acesso público e cinco retornos Identity com medição isolada OK')
}

async function run() {
  const browser = await chromium.launch({
    channel: process.env.PLAYWRIGHT_CHANNEL || 'chrome',
    args: ['--enable-blink-features=WebMCP,WebMCPTesting'],
    headless: true
  })
  try {
    if (site) await checkAnalytics(browser)
    await exercise(browser, 390, 844)
    await exercise(browser, 1440, 900)
    console.log('Login, painel, saída, convite, recuperação e origem indisponível conferidos sem rede.')
  } finally {
    await browser.close()
  }
}
run().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
