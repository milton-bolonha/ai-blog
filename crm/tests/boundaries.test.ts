import business from '../../content/settings/business.json' with { type: 'json' }
import { strict as assert } from 'node:assert'
import test from 'node:test'
import { activationIssue, permitted, relyingParty } from '../server/environment.js'
import { auth } from '../server/auth.js'
import { checkRequest, privateRoutes, protect } from '../server/handler.js'
import type { Database } from '../server/db.js'
import { answer, availableModel, classify, infer, tags } from '../src/assistant-commands.js'
import type { Day } from '../shared.js'

const env = {
  CRM_ENABLED: 'true',
  CRM_SITE_ID: 'private',
  SITE_ID: 'private',
  CRM_ORIGIN: business.siteUrl
}
const ctx = {
  site: { id: 'private' },
  deploy: { id: 'production-test', context: 'production', published: true }
}
const url = new URL(env.CRM_ORIGIN + '/api/me')
test('visitante não tem ficha, sessão ou papel de gestão e não acorda o banco', async () => {
  const db = new Proxy({} as Database, { get: () => assert.fail('acesso anônimo ao banco') })
  for (const path of ['me', 'meu-dia', 'entradas', 'auth/passkeys', 'sincronizacao']) {
    const req = new Request(env.CRM_ORIGIN + '/api/' + path, { headers: { 'X-Role': 'manager' } })
    const result = await auth(req, db, env)
    assert.ok(result instanceof Response)
    assert.equal(result.status, 401)
    assert.deepEqual(Object.keys(await result.json()), ['error'])
  }
})
test('o domínio da passkey é extraído da origem HTTPS exata, inclusive em subdomínios', () => {
  for (const domain of ['example.test', 'crm.example.test', 'painel-2.example.test']) {
    const origin = 'https://' + domain
    assert.deepEqual(relyingParty(origin), { origin, rpID: domain })
    assert.equal(activationIssue({ ...env, CRM_ORIGIN: origin }, ctx), 'CRM_ORIGIN')
  }
})
test('origem inválida bloqueia a ativação das Functions e o acesso direto à API', async () => {
  const db = new Proxy({} as Database, { get: () => assert.fail('acesso ao banco') })
  for (const origin of [
    undefined,
    '',
    'crm.example.test',
    'http://crm.example.test',
    'https://127.0.0.1',
    'https://crm..example.test',
    'https://user@crm.example.test',
    ...['/', '/login', ':443', ':3002', '?x', '#x', '.'].map((part) => env.CRM_ORIGIN + part)
  ]) {
    const invalid = { ...env, CRM_ORIGIN: origin }
    assert.equal(activationIssue(invalid, ctx), 'CRM_ORIGIN')
    const result = await auth(new Request(url), db, invalid)
    assert.ok(result instanceof Response)
    assert.equal(result.status, 403)
  }
})
test('produção exige o projeto selecionado, origem HTTPS e deploy publicado', () => {
  assert.equal(activationIssue(env, ctx, url), null)
  assert.equal(activationIssue({ ...env, CRM_ENABLED: undefined }, ctx), 'CRM_ENABLED')
  assert.equal(activationIssue({ ...env, SITE_ID: 'outro' }, ctx), 'CRM_SITE_ID')
  assert.equal(activationIssue(env, ctx, new URL('https://example.test')), 'origin')
  assert.equal(activationIssue(env, { ...ctx, deploy: { ...ctx.deploy, published: false } }), 'deployment')
  assert.equal(permitted(env, ctx, url), true)
  assert.equal(permitted({ ...env, CRM_ENABLED: 'false' }, ctx, url), false)
  assert.equal(permitted({ ...env, CRM_ORIGIN: 'https://example.test' }, ctx, url), false)
  assert.equal(permitted(env, { ...ctx, site: { id: 'other' } }, url), false)
  assert.equal(permitted(env, { ...ctx, deploy: { ...ctx.deploy, context: 'deploy-preview' } }, url), false)
  assert.equal(permitted(env, { ...ctx, deploy: { ...ctx.deploy, published: false } }, url), false)
  assert.equal(permitted(env, ctx, new URL('https://example.test/api/me')), false)
})
test('proteção HTTP rejeita origem cruzada, corpo excessivo mesmo sem tamanho declarado e tipo incorreto', async () => {
  const check = async (body: string, origin = env.CRM_ORIGIN, type = 'application/json') => {
    const req = new Request(url, { method: 'POST', body, headers: { 'Content-Type': type, Origin: origin } })
    const validation = await checkRequest(req, env.CRM_ORIGIN)
    if (!validation) assert.equal(await req.text(), body)
    return validation?.status
  }
  assert.equal(await check('{}'), undefined)
  assert.equal(await check('{}', 'https://example.test'), 403)
  assert.equal(await check('{}', env.CRM_ORIGIN, 'text/plain'), 415)
  assert.equal(await check('x'.repeat(32769)), 413)
  const sibling = new Request(url, { headers: { 'Sec-Fetch-Site': 'same-site' } })
  assert.equal((await checkRequest(sibling, env.CRM_ORIGIN))?.status, 403)
  const response = protect(Response.json({}))
  assert.equal(response.headers.get('cross-origin-resource-policy'), 'same-origin')
  assert.match(response.headers.get('content-security-policy') ?? '', /frame-ancestors 'none'/)
  assert.equal(response.headers.get('cache-control'), 'private, no-store')
  assert.equal(response.headers.has('access-control-allow-origin'), false)
})
test('a API de recebimento privado revela apenas a data da última entrada', async () => {
  const stamp = '2026-01-02T11:00:00Z'
  const db = {
    collection(name: string) {
      assert.equal(name, 'crm_forms_sync')
      return { findOne: async () => ({ last_import: stamp, source_site: 'privado' }) }
    }
  } as unknown as Database
  for (const role of ['agent', 'manager'] as const) {
    const user = { id: 'test', csrf: 'secret', role, name: 'Teste' }
    const endpoint = env.CRM_ORIGIN + '/api/sincronizacao'
    const state = await privateRoutes(new Request(endpoint), db, user)
    assert.deepEqual(await state.json(), { lastImport: stamp })
    for (const action of ['manual', 'reconciliar']) {
      const req = new Request(endpoint + '/' + action, { method: 'POST' })
      assert.equal((await privateRoutes(req, db, user)).status, 404)
    }
  }
})

