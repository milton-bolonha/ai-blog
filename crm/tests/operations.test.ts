import { after, before, test } from 'node:test'
import { randomUUID } from 'node:crypto'
import assert from 'node:assert/strict'
import type { Day, Detail, Page, User } from '../shared.js'
import type { Database } from '../server/db.js'
import { populate } from '../server/demo-data.js'
import { localDatabase } from '../server/local-db.js'
import { operations } from '../server/operations.js'

const ana: User = { id: randomUUID(), name: 'Ana', role: 'agent' }
const ivo: User = { id: randomUUID(), name: 'Ivo', role: 'agent' }
const manager: User = { id: randomUUID(), name: 'Gestão', role: 'manager' }
let local: Awaited<ReturnType<typeof localDatabase>>

before(async () => {
  local = await localDatabase()
  await local.db
    .collection('crm_users')
    .insertMany([ana, ivo, manager].map(({ id, name, role }) => ({ _id: id, name, role, status: 'active' })))
})
after(async () => local?.close())

async function create(subject = 'Kit Completo', owner?: User, time?: string) {
  const id = randomUUID()
  await local.db.collection('crm_entries').insertOne({
    _id: id,
    source_site: 'demo',
    source_form: 'contato',
    source_id: randomUUID(),
    received_at: time ? new Date(time) : new Date(),
    name: 'Pessoa Local',
    phone: '+5516999990000',
    email: 'teste@example.invalid',
    subject,
    message: 'Mensagem privada',
    owner_id: owner?.id ?? null,
    contact_id: null,
    status: owner ? 'active' : 'new',
    version: 1
  })
  return id
}

async function api(user: User, path: string, body?: object, key: string | null = randomUUID()) {
  const headers = new Headers({ 'content-type': 'application/json' })
  if (key) headers.set('idempotency-key', key)
  const request = new Request(`https://crm.example.invalid/api/${path}`, {
    method: body ? 'POST' : 'GET',
    headers,
    body: body && JSON.stringify(body)
  })
  return operations(request, local.db, user)
}

async function ok<T = unknown>(request: Promise<Response>) {
  const response = await request
  const json = await response.json()
  assert.equal(response.status, 200, JSON.stringify(json))
  return json as T
}

test('o painel vazio mantém a equipe ativa e os indicadores zerados', async () => {
  const day = await ok<Day>(api(manager, 'meu-dia?scope=team'))
  assert.deepEqual(day.counts, { new: 0, today: 0, overdue: 0, proposals: 0 })
  assert.deepEqual(day.funnel, { conversation: 0, proposal: 0, negotiation: 0, won: 0, lost: 0 })
  assert.deepEqual(day.agenda, [])
  assert.deepEqual(day.recent, [])
  assert.equal(day.agents.length, 3)
})

test('a fila comum omite dados pessoais e a posse é exclusiva', async () => {
  const id = await create()
  const path = `entradas/${id}`
  const day = await ok<Day>(api(ana, 'meu-dia'))
  assert.equal(day.counts.new, 1)
  assert.equal(day.recent[0]!.name, null)
  assert.equal(day.agents.length, 1)
  const page = await ok<Page>(api(ivo, 'entradas?filter=new'))
  assert.equal(page.items.length, day.counts.new)
  assert.equal(page.items[0]!.name, null)
  assert.doesNotMatch(JSON.stringify(page), /Mensagem privada|Pessoa Local|\+5516999990000|@example/)
  assert.equal((await api(ana, path)).status, 404)
  assert.equal((await ok<Detail>(api(manager, path))).name, 'Pessoa Local')
  assert.deepEqual((await ok<Page>(api(ivo, 'busca', { query: 'Pessoa' }))).items, [])
  const claim = { version: 1, action: 'claim' }
  const both = await Promise.all([api(ana, path, claim), api(ivo, path, claim)])
  assert.deepEqual(both.map((r) => r.status).sort(), [200, 409])
  const [owner, other] = both[0].ok ? [ana, ivo] : [ivo, ana]
  const detail = await ok<Detail>(api(owner, path))
  assert.equal(detail.version, 2)
  assert.equal(detail.message, 'Mensagem privada')
  assert.equal((await api(other, path)).status, 404)
  assert.equal((await api(other, path + '/historico')).status, 404)
  assert.equal((await api(other, path, { action: 'note', body: 'Teste', version: 2 })).status, 404)
  assert.equal((await api(other, 'entradas?scope=team')).status, 403)
  assert.equal((await api(other, `entradas?ownerId=${owner.id}`)).status, 403)
  assert.equal((await ok<Page>(api(owner, 'busca', { query: '(16) 99999-0000' }))).items.length, 1)
  assert.equal((await ok<Page>(api(other, 'busca', { query: '99999' }))).items.length, 0)
  assert.equal((await ok<Page>(api(other, 'busca', { query: 'Pessoa' }))).items.length, 0)
  assert.equal((await ok<Page>(api(manager, 'entradas?scope=team'))).items.length, 1)
})

