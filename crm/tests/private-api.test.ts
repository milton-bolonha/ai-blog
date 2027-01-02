import business from '../../content/settings/business.json' with { type: 'json' }
import assert from 'node:assert/strict'
import test from 'node:test'
import type { Db } from 'mongodb'
import { auth } from '../server/auth.js'
import { apiDiagnostics, logContactFailure } from '../server/diagnostics.js'
import api from '../netlify/functions/api.js'
import { digest } from '../server/auth-keys.js'
import { checkRequest } from '../server/handler.js'
import { operations } from '../server/operations.js'
import { ConfigurationError, database, fromMongo, type Database } from '../server/db.js'

const origin = business.siteUrl
const env = { CRM_ORIGIN: origin, SITE_ID: 'example' }
const forbiddenDb = new Proxy({} as Database, {
  get: () => assert.fail('A validação deveria preceder o acesso ao banco.')
})
const agent = { id: 'agente', name: 'Atendimento', role: 'agent' as const }
const post = (path: string, body: string, headers: Record<string, string> = {}) =>
  new Request(origin + '/api/' + path, {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json', ...headers },
    body
  })

test('a entrada da API rejeita estruturas e chaves reservadas, sem interpretar texto como código', async () => {
  for (const payload of [
    '',
    'null',
    '[]',
    '{',
    '{"query":{"$ne":null}}',
    '{"item":[{"owner.id":"valor"}]}',
    '{"__proto__":{}}',
    '{"data":{"constructor":"valor"}}',
    JSON.stringify({ data: Array(129).fill('texto') }),
    '{"item":' + '['.repeat(9) + '0' + ']'.repeat(9) + '}'
  ]) {
    const rejection = await checkRequest(post('busca', payload), origin)
    assert.equal(rejection?.status, 400)
  }
  const fields = { query: "D'Ávila · R$ 50.00 <b>exemplo</b>" }
  const valid = post('busca', JSON.stringify(fields), { 'Content-Type': 'application/json; charset=UTF-8' })
  assert.equal(await checkRequest(valid, origin), null)
  assert.deepEqual(await valid.json(), fields)
  const proof = { response: { transports: ['internal'] }, clientExtensionResults: {} }
  assert.equal(await checkRequest(post('auth/verify', JSON.stringify(proof)), origin), null)
})

test('limites em bytes, formatos de transporte e filtros ambíguos são verificados antes da sessão', async () => {
  const tooLarge = post('busca', JSON.stringify({ query: 'á'.repeat(16384) }), { 'Content-Length': '10' })
  assert.equal((await checkRequest(tooLarge, origin))?.status, 413)
  const encoded = post('busca', '{}', { 'Content-Encoding': 'gzip' })
  assert.equal((await checkRequest(encoded, origin))?.status, 415)
  assert.equal((await checkRequest(post('auth/begin?role=manager', '{}'), origin))?.status, 422)
  for (const filter of ['%24limit=10', 'scope=team&scope=mine', 'owner.id=abc']) {
    const req = new Request(origin + '/api/entradas?' + filter)
    assert.equal((await checkRequest(req, origin))?.status, 422)
  }
  const filtered = new Request(origin + '/api/entradas?scope=mine&limit=25')
  assert.equal(await checkRequest(filtered, origin), null)
})

test('a Function publicada exige sessão para o painel e os anúncios, inclusive com a chave da prévia', async (t) => {
  const previous = process.env
  process.env = { ...env, CRM_SITE_ID: env.SITE_ID, CRM_ENABLED: 'true' }
  t.after(() => { process.env = previous })
  const ctx = {
    site: { id: env.SITE_ID },
    deploy: { context: 'production', published: true }
  } as Parameters<typeof api>[1]
  const network = t.mock.method(globalThis, 'fetch', async () => assert.fail('Consulta externa indevida'))
  const ready = t.mock.method(database, 'ready', async () => assert.fail('Acesso indevido ao banco'))
  const url = origin + '/api/'
  const localOnly = { Authorization: 'Bearer ' + 'x'.repeat(43) }
  for (const headers of [{}, localOnly]) {
    for (const req of [
      new Request(url + 'me', { headers }),
      new Request(url + 'entradas', { headers }),
      new Request(url + 'inteligencia/anuncios', { headers }),
      post('inteligencia/anuncios', '{"term":"impressão offset"}', headers)
    ]) {
      const response = await api(req, ctx)
      assert.equal(response.status, 401)
      assert.match(response.headers.get('Cache-Control') ?? '', /no-store/)
    }
  }
  process.env.CRM_ENABLED = 'false'
  assert.equal((await api(new Request(url + 'inteligencia/anuncios'), ctx)).status, 404)
  assert.equal(ready.mock.callCount(), 0)
  assert.equal(network.mock.callCount(), 0)
})

