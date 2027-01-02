import { strict as assert } from 'node:assert'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import type { Context } from '@netlify/functions'
import business from '../../content/settings/business.json' with { type: 'json' }
import pricing from '../../landing-page/content/home/pricing.json' with { type: 'json' }
import contact, { config as intakeConfig } from '../../netlify/functions/contact.js'
import api, { config as apiConfig } from '../../netlify/functions/api.js'
import type { Db } from 'mongodb'
import { database, fromMongo, schemaId, type Store } from '../server/db.js'
import { activationIssue, relyingParty } from '../server/environment.js'
import { digest } from '../server/auth-keys.js'
import { checkRequest } from '../server/handler.js'
import { readCookie, verifyIdentity } from '../server/identity.js'
import { normalizeContact } from '../server/intake.js'
import { team, visible } from '../server/operations-policy.js'
import { acceptsDeal, topics } from '../shared.js'

const origin = business.siteUrl
const site = 'escola-fixture'
const deployment = { deploy: { context: 'production', published: true }, site: { id: site } } as Context
const environment = { CRM_ENABLED: 'true', CRM_SITE_ID: site, SITE_ID: site, CRM_ORIGIN: origin }
const data = {
  name: 'Nome de teste',
  whatsapp: '(16) 90000-0000',
  email: 'teste@example.invalid',
  assunto: 'kit-premium',
  message: 'Preciso conferir a compatibilidade.',
  'bot-field': ''
}
const key = randomUUID()
const json = (fields: unknown, headers = {}, path = '/receber/contato') =>
  new Request(origin + path, {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json', 'Idempotency-Key': key, ...headers },
    body: JSON.stringify(fields)
  })

// Isolated test process. No .env file is loaded. Simulate only the four collections
// involved in intake. A call to any other operation fails the test.
const entries = new Map<string, Record<string, unknown>>()
const history: unknown[] = []
let paused = false
const store = {
  collection(name: string) {
    switch (name) {
      case 'crm_forms_sync':
        return {
          findOneAndUpdate: () => (paused ? null : { source_site: site }),
          updateOne: () => ({})
        }
      case 'crm_suppressions':
        return { distinct: () => [] }
      case 'crm_entries':
        return {
          bulkWrite(operations: { updateOne: { update: { $setOnInsert: { source_id: string } } } }[]) {
            assert.equal(operations.length, 1)
            const row = operations[0].updateOne.update.$setOnInsert
            if (entries.has(row.source_id)) return { upsertedIds: {} }
            entries.set(row.source_id, row)
            return { upsertedIds: { 0: row.source_id } }
          }
        }
      case 'crm_history':
        return { insertMany: (items: unknown[]) => history.push(...items) }
      default:
        throw Error('Operação inesperada')
    }
  }
} as unknown as Store

test.before(() => {
  Object.assign(process.env, environment)
  delete process.env.MONGODB_URI
  test.mock.method(database, 'ready', () => assert.fail('Acesso ao banco bloqueado no teste'))
  test.mock.method(database, 'transaction', async (fn: (tx: Store) => unknown) => fn(store))
  test.mock.method(globalThis, 'fetch', () => assert.fail('Acesso à rede bloqueado no teste'))
})

test('o manual, os planos e o suporte preservam os assuntos do catálogo', () => {
  for (const { slug, name: title } of [pricing.manual, ...pricing.pricingSection.plans]) {
    assert.equal(normalizeContact({ ...data, assunto: slug })?.subject, title)
    assert.equal(normalizeContact({ ...data, assunto: title })?.subject, title)
    assert.ok(acceptsDeal(title))
  }
  assert.equal(normalizeContact({ ...data, assunto: 'suporte' })?.subject, topics.suporte)
  assert.ok(!acceptsDeal(topics.suporte))
  assert.equal(normalizeContact({ ...data, assunto: 'geral' })?.subject, topics.geral)
  assert.equal(schemaId, 'io-cmyk-crm')
})

test('a conferência lê só o marcador e recusa versão ausente ou projeto divergente', async () => {
  const mockDB = (project: string | null) => {
    const calls: string[] = []
    const db = {
      databaseName: 'base_de_teste',
      client: {
        connect: async () => {
          calls.push('connect')
        }
      },
      collection(name: string) {
        assert.equal(name, 'crm_schema')
        return {
          findOne(filter: unknown, { projection }: { projection: unknown }) {
            calls.push('findOne')
            assert.deepEqual(filter, { _id: schemaId, database: 'base_de_teste', version: 1 })
            assert.deepEqual(projection, { _id: 1, project_id: 1 })
            return project ? { project_id: project } : null
          }
        }
      }
    } as unknown as Db
    return { check: fromMongo(db, site).ready, calls }
  }
  const same = mockDB(site)
  await same.check()
  assert.deepEqual(same.calls, ['connect', 'findOne'])
  await assert.rejects(mockDB(null).check(), /marcador/)
  await assert.rejects(mockDB('outro-projeto').check(), /vínculo/)
})