test('busca trata apóstrofos e símbolos como texto literal e respeita o responsável', async () => {
  const id = await create(undefined, ana)
  const name = "D'Ávila 10%_Projetos"
  await local.db.collection('crm_entries').updateOne({ _id: id }, { $set: { name } })
  for (const query of [name, "D'Ávila", '%_']) {
    const found = await ok<Page>(api(ana, 'busca', { query }))
    assert.deepEqual(
      found.items.map((item) => item.id),
      [id]
    )
    assert.deepEqual((await ok<Page>(api(ivo, 'busca', { query }))).items, [])
  }
  assert.equal((await api(ana, 'busca', { query: name, role: 'manager' })).status, 422)
  assert.equal((await api(ana, 'entradas?filter=new&filter=all')).status, 422)
})

test('chave por ator e versão impedem o reenvio de uma nota e a perda de alterações', async () => {
  const id = await create(undefined, ana)
  const path = `entradas/${id}`
  const key = randomUUID()
  const note = { action: 'note', version: 1, body: 'Registrar uma vez.' }
  assert.equal((await api(ana, path, note, null)).status, 422)
  assert.equal((await api(ana, path, { ...note, ownerId: ivo.id })).status, 422)
  assert.deepEqual(await ok(api(ana, path, note, key)), { id, version: 2 })
  assert.deepEqual(await ok(api(ana, path, note, key)), { id, version: 2 })
  assert.equal((await api(ana, path, note)).status, 409)
  assert.equal((await api(ana, path, { ...note, version: 2 }, key)).status, 409)
  const detail = await ok<Detail>(api(ana, path))
  assert.equal(detail.history.length, 1)
  assert.equal(detail.history[0]!.author, 'Ana')
  assert.equal(detail.history[0]!.body, note.body)
  const logs = await local.db.collection('crm_operation_log').find({ entry_id: id }).toArray()
  assert.equal(logs.length, 2)
  assert.doesNotMatch(JSON.stringify(logs), /Registrar uma vez/)
  const assign = { action: 'assign', ownerId: ivo.id, reason: 'Mudança de turno', version: 2 }
  assert.equal((await api(ana, path, assign)).status, 403)
  await ok(api(manager, path, assign))
  assert.equal((await api(ana, path, note, key)).status, 404)
  assert.equal((await ok<Detail>(api(ivo, path))).owner, 'Ivo')
})