test('assistente não consulta a Prompt API sem suporte explícito a português', async () => {
  let probes = 0
  const api = {
    availability: async () => {
      probes++
      return 'available'
    },
    create: async () => assert.fail('sessão inesperada')
  }
  for (const supportedLanguages of [undefined, ['de', 'en', 'es', 'fr', 'ja']]) {
    const model = await availableModel({ ...api, supportedLanguages })
    assert.equal(model, null)
    assert.equal(await infer('Quais são as pendências fora do prazo?', model), '#atrasados')
    assert.equal(await infer('pergunta desconhecida', model), null)
  }
  assert.equal(probes, 0)
})
test('assistente só cria sessão para português já disponível e mantém o idioma anunciado', async () => {
  for (const language of ['pt', 'pt-BR']) {
    const options = {
      expectedInputs: [{ type: 'text', languages: [language] }],
      expectedOutputs: [{ type: 'text', languages: [language] }]
    }
    let sessions = 0
    const api = {
      supportedLanguages: ['en', language],
      availability: async (request: object) => {
        assert.deepEqual(request, options)
        return 'available'
      },
      create: async (request: object) => {
        sessions++
        assert.ok('signal' in request && request.signal instanceof AbortSignal)
        assert.deepEqual(request, { ...options, signal: request.signal })
        return { prompt: async () => '#resumo', destroy: () => {} }
      }
    }
    assert.equal(await availableModel({ ...api, availability: async () => 'downloadable' }), null)
    const model = await availableModel(api)
    assert.ok(model)
    assert.equal(await infer('Apagar oportunidades', model), null)
    assert.equal(await infer('O que tenho para hoje?', model), '#hoje')
    assert.equal(sessions, 0)
    assert.equal(await infer('pergunta desconhecida', model), '#resumo')
    assert.equal(sessions, 1)
  }
})
test('assistente interpreta as seis funções e só usa totais da seleção autorizada', async () => {
  const day: Day = {
    agenda: [],
    recent: [],
    agents: [],
    counts: { new: 1, today: 4, overdue: 2, proposals: 3 },
    funnel: { conversation: 0, proposal: 2, negotiation: 1, won: 1, lost: 0 }
  }
  for (const tag of tags) assert.equal(classify(tag), tag)
  assert.equal(answer(classify('Quais os retornos de hoje?'), day).filter, 'today')
  assert.equal(answer(classify('O que está atrasado?'), day).filter, 'overdue')
  assert.equal(answer(classify('Como está o funil de vendas?'), day).board, true)
  assert.equal(classify('Apagar oportunidades'), null)
  assert.equal(classify('Quantos pedidos sem responsável?'), '#novas')
  assert.equal(classify('Ver orçamentos em aberto'), '#propostas')
  assert.equal(classify('Pendências fora do prazo'), '#atrasados')
  assert.equal(classify('Por onde começar?'), '#resumo')
  assert.equal(await infer('pergunta desconhecida', null), null)
  let released = false
  const model = {
    create: async () => ({
      prompt: async () => '<script>ação</script>',
      destroy: () => {
        released = true
      }
    })
  }
  assert.equal(await infer('pergunta desconhecida', model), null)
  assert.ok(released)
})
