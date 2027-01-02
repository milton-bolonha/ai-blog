import test from 'node:test'
import assert from 'node:assert/strict'
import { adSearch, type History } from '../inteligencia/pesquisa.js'
import { AdSourceError } from '../inteligencia/coleta.js'
import { readReferences, validReferences, type SearchEntry } from '../inteligencia/referencias.js'
import { teamHistory } from '../server/ads-history.js'
import { privateRoutes } from '../server/handler.js'
import type { Database } from '../server/db.js'

const ctx = { site: 'https://escola.example', market: 'BR' }
const endpoint = ctx.site + '/api/inteligencia/anuncios'
const request = (term: unknown, extra?: object) => new Request(endpoint, {
  method: 'POST', body: JSON.stringify({ term, ...extra })
})
const report = readReferences({
  ...ctx, source: 'publico', started: new Date().toISOString(), mode: 'pesquisa',
  request: { theme: 'capa dura' }, matches: [{ title: 'Capa dura para seu livro', fonte: 'meta' }], other: []
}, ctx.site, ctx.market)!
const user = { id: 'teste', name: 'Equipe', role: 'agent' as const, csrf: 'teste' }
const forbidden = new Proxy({} as Database, { get: () => assert.fail('Banco indevido') })
const blocked = async () => assert.fail('Consulta externa indevida')
const limit: History = { reserve: async () => false, list: async () => [], save: blocked }

test('a rota da equipe recusa demonstração, métodos e corpo indevidos antes da consulta', async () => {
  for (const req of [new Request(endpoint), request('impressão')]) {
    assert.equal((await privateRoutes(req, forbidden, user)).status, 403)
  }
  for (const req of [
    request({ $ne: null }), request('https://example.invalid'), request('aa'), request('   '),
    request('x'.repeat(101)), request('cartão', { site: 'outra' }), request('abc@exemplo.org')
  ]) {
    assert.equal((await privateRoutes(req, forbidden, user, 'identity')).status, 422)
  }
  assert.equal((await adSearch(new Request(endpoint + '?site=x'), ctx, limit, blocked)).status, 400)
  assert.equal((await adSearch(new Request(endpoint, { method: 'DELETE' }), ctx, limit, blocked)).status, 405)
  assert.equal((await adSearch(request('cartões'), ctx, limit, blocked)).status, 429)
})

test('salva e reabre sem nova consulta, distingue fonte indisponível e histórico indisponível', async () => {
  const items: SearchEntry[] = []
  const history: History = {
    list: async () => items, save: async row => { items.push(row) }, reserve: async () => true
  }
  const result = await adSearch(request(' capa  dura '), ctx, history, async (term, site, market) => {
    assert.equal(term, 'capa dura')
    assert.deepEqual({ site, market }, ctx)
    return report
  })
  assert.equal((await result.json()).saved, true)
  const get = await adSearch(new Request(endpoint), ctx, history, blocked)
  assert.deepEqual(await get.json(), JSON.parse(JSON.stringify({ items })))
  for (const [message, code] of [['disabled', 403], ['unsupported', 422], ['foo', 502]] as const) {
    const err = await adSearch(request('capa dura'), ctx, history, async () => { throw Error(message) })
    assert.equal(err.status, code)
  }
  for (const [reason, code, detail] of [['timeout', 504, /8 segundos/], ['busy', 502, /429/]] as const) {
    const err = await adSearch(request('capa dura'), ctx, history, async () => { throw new AdSourceError(reason) })
    assert.equal(err.status, code)
    assert.match((await err.json()).error, detail)
    assert.equal(items.length, 1)
  }
  const failed = await adSearch(request('capa dura'), ctx, { ...history, save: async () => { throw Error() } }, async () => report)
  assert.equal((await failed.json()).saved, false)
  assert.equal(items.length, 1)
})

test('projeção privada rejeita links arbitrários e filtra edições no histórico da equipe', async () => {
  assert.ok(validReferences(report))
  assert.ok(!validReferences({ ...report, extra: 'chave' }))
  assert.ok(!validReferences({ ...report, matches: [{ ...report.matches[0], href: 'https://fake.example/' }] }))
  const entry = { id: '123', createdAt: new Date().toISOString(), report }
  const row = { ...ctx, ...entry }
  const calls: unknown[] = []
  const db = {
    collection: (name: string) => {
      assert.equal(name, 'crm_ad_searches')
      return {
        findOne: async () => ({ entries: [row, { ...row, site: 'https://outra.example' }, { ...row, market: 'US' }] }),
        findOneAndUpdate: async () => ({ count: 7 }),
        updateOne: async (_filter: object, update: object) => { calls.push(update); return { matchedCount: 1 } }
      }
    }
  } as unknown as Database
  const storage = teamHistory(db, ctx.site, ctx.market)
  assert.equal(await storage.reserve(), false)
  assert.deepEqual(await storage.list(), [entry])
  await storage.save(entry)
  assert.equal(calls.length, 1)
  assert.match(JSON.stringify(calls), /"\$literal":\[\{"id":"123"/)
})