test('uma sessão sem CSRF de aba válido é recusada antes do Identity e do banco', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => assert.fail('Consulta ao Identity'))
  const cookie = { Cookie: '__Host-crm=' + 'a'.repeat(43) }
  for (const path of ['entradas', 'meu-dia', 'auth/passkeys', 'sincronizacao', 'inteligencia/anuncios']) {
    const result = await auth(new Request(origin + '/api/' + path, { headers: cookie }), forbiddenDb, env)
    assert.ok(result instanceof Response)
    assert.equal(result.status, 401)
  }
  for (const path of ['auth/begin', 'auth/verify', 'auth/logout', 'busca', 'sincronizacao/reconciliar', 'inteligencia/anuncios']) {
    const request = post(path, '{}', { ...cookie, 'X-CSRF-Token': 'inválido' })
    const result = await auth(request, forbiddenDb, env)
    assert.ok(result instanceof Response)
    assert.equal(result.status, 403)
  }
  assert.equal(fetch.mock.callCount(), 0)
})

test('a ativação usa o cookie do usuário e só pede código após confirmação do Identity e do vínculo', async (t) => {
  const now = new Date().toISOString()
  const globals = globalThis as typeof globalThis & { netlifyIdentityContext?: object }
  const previous = globals.netlifyIdentityContext
  globals.netlifyIdentityContext = { token: 'operador', url: 'https://outro.example.test' }
  t.after(() => {
    if (previous) globals.netlifyIdentityContext = previous
    else delete globals.netlifyIdentityContext
  })
  const profile = {
    id: '9fce6b62-bef0-4f44-abc1-89c148b72460',
    invited_at: now,
    confirmed_at: now,
    last_sign_in_at: now as string | null | undefined,
    app_metadata: { provider: 'github' }
  }
  let status = 200
  const fetch = t.mock.method(globalThis, 'fetch', async (_url: string, _options: RequestInit) =>
    Response.json(profile, { status })
  )
  const begin = (cookie: string, db = forbiddenDb) =>
    auth(post('auth/begin', '{"operation":"login"}', { Cookie: cookie, 'X-CSRF-Token': 'start' }), db, env)
  const cookie = 'nf_jwt=local.teste.usuario'
  for (const value of ['', 'nf_jwt=invalido', cookie + '; ' + cookie]) {
    const result = await begin(value)
    assert.ok(result instanceof Response)
    assert.equal(result.status, 401)
  }
  assert.equal(fetch.mock.callCount(), 0)
  for (const nextStatus of [401, 403, 503]) {
    status = nextStatus
    const result = await begin(cookie)
    assert.ok(result instanceof Response)
    assert.equal(result.status, status === 503 ? 503 : 401)
    assert.doesNotMatch(await result.text(), /operador|local\.teste|needsCode/)
  }
  status = 200
  for (const field of ['invited_at', 'confirmed_at', 'last_sign_in_at', 'id'] as const) {
    const original = profile[field] ?? now
    profile[field] = ''
    const result = await begin(cookie)
    assert.ok(result instanceof Response)
    assert.equal(result.status, 401)
    profile[field] = original
  }
  profile.last_sign_in_at = undefined
  profile.app_metadata.provider = 'gitlab'
  const unsupported = await begin(cookie)
  assert.ok(unsupported instanceof Response)
  assert.equal(unsupported.status, 401)
  assert.match(await unsupported.text(), /provedor/)
  profile.app_metadata.provider = 'github'
  const tx = {
    collection(name: string) {
      if (name === 'crm_users') return {
        findOneAndUpdate: async (filter: Record<string, unknown>) => {
          assert.equal(filter.identity_id, profile.id)
          assert.equal(filter.project_id, env.SITE_ID)
          return { _id: 'pending', status: 'pending', auth_attempts: 1 }
        }
      }
      if (name === 'crm_passkeys') return { find: () => ({ toArray: async () => [] }) }
      assert.fail('Sem acesso aos dados do painel antes da passkey.')
    }
  }
  const db = {
    transaction: (fn: (store: typeof tx) => Promise<unknown>) => fn(tx)
  } as unknown as Database
  for (const offset of [-16 * 60_000, 90_000]) {
    profile.last_sign_in_at = new Date(Date.now() + offset).toISOString()
    const expired = await begin(cookie, db)
    assert.ok(expired instanceof Response)
    assert.equal(expired.status, 401)
  }
  for (const signIn of [now, undefined, null]) {
    profile.last_sign_in_at = signIn
    const result = await begin(cookie + '; nf_refresh=privado', db)
    assert.ok(result instanceof Response)
    assert.equal(result.status, 200)
    assert.deepEqual(await result.json(), { needsCode: true })
    assert.equal(result.headers.has('Set-Cookie'), false)
  }
  for (const call of fetch.mock.calls) {
    const [url, options] = call.arguments
    assert.equal(url, origin + '/.netlify/identity/user')
    assert.ok(options)
    assert.equal(options.redirect, 'error')
    assert.equal(options.cache, 'no-store')
    const headers = new Headers(options.headers)
    assert.equal(headers.get('Authorization'), 'Bearer local.teste.usuario')
    assert.equal(headers.has('Cookie'), false)
  }
})