test('o projeto aceita somente a origem configurada e o deploy de produção publicado', () => {
  assert.equal(activationIssue(environment, deployment, new URL(origin)), null)
  assert.equal(relyingParty(origin)?.rpID, new URL(origin).hostname)
  for (const bad of ['http://example.invalid', origin + '/', origin + '?q=1', origin + ':8443']) {
    assert.equal(relyingParty(bad), null)
  }
  for (const invalid of [
    { CRM_ENABLED: '' },
    { CRM_SITE_ID: 'outro' },
    { SITE_ID: 'outro' },
    { CRM_ORIGIN: 'https://example.invalid' }
  ])
    assert.ok(activationIssue({ ...environment, ...invalid }, deployment))
  for (const invalid of [{ published: false }, { context: 'deploy-preview' }])
    assert.equal(
      activationIssue(environment, { ...deployment, deploy: { ...deployment.deploy, ...invalid } }),
      'deployment'
    )
})

test('o contato valida método, origem, conteúdo, tamanho e formato antes de gravar', async () => {
  assert.equal(intakeConfig.path, '/receber/contato')
  assert.equal(intakeConfig.method, 'POST')
  assert.equal(intakeConfig.rateLimit?.windowLimit, 6)
  const before = entries.size
  const cases: [Request, number][] = [
    [new Request(origin + '/receber/contato'), 405],
    [json(data, { Origin: 'https://example.invalid' }), 403],
    [json(data, { 'Content-Type': 'text/plain' }), 415],
    [json(data, { 'Idempotency-Key': 'sem-chave' }), 422],
    [json(data, {}, '/receber/contato?email=teste'), 422],
    [json([data]), 400],
    [json({ ...data, message: 'a'.repeat(32768) }), 413],
    [json({ ...data, assunto: 'inexistente' }), 422],
    [json({ ...data, 'bot-field': 'sim' }), 422],
    [json({ ...data, 'bot-field': undefined }), 422],
    [json({ ...data, 'form-name': 'contato' }), 422],
    [json({ ...data, name: ' ' }), 422],
    [json({ ...data, whatsapp: '1' }), 422],
    [json({ ...data, email: 'invalido' }), 422],
    [json({ ...data, message: 'a'.repeat(1201) }), 422],
    [json({ ...data, empresa: 'extra' }), 422],
    [json({ ...data, name: { $eq: 'x' } }), 400],
    [json({ ...data, 'campo.invalido': 0 }), 400]
  ]
  for (const [request, status] of cases) {
    const response = await contact(request, deployment)
    assert.equal(response.status, status)
    assert.match(response.headers.get('cache-control') ?? '', /no-store/)
    assert.match(response.headers.get('x-robots-tag') ?? '', /noindex/)
  }
  assert.equal(entries.size, before)
})

test('dois envios iguais deixam uma ficha e um histórico, suporte abre atendimento separado', async () => {
  entries.clear()
  history.length = 0
  for (const submission of [data, data, { ...data, assunto: 'suporte' }]) {
    const response = await contact(json(submission), deployment)
    assert.equal(response.status, 200)
    assert.deepEqual(await response.json(), { received: true })
  }
  assert.equal(entries.size, 2)
  assert.equal(history.length, 2)
  const [entry, support] = [...entries.values()]
  assert.equal(entry.subject, 'Kit Premium')
  assert.equal(support.subject, topics.suporte)
  assert.equal(entry.owner_id, null)
  assert.equal(entry.status, 'new')
  assert.equal(entry.source_form, 'contato-direto')
  assert.equal(entry.source_site, site)
})

test('recebimento pausado falha sem expor dados nem confirmar o pedido', async (t) => {
  const log = t.mock.method(console, 'error', () => {})
  paused = true
  try {
    const response = await contact(json({ ...data, message: 'Mensagem privada de teste' }), deployment)
    assert.equal(response.status, 503)
    const evidence = (await response.text()) + JSON.stringify(log.mock.calls.map((c) => c.arguments))
    assert.doesNotMatch(evidence, /Mensagem privada|Nome de teste|teste@example|90000|MONGODB_URI/)
  } finally {
    paused = false
  }
})

test('a API privada exige sessão, token CSRF e escopo de gestão para acessar a equipe', async () => {
  for (const path of ['/api/me', '/api/meu-dia', '/api/entradas', '/api/oportunidades']) {
    const response = await api(new Request(origin + path), deployment)
    assert.equal(response.status, 401)
    assert.match(response.headers.get('x-robots-tag') ?? '', /noindex/)
  }
  const response = await api(json({ operation: 'login' }, {}, '/api/auth/begin'), deployment)
  assert.equal(response.status, 403)
  const agent = { id: randomUUID(), role: 'agent', name: 'Teste' } as const
  assert.throws(() => team(agent, 'team'))
  assert.deepEqual(visible(agent), { owner_id: agent.id })
  assert.ok(team({ ...agent, role: 'manager' }, 'team'))
  const duplicate = new Request(origin + '/api/entradas?limit=2&limit=3')
  assert.equal((await checkRequest(duplicate, origin))?.status, 422)
})