test('retorno reagendado conserva histórico, contagens e limites do dia de São Paulo', async () => {
  const path = `entradas/${await create(undefined, ana)}`
  const schedule = { action: 'schedule', task: 'Apresentar o kit' }
  await ok(api(ana, path, { ...schedule, at: '2021-03-02T13:30:00-03:00', version: 1 }))
  let day = await ok<Day>(api(ana, 'meu-dia'))
  assert.equal(day.counts.overdue, 1)
  assert.equal(day.agenda[0]!.next!.task, schedule.task)
  assert.equal((await ok<Page>(api(ana, 'entradas?filter=overdue'))).items.length, 1)
  assert.equal((await ok<Day>(api(ivo, 'meu-dia'))).counts.overdue, 0)
  const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' })
  const boundary = Date.parse(today + 'T00:00:00-03:00') + 86_400_000
  await ok(api(ana, path, { ...schedule, at: new Date(boundary - 1).toISOString(), version: 2 }))
  day = await ok<Day>(api(ana, 'meu-dia'))
  assert.equal(day.counts.overdue, 0)
  assert.equal(day.counts.today, 1)
  assert.equal((await ok<Page>(api(ana, 'entradas?filter=today'))).items.length, 1)
  await ok(api(ana, path, { ...schedule, at: new Date(boundary).toISOString(), version: 3 }))
  assert.equal((await ok<Day>(api(ana, 'meu-dia'))).counts.today, 0)
  await ok(api(ana, path, { action: 'complete', version: 4 }))
  const detail = await ok<Detail>(api(ana, path))
  assert.equal(detail.status, 'active')
  assert.equal(detail.next, null)
  assert.equal(detail.history.length, 4)
  const firstPage = await ok<Page>(api(ana, path + '/historico?limit=2'))
  const secondPage = await ok<Page>(api(ana, path + '/historico?limit=2&cursor=' + firstPage.cursor))
  assert.equal(new Set([...firstPage.items, ...secondPage.items].map((item) => item.id)).size, 4)
})

test('vendas, restrições de suporte e conclusão atômica do pedido', async () => {
  const deal = { action: 'deal', solution: 'Kit Completo', version: 1, cents: 50000 }
  for (const subject of ['Suporte ao cliente', 'Triagem']) {
    const path = `entradas/${await create(subject, ana)}`
    assert.equal((await api(ana, path, deal)).status, 422)
  }
  const path = `entradas/${await create(undefined, ana)}`
  await ok(api(ana, path, deal))
  assert.equal((await api(ana, path, { ...deal, version: 2 })).status, 409)
  await ok(api(ana, path, { action: 'stage', version: 2, stage: 'proposal' }))
  const day = await ok<Day>(api(ana, 'meu-dia'))
  assert.equal(day.counts.proposals, 1)
  assert.equal(day.funnel.proposal, 1)
  assert.equal((await ok<Page>(api(ana, 'oportunidades?filter=proposals'))).items.length, 1)
  assert.equal((await ok<Page>(api(ivo, 'oportunidades'))).items.length, 0)
  await ok(api(ana, path, { action: 'schedule', at: new Date().toISOString(), task: 'Retornar', version: 3 }))
  const close = { action: 'close', result: 'Concluído', version: 4 }
  assert.equal((await api(ana, path, close)).status, 409)
  const lose = { action: 'stage', stage: 'lost', version: 4 }
  assert.equal((await api(ana, path, lose)).status, 422)
  await ok(api(ana, path, { ...lose, reason: 'Prazo de contratação' }))
  await ok(api(ana, path, { ...close, version: 5 }))
  const closed = await ok<Detail>(api(ana, path))
  assert.equal(closed.next, null)
  assert.equal(closed.status, 'closed')
  const reopen = { action: 'reopen', version: 6, reason: 'Nova mensagem' }
  assert.equal((await api(ana, path, reopen)).status, 403)
  await ok(api(manager, path, reopen))
  assert.equal((await ok<Detail>(api(ana, path))).deal!.stage, 'lost')
  assert.equal((await api(ana, path, { action: 'stage', stage: 'won', version: 7 })).status, 409)
})

