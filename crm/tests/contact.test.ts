import business from '../../content/settings/business.json' with { type: 'json' }
import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import type { Context } from '@netlify/functions'
import contact, { config } from '../../netlify/functions/contact.js'
import { database, type Store } from '../server/db.js'

const origin = business.siteUrl
const ctx = {
  site: { id: 'site' },
  deploy: { context: 'production', published: true }
} as Context
const data = {
  name: 'Pessoa', whatsapp: '+5516912345678', email: '', assunto: 'Kit Completo',
  message: 'Quero fazer um orçamento.', 'bot-field': ''
}
const id = randomUUID()
function post(fields: object, headers = {}) {
  return new Request(origin + config.path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': id, Origin: origin, ...headers },
    body: JSON.stringify(fields)
  })
}

test('recepção direta limita, valida e confirma somente após salvar a ficha e o histórico', async (t) => {
  const original = process.env
  process.env = { CRM_ENABLED: 'true', CRM_ORIGIN: origin, SITE_ID: 'site', CRM_SITE_ID: 'site' }
  t.after(() => { process.env = original })
  const rows = new Map<string, Record<string, unknown>>()
  const history: object[] = []
  let attempts = 0
  let paused = false
  const store = {
    collection(name: string) {
      if (name === 'crm_forms_sync') return {
        findOneAndUpdate: () => paused ? null : { paused },
        updateOne() {}
      }
      if (name === 'crm_suppressions') return { distinct: () => [] }
      if (name === 'crm_history') return { insertMany: (items: object[]) => history.push(...items) }
      assert.equal(name, 'crm_entries')
      return {
        bulkWrite(operations: { updateOne: { update: { $setOnInsert: { source_id: string } } } }[]) {
          const row = operations[0].updateOne.update.$setOnInsert
          if (rows.has(row.source_id)) return { upsertedIds: {} }
          rows.set(row.source_id, row)
          return { upsertedIds: { 0: row.source_id } }
        }
      }
    }
  } as unknown as Store
  t.mock.method(database, 'transaction', async (run: (tx: Store) => Promise<unknown>) => {
    attempts++
    return run(store)
  })
  assert.equal(config.path, '/receber/contato')
  assert.equal(config.rateLimit?.windowLimit, 6)
  assert.equal((await contact(new Request(origin + config.path), ctx)).status, 405)
  assert.equal((await contact(post(data), { ...ctx, site: { ...ctx.site, id: 'outro' } })).status, 404)
  assert.equal((await contact(post(data, { Origin: 'https://example.test' }), ctx)).status, 403)
  assert.equal((await contact(post(data, { 'Idempotency-Key': 'x' }), ctx)).status, 422)
  assert.equal((await contact(post(data, { 'Content-Type': 'text/plain' }), ctx)).status, 415)
  for (const value of ['spam', ' ', undefined, null, false, 0, [], {}]) {
    const response = await contact(post({ ...data, 'bot-field': value }), ctx)
    assert.equal(response.status, 422)
    assert.deepEqual(await response.json(), { error: 'Confira os campos.' })
  }
  assert.equal(attempts, 0)
  assert.equal(history.length, 0)
  for (const invalid of [
    { company_url: 'spam' }, { 'form-name': 'contato' }, { '$or': [] }, { name: { '$ne': '' } },
    { owner_id: 'fake' }, { email: 'mail' }, { assunto: 'outro' }, { message: 'x'.repeat(35000) }
  ]) {
    assert.ok((await contact(post({ ...data, ...invalid }), ctx)).status >= 400)
  }
  assert.equal(attempts, 0)
  for (let i = 0; i < 2; i++) {
    const response = await contact(post(data), ctx)
    assert.equal(response.status, 200)
    assert.deepEqual(await response.json(), { received: true })
    assert.equal(response.headers.get('cache-control'), 'private, no-store')
    assert.match(response.headers.get('x-robots-tag')!, /noindex/)
  }
  assert.equal(rows.size, 1)
  assert.equal(history.length, 1)
  const [entry] = rows.values()
  assert.equal(Object.hasOwn(entry, 'bot-field'), false)
  assert.equal(Object.hasOwn(entry, 'company_url'), false)
  assert.equal(entry.owner_id, null)
  assert.equal(entry.status, 'new')
  assert.equal(entry.subject, data.assunto)
  assert.equal(entry.phone, data.whatsapp)
  assert.equal(entry.source_site, ctx.site.id)
  const log = t.mock.method(console, 'error', () => {})
  paused = true
  const failed = await contact(post(data), ctx)
  assert.equal(failed.status, 503)
  assert.doesNotMatch(JSON.stringify(log.mock.calls.map(call => call.arguments)) + await failed.text(), /Pessoa|91234/)
})