test('Identity com convite confirmado pode iniciar o fluxo, cookies ambíguos são rejeitados', async (t) => {
  const request = new Request(origin + '/api/auth/begin', { headers: { cookie: 'nf_jwt=abc.def.ghi' } })
  const dupe = new Request(origin + '/api/auth/begin', { headers: { cookie: 'nf_jwt=a; nf_jwt=b' } })
  assert.equal(readCookie(dupe, 'nf_jwt'), null)
  const id = randomUUID()
  const profile = {
    id,
    confirmed_at: '2026-01-02',
    invited_at: '2026-01-01',
    app_metadata: { provider: 'email' }
  }
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json(profile))
  assert.equal((await verifyIdentity(request, origin)).id, id)
  fetch.mock.mockImplementation(async () => Response.json({ ...profile, invited_at: null }))
  assert.equal((await verifyIdentity(request, origin)).issue, 'invitation')
  fetch.mock.mockImplementation(async () =>
    Response.json({ ...profile, app_metadata: { provider: 'externo' } })
  )
  assert.equal((await verifyIdentity(request, origin)).issue, 'provider')
})

test('as rotas internas ficam fora dos índices e do cache público', () => {
  const config = readFileSync(new URL('../../netlify.toml', import.meta.url), 'utf8')
  for (const name of ['login', 'login/*', 'dashboard', 'dashboard/*']) {
    const section = config.split('for = "/' + name + '"')[1]?.split('[[headers]]')[0]
    assert.match(section, /noindex/)
    assert.match(section, /no-store/)
    assert.match(section, /frame-ancestors 'none'/)
  }
  assert.match(config, /directory = "netlify\/functions"/)
  assert.equal(apiConfig.path, '/api/*')
  assert.equal(apiConfig.rateLimit.windowLimit, 120)
  for (const name of ['api', 'contact']) {
    const entry = readFileSync(new URL('../../netlify/functions/' + name + '.ts', import.meta.url), 'utf8')
    assert.ok(entry.includes('../../crm/netlify/functions/' + name + '.js'))
  }
  assert.match(config, /for = "\/_crm\/\*"[\s\S]+noindex/)
})

test('um convite vinculado exige código e passkey antes de abrir a sessão', async (t) => {
  const id = randomUUID()
  const internalId = randomUUID()
  const profile = {
    id,
    confirmed_at: '2026-01-02',
    invited_at: '2026-01-01',
    app_metadata: { provider: 'email' }
  }
  const headers = { Cookie: 'nf_jwt=abc.def.ghi', 'X-CSRF-Token': 'start' }
  const begin = (payload: object) => api(json(payload, headers, '/api/auth/begin'), deployment)
  const code = randomUUID()
  const transactions: Store = {
    collection(name: string) {
      switch (name) {
        case 'crm_users':
          return {
            findOneAndUpdate: (filter: Record<string, unknown>) => {
              assert.equal(filter.identity_id, id)
              assert.equal(filter.project_id, site)
              return { _id: internalId, status: 'pending', auth_attempts: 1 }
            }
          }
        case 'crm_passkeys':
          return { find: () => ({ toArray: () => [] }) }
        case 'crm_enrollments':
          return {
            findOne: (filter: Record<string, unknown>) => {
              assert.equal(filter._id, internalId)
              assert.equal(filter.digest, digest(code))
              return { _id: internalId, purpose: 'initial' }
            }
          }
        case 'crm_challenges':
          return { deleteMany: () => ({}), insertOne: () => ({}) }
        case 'crm_auth_log':
          return { insertOne: () => ({}) }
        default:
          throw Error('Consulta inesperada no cadastro')
      }
    }
  } as unknown as Store
  t.mock.method(globalThis, 'fetch', async () => Response.json(profile))
  t.mock.method(database, 'ready', async () => {})
  t.mock.method(database, 'transaction', async (fn: (tx: Store) => unknown) => fn(transactions))
  const first = await begin({ operation: 'login' })
  assert.equal(first.status, 200)
  assert.deepEqual(await first.json(), { needsCode: true })
  assert.equal(first.headers.get('set-cookie'), null)
  const enroll = await begin({ operation: 'enroll', code })
  assert.equal(enroll.status, 200)
  const step = await enroll.json()
  assert.equal(step.register, true)
  assert.equal(step.options.rp.id, new URL(origin).hostname)
  assert.equal(step.options.authenticatorSelection.userVerification, 'required')
  const ticket = enroll.headers.get('set-cookie') ?? ''
  assert.match(ticket, /^__Host-crm-step=.+; Path=\/; Secure; HttpOnly; SameSite=Strict; Max-Age=300$/)
  assert.doesNotMatch(ticket, /__Host-crm=/)
  const gate = await api(new Request(origin + '/api/me', { headers }), deployment)
  assert.equal(gate.status, 401)
})
