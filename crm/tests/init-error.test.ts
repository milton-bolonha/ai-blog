import assert from 'node:assert/strict'
import test from 'node:test'
import { describeInitFailure } from '../scripts/init-error.js'
import { ConfigurationError, databaseFailure, loginReference } from '../server/db-failure.js'

test('o diagnóstico de produção não reflete campos livres nem segredos do driver', () => {
  const secret = 'mongodb://user:secret@private.invalid/banco'
  for (const [error, kind, ref] of [
    [new ConfigurationError(secret, 'project'), 'project', '06'],
    [new ConfigurationError(secret, 'uri_missing'), 'uri_missing', '01'],
    [{ code: 8000, message: 'bad auth ' + secret }, 'credentials', '07'],
    [{ cause: { code: 13, message: secret } }, 'permission', '08'],
    [{ reason: { servers: new Map([[secret, { error: { code: 'ENOTFOUND' } }]]) } }, 'dns', '09'],
    [{ name: 'MongoServerSelectionError', message: secret }, 'selection', '16'],
    [{ code: 121, message: secret }, 'validation', '17'],
    [{ code: 251, message: secret }, 'transaction', '18'],
    [{ code: secret, name: secret, message: secret }, 'unknown', '20']
  ] as const) {
    const failure = databaseFailure(error)
    assert.equal(failure.kind, kind)
    assert.equal(loginReference('database', failure.kind), 'CRM-D' + ref)
    assert.equal(loginReference('begin', failure.kind), 'CRM-B' + ref)
    assert.equal(loginReference('request', failure.kind), 'CRM-00')
    assert.doesNotMatch(JSON.stringify(failure), /secret|private\.invalid|mongodb:/)
  }
})

test('diagnóstico identifica causas internas sem expor a URI ou a mensagem do driver', () => {
  const message = 'mongodb://usuario:segredo@host.invalid/'
  for (const [code, expected] of [
    [13, /Permissão/], [18, /autenticação/], ['ENOTFOUND', /DNS/],
    ['ETIMEDOUT', /rede/], ['CERT_HAS_EXPIRED', /TLS/], [121, /validação/]
  ] as const) {
    const servers = new Map([['host.invalid', { error: { cause: { code, message } } }]])
    const result = describeInitFailure({ name: 'MongoServerSelectionError', reason: { servers } })
    assert.match(result, expected)
    assert.doesNotMatch(result, /segredo|host\.invalid|mongodb:\/\//)
  }
  const error: { cause?: unknown; message: string } = { message }
  error.cause = error
  assert.match(describeInitFailure(error), /sem código reconhecido/)
})

test('código genérico do Atlas distingue credenciais, permissão e falhas desconhecidas', () => {
  for (const [text, expected] of [
    ['bad auth : Authentication failed.', /autenticação \(8000\)/],
    ['not authorized on banco', /Permissão negada \(8000\)/],
    ['Unauthorized', /Permissão negada \(8000\)/],
    ['unknown auth mechanism', /retornou o código 8000/]
  ] as const) {
    const message = text + ' mongodb://usuario:segredo@host.invalid/'
    const result = describeInitFailure({ cause: { code: 8000, message } })
    assert.match(result, expected)
    assert.doesNotMatch(result, /segredo|host\.invalid|mongodb:\/\//)
  }
})

test('alerta remoto 80 é diferente de validade, nome e cadeia do certificado', () => {
  const secret = 'mongodb://usuario:segredo@host.invalid/'
  for (const cause of [
    { code: 'ERR_SSL_TLSV1_ALERT_INTERNAL_ERROR', message: secret },
    { message: 'SSL alert number 80 ' + secret },
    { message: 'tlsv1 alert internal error ' + secret }
  ]) {
    const result = describeInitFailure({ name: 'MongoServerSelectionError', cause })
    assert.match(result, /alerta 80.*IP público/)
    assert.doesNotMatch(result, /relógio|validade|segredo|host\.invalid/)
  }
  assert.match(describeInitFailure({ code: 'CERT_NOT_YET_VALID' }), /validade/)
  assert.match(describeInitFailure({ code: 'ERR_TLS_CERT_ALTNAME_INVALID' }), /divergência/)
  assert.match(describeInitFailure({ code: 'SELF_SIGNED_CERT_IN_CHAIN' }), /Cadeia/)
})