test('o servidor reabre a conexão após falha e confere o projeto antes de reutilizar o pool', async () => {
  let attempts = 0
  let queries = 0
  let project = 'outro'
  const fake = {
    databaseName: 'crm_teste',
    client: {
      async connect() {
        attempts++
        if (attempts === 1) throw new Error('conexão interrompida')
      }
    },
    collection(name: string) {
      assert.equal(name, 'crm_schema')
      return {
        async findOne() {
          queries++
          return { project_id: project }
        }
      }
    }
  } as unknown as Db
  const store = fromMongo(fake, env.SITE_ID)
  const stages: string[] = []
  const mark = (name: string) => stages.push(name)
  await assert.rejects(store.ready(mark), /conexão interrompida/)
  assert.equal(queries, 0)
  await assert.rejects(store.ready(mark), (error) => error instanceof ConfigurationError && error.issue === 'project')
  project = env.SITE_ID
  await Promise.all([store.ready(mark), store.ready(mark)])
  await store.ready(mark)
  assert.equal(attempts, 3)
  assert.equal(queries, 2)
  assert.deepEqual(stages, ['connect', 'connect', 'marker', 'connect', 'marker'])
})

test('diagnóstico é isolado por pedido e só registra sucessos de login com CRM_DEBUG', (t) => {
  const log = t.mock.method(console, 'info', (..._args: unknown[]) => {})
  const warn = t.mock.method(console, 'warn', (..._args: unknown[]) => {})
  const error = t.mock.method(console, 'error', (..._args: unknown[]) => {})
  apiDiagnostics('/api/me', true).finish(new Response(null, { status: 401 }))
  apiDiagnostics('/api/auth/begin', false).finish(new Response())
  assert.equal(log.mock.callCount() + warn.mock.callCount() + error.mock.callCount(), 0)
  const first = apiDiagnostics('/api/auth/verify', true)
  const second = apiDiagnostics('/api/auth/begin', true)
  first.mark('assertion')
  second.mark('connect')
  first.finish(new Response())
  const failure = second.finish(new Response(null, { status: 503 }), { error: { code: 'ECONNRESET' } })
  const a = JSON.parse(String(log.mock.calls[0].arguments[1]))
  const b = JSON.parse(String(error.mock.calls[0].arguments[1]))
  assert.equal(a.stage, 'assertion')
  assert.equal(b.stage, 'connect')
  assert.equal(b.driverCode, 'ECONNRESET')
  assert.match(b.reference, /^CRM-D15-/)
  assert.equal(failure.headers.get('X-CRM-Reference'), b.reference)
  assert.notEqual(a.reference, b.reference)
  assert.equal(a.timingsMs.connect, undefined)
  const untrusted = { name: 'dado privado', code: 'dado privado', message: 'dado privado' }
  logContactFailure(untrusted)
  assert.deepEqual(error.mock.calls[1].arguments, ['crm_contact_failed', '{"kind":"unknown"}'])
  logContactFailure({ code: 123456, message: 'dado privado' })
  assert.deepEqual(error.mock.calls[2].arguments, ['crm_contact_failed', '{"kind":"server"}'])
})