test('vínculos exigem confirmação e não ampliam o escopo dos atendentes', async () => {
  const one = `entradas/${await create(undefined, ana)}`
  const two = `entradas/${await create(undefined, ivo)}`
  const createContact = { action: 'contact', version: 1, name: 'Pessoa Local', company: 'Empresa' }
  await ok(api(ana, one, createContact))
  const contactId = (await ok<Detail>(api(ana, one))).contact!.id
  assert.deepEqual((await ok<Detail>(api(ivo, two))).suggestions, [])
  const link = { action: 'link', contactId, version: 1 }
  assert.equal((await api(ivo, two, link)).status, 404)
  assert.equal((await ok<Detail>(api(manager, two))).suggestions[0]!.id, contactId)
  await ok(api(manager, two, link))
  const change = { ...createContact, version: 2, contactVersion: 1, company: 'Alterada' }
  assert.equal((await api(ana, one, change)).status, 403)
  await ok(api(manager, one, change))
  assert.equal((await ok<Detail>(api(ivo, two))).company, 'Alterada')
  assert.equal((await api(ivo, one)).status, 404)
  assert.equal((await api(manager, two, change)).status, 409)
})

test('paginação por data e UUID com horários iguais e exclusão de entradas suprimidas', async () => {
  const same = '2025-01-02T01:00:00.000Z'
  const [newer, older] = [await create('Janela', ana, same), await create('Janela', ana, same)]
    .sort()
    .reverse()
  await create('Janela', ana, '2025-01-02T03:00:00.000Z')
  const list = 'entradas?limit=1&subject=Janela&from=2025-01-01&to=2025-01-01'
  const page = await ok<Page>(api(ana, list))
  assert.equal(page.items[0]!.id, newer)
  assert.equal((await ok<Page>(api(ana, list + '&cursor=' + page.cursor))).items[0]!.id, older)
  assert.equal((await api(ana, 'entradas?limit=51')).status, 422)
  assert.equal((await api(ana, 'entradas?status=new&status=closed')).status, 422)
  assert.equal((await api(ana, 'entradas?query=privado')).status, 422)
  const entry = await local.db.collection('crm_entries').findOne({ _id: newer })
  assert.ok(entry)
  await local.db.collection('crm_suppressions').insertOne({
    _id: randomUUID(),
    source_site: entry.source_site,
    source_form: entry.source_form,
    source_id: entry.source_id,
    expires_at: null
  })
  assert.equal((await api(manager, 'entradas/' + newer)).status, 404)
  assert.equal(
    (await api(ana, 'entradas/' + newer, { action: 'note', version: 1, body: 'Teste' })).status,
    404
  )
  assert.equal((await ok<Page>(api(ana, list))).items[0]!.id, older)
})

