import assert from 'node:assert/strict'
import test from 'node:test'
import { importHistory } from '../scripts/forms-import.js'
import { normalizeContact, saveLocalSubmissions } from '../server/intake.js'
import type { Database, Row, Store } from '../server/db.js'

const project = 'site'
const data = { name: 'Visitante', whatsapp: '(16) 91234-5678', assunto: 'kit-completo', message: 'Pergunta.' }
const past = Array.from({ length: 4 }, (_, i) => ({ created_at: `2025-07-04T13:00:0${i}.288Z`, data }))
const direct = { id: 'id-unico', created_at: new Date().toISOString(), data: { ...data, 'bot-field': '' } }

function setup() {
  const state = { source_site: project, paused: false, legacySuppression: false }
  const history: Row[] = []
  const entries: Row[] = []
  const suppressed = new Set<string>()
  const collections = {
    crm_forms_sync: {
      findOne: () => (state.paused ? null : state),
      findOneAndUpdate: () => (state.paused ? null : state),
      updateOne() {}
    },
    crm_suppressions: {
      distinct: () => [...suppressed],
      findOne: () => (state.legacySuppression ? {} : null)
    },
    crm_entries: {
      find: () => ({ toArray: () => entries }),
      bulkWrite(writes: { updateOne: { filter: object; update: { $setOnInsert: Row } } }[]) {
        const upsertedIds: Record<number, string> = {}
        writes.forEach(({ updateOne: { filter, update } }, index) => {
          const row = update.$setOnInsert
          assert.deepEqual(Object.keys(update), ['$setOnInsert'])
          assert.deepEqual(filter, {
            source_site: project,
            source_form: row.source_form,
            source_id: row.source_id
          })
          if (
            entries.some(
              (entry) => entry.source_id === row.source_id && entry.source_form === row.source_form
            )
          )
            return
          entries.push(row)
          upsertedIds[index] = row._id
        })
        return { upsertedIds }
      }
    },
    crm_history: { insertMany: (rows: Row[]) => history.push(...rows) }
  }
  const db = {
    collection: (name: keyof typeof collections) => collections[name],
    transaction: (run: (tx: Store) => Promise<unknown>) => run(db)
  } as unknown as Database
  return { db, entries, history, state, suppressed }
}

test('CSV exige confirmação, grava quatro pedidos distintos e preserva ficha e histórico ao repetir', async () => {
  const { db, entries, history } = setup()
  const preview = await importHistory(db, project, past, async (summary) => {
    assert.match(summary, /candidatos 4/)
    assert.doesNotMatch(summary, /Visitante|91234|Pergunta/)
    return false
  })
  assert.match(preview, /Nenhum dado/)
  assert.equal(entries.length, 0)
  assert.match(await importHistory(db, project, past, async () => true), /Importados 4/)
  assert.equal(entries[0].received_at.toISOString(), past[0].created_at)
  assert.equal(entries[0].phone, '+5516912345678')
  assert.equal(entries[0].subject, 'Kit Completo')
  Object.assign(entries[0], { status: 'active', owner_id: 'user', version: 2 })
  const snapshot = JSON.stringify({ entries, history })
  const replay = await importHistory(db, project, past, async () => assert.fail('Sem novas entradas'))
  assert.match(replay, /ignorados 4/)
  assert.equal(JSON.stringify({ entries, history }), snapshot)
  assert.equal(history.length, 4)
})

test('CSV reconhece a mesma ficha vinda do sistema anterior sem usar IP, e-mail ou telefone isolado', async () => {
  const { db, entries } = setup()
  entries.push({
    _id: 'anterior',
    source_site: project,
    source_form: 'contato-id',
    source_id: 'id-anterior',
    received_at: new Date(past[0].created_at),
    ...normalizeContact(data, 'csv')
  })
  const now = await saveLocalSubmissions(db, project, 'csv', [
    ...past,
    past[1],
    { ...past[0], created_at: 'inválido' },
    { ...past[0], data: { ...data, whatsapp: '12' } }
  ])
  assert.deepEqual(now, { imported: 3, invalid: 2, skipped: 2 })
  assert.equal(entries.length, 4)
})

test('pausa entre prévia e gravação, projeto divergente e supressão são respeitados', async () => {
  const { db, state, entries, suppressed } = setup()
  await assert.rejects(
    importHistory(db, project, past, async () => {
      state.paused = true
      return true
    }),
    /pausa/
  )
  state.paused = false
  state.legacySuppression = true
  await assert.rejects(
    importHistory(db, project, past, async () => true),
    /bloqueios/
  )
  suppressed.add(direct.id)
  assert.equal((await saveLocalSubmissions(db, project, 'direct', [direct])).skipped, 1)
  state.source_site = 'outro'
  await assert.rejects(saveLocalSubmissions(db, project, 'direct', [direct]), /projeto/)
  assert.equal(entries.length, 0)
})

test('pedido direto rejeita dados inválidos antes de acessar o banco e não duplica reentregas', async () => {
  const denied = new Proxy({} as Database, { get: () => assert.fail('acesso indevido') })
  for (const patch of [
    { whatsapp: ['1633334444'] },
    { email: { $ne: null } },
    { name: 'A\nB' },
    { message: 'x'.repeat(1201) },
    { assunto: 'outro' },
    { message: 'a\u200bb' },
    { 'bot-field': undefined },
    { 'form-name': 'contato' },
    { 'bot-field': ' ' },
    { ip: '192.0.2.1' }
  ]) {
    const result = await saveLocalSubmissions(denied, project, 'direct', [
      { ...direct, data: { ...direct.data, ...patch } }
    ])
    assert.equal(result.invalid, 1)
  }
  const { db, entries, history } = setup()
  assert.equal((await saveLocalSubmissions(db, project, 'direct', [direct])).imported, 1)
  assert.equal((await saveLocalSubmissions(db, project, 'direct', [direct])).skipped, 1)
  assert.equal(entries.length, 1)
  assert.equal(history.length, 1)
})