test('a Function isola falhas do banco após o Identity e não revela campos de diagnóstico', async (t) => {
  const previous = process.env
  process.env = { ...env, CRM_SITE_ID: env.SITE_ID, CRM_ENABLED: 'true' }
  t.after(() => {
    process.env = previous
  })
  const ctx = {
    site: { id: env.SITE_ID },
    deploy: { context: 'production', published: true }
  } as Parameters<typeof api>[1]
  const log = t.mock.method(console, 'error', (..._args: unknown[]) => {})
  const warn = t.mock.method(console, 'warn', (..._args: unknown[]) => {})
  const info = t.mock.method(console, 'info', (..._args: unknown[]) => {})
  const message = 'mongodb://operador:segredo@host.invalid/banco'
  const date = new Date().toISOString()
  t.mock.method(globalThis, 'fetch', async () =>
    Response.json({
      id: '9fce6b62-bef0-4f44-abc1-89c148b72460',
      confirmed_at: date,
      invited_at: date,
      app_metadata: { provider: 'email' }
    })
  )
  let ready = false
  t.mock.method(database, 'ready', async () => {
    if (!ready) throw { cause: { code: 18, message } }
  })
  t.mock.method(database, 'transaction', async () => {
    throw { code: 121, message }
  })
  const start = (cookie: string) =>
    api(post('auth/begin', '{"operation":"login"}', { Cookie: cookie, 'X-CSRF-Token': 'start' }), ctx)
  const denied = await start('')
  assert.equal(denied.status, 401)
  assert.match(denied.headers.get('X-CRM-Reference') ?? '', /^CRM-H401-[a-f0-9]{8}$/)
  assert.equal(warn.mock.calls[0].arguments[0], 'crm_identity_denied')
  assert.equal(JSON.parse(String(warn.mock.calls[0].arguments[1])).kind, 'session')
  assert.equal(log.mock.callCount(), 0)
  for (const [stage, kind, ref, driverCode] of [
    ['database', 'credentials', 'CRM-D07', 18],
    ['begin', 'validation', 'CRM-B17', 121]
  ] as const) {
    const result = await start('nf_jwt=local.teste.usuario')
    assert.equal(result.status, 503)
    assert.equal(result.headers.get('cache-control'), 'private, no-store')
    assert.equal(result.headers.has('set-cookie'), false)
    const body = await result.text()
    const reference = result.headers.get('X-CRM-Reference') ?? ''
    assert.match(reference, new RegExp('^' + ref + '-[a-f0-9]{8}$'))
    assert.doesNotMatch(body, /credentials|validation|operador|segredo|\.invalid|mongodb:|needsCode/)
    const args = log.mock.calls.at(-1)!.arguments
    assert.equal(args[0], 'crm_api_failed')
    assert.doesNotMatch(JSON.stringify(args), /operador|segredo|\.invalid|mongodb:|nf_jwt|local\.teste/)
    const event = JSON.parse(String(args[1]))
    assert.equal(event.reference, reference)
    assert.equal(event.stage, stage)
    assert.equal(event.kind, kind)
    assert.equal(event.status, 503)
    assert.equal(event.identityStatus, 200)
    assert.equal(event.driverCode, driverCode)
    assert.ok(event.durationMs >= 0 && event.timingsMs.identity >= 0 && event.timingsMs.database >= 0)
    ready = true
  }
  assert.equal(info.mock.callCount(), 0)
})

test('o limite da sessão evita consultar chaves ou iniciar cadastro adicional', async (t) => {
  const now = new Date().toISOString()
  t.mock.method(globalThis, 'fetch', async () =>
    Response.json({
      id: '9fce6b62-bef0-4f44-abc1-89c148b72460',
      confirmed_at: now,
      invited_at: now,
      last_sign_in_at: now,
      app_metadata: { provider: 'email' }
    })
  )
  const user = { _id: agent.id, ...agent, status: 'active', auth_attempts: 1 }
  const tx = {
    collection(name: string) {
      if (name === 'crm_users') return { findOne: async () => user, findOneAndUpdate: async () => user }
      if (name === 'crm_sessions') return { findOneAndUpdate: async () => ({ requests: 101 }) }
      assert.fail('Consulta adicional após o limite.')
    }
  }
  const db = {
    transaction: (fn: (store: typeof tx) => Promise<unknown>) => fn(tx)
  } as unknown as Database
  const token = 'a'.repeat(43)
  const headers = { Cookie: 'nf_jwt=local.teste.usuario; __Host-crm=' + token, 'X-CSRF-Token': digest('csrf/' + token) }
  for (const req of [
    new Request(origin + '/api/entradas', { headers }),
    post('auth/begin', '{"operation":"add"}', headers)
  ]) {
    const result = await auth(req, db, env)
    assert.ok(result instanceof Response)
    assert.equal(result.status, 429)
  }
})

test('a busca exige strings, escopo autorizado e página limitada antes da consulta', async () => {
  for (const payload of [{ query: { value: 'texto' } }, { query: 'texto', limit: 51 }]) {
    const response = await operations(post('busca', JSON.stringify(payload)), forbiddenDb, agent)
    assert.equal(response.status, 422)
  }
  const team = post('busca', JSON.stringify({ query: 'texto', scope: 'team' }))
  assert.equal((await operations(team, forbiddenDb, agent)).status, 403)
})

test('a busca e o painel enviam limites de execução ao servidor de dados', async () => {
  const limits: number[] = []
  const stub = {
    collection: () => ({
      aggregate: (_pipeline: unknown[], options: { maxTimeMS: number }) => {
        limits.push(options.maxTimeMS)
        return { toArray: async () => [{ counts: [], funnel: [], agenda: [], recent: [], agents: [] }] }
      }
    })
  } as unknown as Database
  const day = new Request(origin + '/api/meu-dia?scope=mine')
  assert.equal((await operations(day, stub, agent)).status, 200)
  assert.equal((await operations(post('busca', '{"query":"Nome"}'), stub, agent)).status, 200)
  assert.deepEqual(limits, [4000, 4000])
})