test('falha ao gravar auditoria desfaz os efeitos e libera a chave para reenvio', async () => {
  const id = await create(undefined, ana)
  const path = 'entradas/' + id
  const key = randomUUID()
  const schedule = { action: 'schedule', version: 1, at: new Date().toISOString(), task: 'Auditar' }
  const fail: Database = {
    ...local.db,
    transaction: (fn) =>
      local.db.transaction((tx) =>
        fn({
          ...tx,
          collection(name) {
            if (name === 'crm_operation_log') throw new Error('Falha de teste')
            return tx.collection(name)
          }
        })
      )
  }
  const request = new Request(`https://crm.example.invalid/api/${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'idempotency-key': key },
    body: JSON.stringify(schedule)
  })
  await assert.rejects(operations(request, fail, ana), /Falha de teste/)
  const detail = await ok<Detail>(api(ana, path))
  assert.equal(detail.version, 1)
  assert.equal(detail.next, null)
  assert.deepEqual(detail.history, [])
  assert.equal(await local.db.collection('crm_commands').findOne({ _id: ana.id + ':' + key }), null)
  assert.deepEqual(await ok(api(ana, path, schedule, key)), { id, version: 2 })
})

test('busca escapa expressões regulares e recusa operadores enviados como objeto', async () => {
  const id = await create('Literal', ana)
  await local.db.collection('crm_entries').updateOne({ _id: id }, { $set: { name: 'Equipe (.*) [R$]' } })
  for (const query of ['.*', '(.*)', '[R$]']) {
    const found = await ok<Page>(api(ana, 'busca', { query }))
    assert.deepEqual(
      found.items.map((item) => item.id),
      [id]
    )
  }
  assert.equal((await api(ana, 'busca', { query: { $ne: null } })).status, 422)
  assert.equal((await api(ana, 'busca', { query: 'Equipe', ownerId: { $ne: null } })).status, 422)
})

test('duas solicitações iguais em paralelo gravam uma nota e permitem reutilizar a chave após 24h', async () => {
  const id = await create('Duplicidade', ana)
  const path = 'entradas/' + id
  const key = randomUUID()
  const note = { action: 'note', version: 1, body: 'Uma única nota.' }
  const results = await Promise.all([api(ana, path, note, key), api(ana, path, note, key.toUpperCase())])
  for (const response of results) {
    assert.equal(response.status, 200)
    assert.deepEqual(await response.json(), { id, version: 2 })
  }
  const entries = local.db.collection('crm_history')
  assert.equal(await entries.countDocuments({ entry_id: id }), 1)
  const receipt = local.db.collection('crm_commands')
  const filter = { _id: ana.id + ':' + key }
  assert.doesNotMatch(JSON.stringify(await receipt.findOne(filter)), /Uma única nota/)
  await receipt.updateOne(filter, { $set: { expires_at: new Date(0) } })
  await ok(api(ana, path, { ...note, version: 2 }, key))
  assert.equal(await entries.countDocuments({ entry_id: id }), 2)
})

test('o banco recusa estados inconsistentes de atendimento e retorno', async () => {
  const id = await create('Restrições', ana)
  await assert.rejects(
    local.db.collection('crm_entries').updateOne({ _id: id }, { $set: { status: 'new' } }),
    { code: 121 }
  )
  const followups = local.db.collection('crm_followups')
  const task = { entry_id: id, due_at: new Date(), task: 'Conferir', status: 'pending', finished_at: null }
  await assert.rejects(followups.insertOne({ ...task, _id: randomUUID(), finished_at: new Date() }), {
    code: 121
  })
  await followups.insertOne({ ...task, _id: randomUUID() })
  await assert.rejects(followups.insertOne({ ...task, _id: randomUUID() }), { code: 11000 })
})

test('demonstração mantém o funil pessoal e respeita supressões temporárias na visão de equipe', async () => {
  const user = await populate(local.db)
  const day = await ok<Day>(api(user, 'meu-dia'))
  assert.equal(day.agenda.length, 6)
  assert.equal(day.recent.length, 5)
  assert.equal(day.counts.proposals, 3)
  assert.deepEqual(day.funnel, { conversation: 3, proposal: 2, negotiation: 1, won: 1, lost: 1 })
  const search = { query: 'Hotel Lago', stage: 'proposal' }
  assert.deepEqual((await ok<Page>(api(user, 'busca', search))).items, [])
  const team = () => ok<Page>(api(user, 'busca', { ...search, scope: 'team' }))
  const { items } = await team()
  assert.equal(items.length, 1)
  const entry = items[0]!
  assert.equal(entry.name, 'Letícia Paz')
  const suppressions = local.db.collection('crm_suppressions')
  const _id = randomUUID()
  await suppressions.insertOne({
    _id,
    source_site: 'demo',
    source_form: 'contato',
    source_id: '12',
    expires_at: new Date(Date.now() + 60000)
  })
  assert.deepEqual((await team()).items, [])
  assert.equal((await api(user, 'entradas/' + entry.id + '/historico')).status, 404)
  await suppressions.updateOne({ _id }, { $set: { expires_at: new Date(0) } })
  assert.deepEqual((await team()).items, items)
  assert.equal((await ok<Detail>(api(user, 'entradas/' + entry.id))).history.length, 2)
})
