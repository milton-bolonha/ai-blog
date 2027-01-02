import assert from 'node:assert/strict'
import test from 'node:test'
import business from '../../content/settings/business.json' with { type: 'json' }
import settings from '../../content/settings/adsPost.json' with { type: 'json' }
import { AdSourceError, collectAds } from '../inteligencia/coleta.js'
import { validReferences } from '../inteligencia/referencias.js'
import { query } from '../inteligencia/fonte-publica.cjs'

const term = 'impressão de adesivos'
const { siteUrl } = business
const { market } = settings
const filter = `<input name="q" value="${term}"><select id="country-filter"><option value="${market}" selected></option></select>`
const card = (network: string, title: string, index = 0) => `<article>
  <a href="/ads/10000000-0000-4000-8000-00000000000${index}">Peça</a>
  <a href="/advertisers/${network}/oficina">Oficina</a>
  <p>${title}</p><p>Confira https://example.org/ ou test@example.org</p>
</article>`
const full = card('instagram', 'Adesivos em impressão digital')
const partial = card('linkedin', 'Materiais de encadernação', 1)
const html = (body: string) => new Response(body, { headers: { 'content-type': 'text/html; charset=UTF-8' } })

test('uma consulta pública sem credenciais, com conferência de mercado e separação dos termos', async () => {
  let calls = 0
  const report = await collectAds(term, siteUrl, market, async (input, options) => {
    calls++
    assert.equal(String(input), 'https://www.adsrepository.com/ads?' + new URLSearchParams({ country: market, q: term }))
    assert.equal(options?.method, 'GET')
    assert.equal(options?.redirect, 'error')
    assert.equal(options?.credentials, 'omit')
    assert.ok(options?.signal)
    assert.deepEqual(options?.headers, { Accept: 'text/html', 'Accept-Language': settings.language })
    return html(filter + full + full + partial + card('youtube', 'Vídeo de impressão', 2))
  })
  assert.equal(calls, 1)
  assert.equal(report.term, term)
  assert.equal(report.legacy, false)
  assert.ok(validReferences(report))
  assert.deepEqual(report.matches.map(row => row.name), ['Instagram'])
  assert.deepEqual(report.other.map(row => row.name), ['LinkedIn'])
  assert.match(report.matches[0].href!, /^https:\/\/www\.adsrepository\.com\/ads\//)
  assert.doesNotMatch(JSON.stringify(report), /example\.org|@/)
})

test('não consultar o provedor quando a edição, a pesquisa ou a fonte não permitem', async () => {
  const denied = async (): Promise<never> => assert.fail('consulta indevida')
  await assert.rejects(collectAds(term, 'https://outro.example', market, denied), /^Error: unsupported$/)
  await assert.rejects(collectAds(term, siteUrl, 'ZZ', denied), /^Error: unsupported$/)
  for (const value of ['https://example.org', 'test@example.org', 'contato (11) 1234-1234', 'token=teste']) {
    await assert.rejects(collectAds(value, siteUrl, market, denied), /^Error: unsupported$/)
  }
  for (const flags of [{ enabled: false }, { manualEnabled: false }, { sources: { portais: true } }]) {
    await assert.rejects(query(term, { ...settings, ...flags }, denied, new Date()), /^Error: disabled$/)
  }
  const source = async () => filter + full + partial
  const rows = await query(term, { ...settings, sources: { linkedin: true } }, source, new Date())
  assert.equal(rows.matches.length, 0)
  assert.equal(rows.other.length, 1)
})

test('identifica falhas temporárias sem revelar dados da fonte, chaves ou a consulta', async () => {
  for (const [reason, read] of [
    ['timeout', () => { throw new DOMException('interno', 'TimeoutError') }],
    ['connection', () => { throw Error('interno') }],
    ['busy', () => new Response('interno', { status: 429 })],
    ['denied', () => new Response('interno', { status: 403 })],
    ['server', () => new Response('interno', { status: 503 })],
    ['response', () => new Response('interno')],
    ['size', () => html(' '.repeat(2_000_001))],
    ['format', () => html(filter + 'captcha')]
  ] as const) {
    await assert.rejects(collectAds(term, siteUrl, market, async () => read()), error => {
      assert.ok(error instanceof AdSourceError)
      assert.equal(error.reason, reason)
      assert.doesNotMatch(error.explanation, /interno|impressão de adesivos/)
      return true
    })
  }
})

test('distingue zero resultados de falha ou resposta não comprovada, sem repassar erros internos', async () => {
  const empty = await collectAds(term, siteUrl, market, async () => html(filter + 'No results'))
  assert.deepEqual(empty.matches, [])
  assert.deepEqual(empty.other, [])
  for (const read of [
    () => html(filter.replace(term, 'outro') + full), () => html(filter + 'captcha'),
    () => html(filter + full + ' '.repeat(2_000_001)), () => new Response('erro', { status: 503 }),
    () => { throw Error('conteúdo privado') }
  ]) {
    await assert.rejects(collectAds(term, siteUrl, market, async () => read()), /^Error: unavailable$/)
  }
})
