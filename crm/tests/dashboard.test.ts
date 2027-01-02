import assert from 'node:assert/strict'
import test from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { team, visible } from '../server/operations-policy.js'
import { IntakeStatus, SiteRequests } from '../src/Dashboard.js'
import { infer } from '../src/assistant-commands.js'

const manager = { id: 'gestao', name: 'Teste', role: 'manager' as const, csrf: 'test' }
const agent = { ...manager, id: 'atendente', role: 'agent' as const }
const sync = { lastImport: null }
const go = () => {}

test('a fila comum inclui novas entradas sem responsável no escopo pessoal de ambos os perfis', () => {
  for (const user of [manager, agent]) {
    const allOwners = team(user, 'mine')
    assert.deepEqual(visible(user, true, allOwners), {
      $or: [{ owner_id: user.id }, { status: 'new', owner_id: null }]
    })
    assert.deepEqual(visible(user, false, allOwners), { owner_id: user.id })
  }
  assert.throws(() => team(agent, 'team'))
  assert.deepEqual(visible(manager, true, team(manager, 'team')), {})
})

test('a gestão vê o caminho para recuperar o CSV e a equipe vê a fila compartilhada', () => {
  const empty = renderToStaticMarkup(createElement(IntakeStatus, { sync, manager: true, go }))
  assert.match(empty, /Como importar o histórico/)
  const received = renderToStaticMarkup(
    createElement(IntakeStatus, { sync: { lastImport: '2025-01-20T13:15:00Z' }, manager: true, go })
  )
  assert.match(received, /Última entrada no CRM/)
  assert.doesNotMatch(received, /Como importar o histórico/)
  const account = (me: typeof manager | typeof agent) =>
    renderToStaticMarkup(createElement(SiteRequests, { me, sync, go }))
  assert.match(account(manager), /npm run forms:import --/)
  assert.match(account(agent), /Abrir fila de novos pedidos/)
  assert.doesNotMatch(account(agent), /importar o histórico|forms:import/i)
})

test('atalhos e perguntas reconhecidas localmente não consultam a API de idioma', async (t) => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'LanguageModel')
  let reads = 0
  Object.defineProperty(globalThis, 'LanguageModel', {
    configurable: true,
    get() {
      reads++
      return undefined
    }
  })
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'LanguageModel', original)
    else Reflect.deleteProperty(globalThis, 'LanguageModel')
  })
  assert.equal(await infer('#novas'), '#novas')
  assert.equal(await infer('Quantos pedidos sem responsável?'), '#novas')
  assert.equal(await infer('Apagar entradas'), null)
  assert.equal(reads, 0)
  assert.equal(await infer('pergunta desconhecida'), null)
  assert.equal(reads, 1)
})
