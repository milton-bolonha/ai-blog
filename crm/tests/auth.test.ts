import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash, generateKeyPairSync, randomBytes, randomUUID, sign } from 'node:crypto'
import { isoCBOR } from '@simplewebauthn/server/helpers'
import { auth } from '../server/auth.js'
import { manageUser } from '../server/admin.js'
import { localDatabase } from '../server/local-db.js'

const host = 'crm.example.test'
const origin = 'https://' + host
const env = { CRM_ORIGIN: origin, SITE_ID: 'test-site' }
const sha = (data: string | Uint8Array) => createHash('sha256').update(data).digest()
const b64 = (data: Uint8Array) => Buffer.from(data).toString('base64url')
const cookie = (res: Response, name: string) =>
  res.headers
    .getSetCookie()
    .find((s) => s.startsWith(name + '='))
    ?.split(';')[0] ?? ''

// Local passkey fixture. The actual SimpleWebAuthn server verifies the responses.
function testPasskey() {
  const { publicKey, privateKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' })
  const { x, y } = publicKey.export({ format: 'jwk' })
  const credential = randomBytes(32)
  const id = b64(credential)
  const publicCOSE = isoCBOR.encode(
    new Map<number, number | Uint8Array>([
      [1, 2],
      [3, -7],
      [-1, 1],
      [-2, Buffer.from(x!, 'base64url')],
      [-3, Buffer.from(y!, 'base64url')]
    ])
  )
  const data = { type: 'public-key', id, rawId: id, clientExtensionResults: {} }
  const client = (type: string, challenge: string, site = origin) =>
    Buffer.from(JSON.stringify({ type, origin: site, challenge }))
  return {
    register(challenge: string) {
      const authData = Buffer.concat([
        sha(host),
        Buffer.from([0x45]),
        Buffer.alloc(4 + 16),
        Buffer.from([0, 32]),
        credential,
        publicCOSE
      ])
      const attestation = isoCBOR.encode(
        new Map<string, string | Map<string, string> | Uint8Array>([
          ['fmt', 'none'],
          ['attStmt', new Map()],
          ['authData', authData]
        ])
      )
      return {
        ...data,
        response: {
          clientDataJSON: b64(client('webauthn.create', challenge)),
          attestationObject: b64(attestation)
        }
      }
    },
    login(challenge: string, site = origin, flags = 5) {
      const clientData = client('webauthn.get', challenge, site)
      const authenticator = Buffer.concat([sha(host), Buffer.from([flags]), Buffer.alloc(4)])
      const signature = sign('sha256', Buffer.concat([authenticator, sha(clientData)]), privateKey)
      return {
        ...data,
        response: {
          clientDataJSON: b64(clientData),
          authenticatorData: b64(authenticator),
          signature: b64(signature)
        }
      }
    }
  }
}

test('Identity + passkeys | local, sem rede nem conta real', async (t) => {
  const { db, close } = await localDatabase()
  t.after(close)
  const id = randomUUID()
  const admin = (...args: string[]) => manageUser(db, env.SITE_ID, [...args, 'owner'])
  const users = db.collection('crm_users')
  const sessions = db.collection('crm_sessions')
  const challenges = db.collection('crm_challenges')
  const grants = db.collection('crm_enrollments')
  let userId = ''
  let initialCode = ''
  const date = new Date().toISOString()
  const identity = {
    id,
    confirmed_at: date,
    invited_at: date,
    last_sign_in_at: date as string | undefined,
    app_metadata: { provider: 'email' }
  }
  t.mock.method(globalThis, 'fetch', async (url: string, options: RequestInit) => {
    assert.equal(url, origin + '/.netlify/identity/user')
    assert.equal(new Headers(options.headers).get('Authorization'), 'Bearer local.teste.usuario')
    return Response.json(identity)
  })
  function call(path: string, body?: object, cookies = '', csrf = body ? 'start' : '', site = origin) {
    return auth(
      new Request(origin + '/api/' + path, {
        method: body ? 'POST' : 'GET',
        body: body ? JSON.stringify(body) : undefined,
        headers: {
          Cookie: ['nf_jwt=local.teste.usuario', cookies].filter(Boolean).join('; '),
          Origin: site,
          'Content-Type': 'application/json',
          ...(csrf ? { 'X-CSRF-Token': csrf } : {})
        }
      }),
      db,
      env
    )
  }
  async function expect(status: number, ...args: Parameters<typeof call>) {
    const result = await call(...args)
    assert.ok(result instanceof Response)
    assert.equal(result.status, status, args[0])
    return result
  }
  async function start(body: object = { operation: 'login' }, session = '', token = 'start') {
    const response = await expect(200, 'auth/begin', body, session, token)
    return readStep(response, session)
  }
  async function readStep(response: Response, session = '') {
    const cookies = [cookie(response, '__Host-crm-step'), session].filter(Boolean).join('; ')
    const { options, csrf, register } = await response.json()
    assert.equal(register ? options.rp.id : options.rpId, host)
    return {
      challenge: options.challenge as string,
      send: async (data: object) => {
        const response = await call('auth/verify', data, cookies, csrf)
        assert.ok(response instanceof Response)
        return response
      },
      verify: (data: object, status = 200) => expect(status, 'auth/verify', data, cookies, csrf)
    }
  }

  await t.test('nega acesso antes de aceitar o convite e de aprovação pelo ID exato', async () => {
    await expect(401, 'me')
    await expect(403, 'auth/begin', { operation: 'login' }, '', 'start', 'https://another.example.test')
    identity.invited_at = ''
    await expect(401, 'auth/begin', { operation: 'login' })
    identity.invited_at = date
    await expect(403, 'auth/begin', { operation: 'login' })
    const created = await admin('create', id, 'manager', 'Gestora')
    const activation = await expect(200, 'auth/begin', { operation: 'login' })
    assert.deepEqual(await activation.json(), { needsCode: true })
    userId = created.id
    assert.ok(created.code)
    initialCode = created.code
    const grant = await grants.findOne({ _id: userId })
    assert.equal(grant?.digest, sha(initialCode).toString('hex'))
    assert.equal(grant?.expires_at - grant?.created_at, 15 * 60_000)
    assert.ok(!JSON.stringify(grant).includes(initialCode))
    await assert.rejects(admin('create', id.toUpperCase(), 'agent', 'Atendimento'), { code: 11000 })
    await assert.rejects(admin('initial', id), (error) =>
      error instanceof Error && error.message.includes('npm run crm:user -- initial ' + userId + ' owner')
    )
    await assert.rejects(
      manageUser(db, 'outro-projeto', ['initial', id, 'owner']),
      /Vínculo ausente ou bloqueado/
    )
    assert.deepEqual(await grants.findOne({ _id: userId }), grant)
    await assert.rejects(manageUser(db, 'outro-projeto', ['block', userId, 'owner']))
    await expect(403, 'auth/begin', { operation: 'enroll', code: randomUUID() })
  })

  const first = testPasskey()
  let session = ''
  let csrf = ''
  const approve = async (reason: 'initial' | 'recovery') => {
    const approved = await admin(reason, userId)
    assert.ok(approved.code)
    return { operation: 'enroll', code: approved.code }
  }
  await t.test('sem data de login, o código continua sendo de uso único e a passkey é obrigatória', async () => {
    identity.last_sign_in_at = undefined
    const approval = await approve('initial')
    const rejected = await expect(403, 'auth/begin', { operation: 'enroll', code: initialCode })
    assert.match(await rejected.text(), /Código inválido ou expirado/)
    const step = await start(approval)
    const next = await step.verify(first.register(step.challenge))
    assert.equal(cookie(next, '__Host-crm'), '')
    await expect(401, 'me')
    await expect(403, 'auth/begin', approval)
    const login = await readStep(next)
    const proof = first.login(login.challenge)
    const results = await Promise.all([login.send(proof), login.send(proof)])
    assert.deepEqual(results.map((response) => response.status).sort(), [200, 403])
    const valid = results.find((response) => response.status === 200)!
    session = cookie(valid, '__Host-crm')
    assert.ok(session)
    assert.match(valid.headers.getSetCookie().join(' '), /Secure; HttpOnly; SameSite=Strict/)
    await login.verify(proof, 403)
    const result = await call('me', undefined, session)
    assert.ok(!(result instanceof Response))
    assert.equal(result.id, userId)
    csrf = result.csrf
    assert.equal(await sessions.countDocuments({ user_id: userId }), 1)
    assert.equal(await grants.countDocuments({ _id: userId }), 0)
    const repeat = await start()
    await repeat.verify(first.login(repeat.challenge, origin, 1), 403)
    identity.last_sign_in_at = date
  })
  await t.test('exige sessão, CSRF, convite e mesmo ID no Google e no GitHub', async () => {
    await expect(401, 'meu-dia', undefined, session, 'token-da-aba-anterior')
    assert.ok(!((await call('meu-dia', undefined, session, csrf)) instanceof Response))
    await expect(403, 'entradas', {}, session, 'invalid')
    identity.id = randomUUID()
    await expect(401, 'me', undefined, session)
    identity.id = id
    for (const provider of ['google', 'github']) {
      identity.app_metadata.provider = provider
      identity.invited_at = ''
      await expect(401, 'me', undefined, session)
      identity.invited_at = date
      identity.id = randomUUID()
      await expect(401, 'me', undefined, session)
      identity.id = id
      const result = await call('entradas', {}, session, csrf)
      assert.ok(!(result instanceof Response))
      assert.equal(result.id, userId)
    }
    identity.app_metadata.provider = 'gitlab'
    await expect(401, 'me', undefined, session)
    identity.app_metadata.provider = 'email'
  })
  await t.test('limites são compartilhados e reiniciam após a janela', async () => {
    await sessions.updateOne({ user_id: userId }, { $set: { requests: 100 } })
    await expect(429, 'me', undefined, session)
    await sessions.updateOne({ user_id: userId }, { $set: { request_window: new Date(Date.now() - 61_000) } })
    assert.ok(!((await call('me', undefined, session)) instanceof Response))
    assert.equal((await sessions.findOne({ user_id: userId }))?.requests, 1)
    await users.updateOne({ _id: userId }, { $set: { auth_attempts: 24 } })
    await expect(429, 'auth/begin', { operation: 'login' })
    await users.updateOne({ _id: userId }, { $set: { auth_window: new Date(Date.now() - 301_000) } })
  })
  await t.test('nega desafio expirado, origem divergente e ausência de verificação local', async () => {
    const expired = await start()
    assert.equal((await users.findOne({ _id: userId }))?.auth_attempts, 1)
    await challenges.updateMany({ user_id: userId }, { $set: { expires_at: new Date(Date.now() - 60_000) } })
    await expired.verify(first.login(expired.challenge), 403)
    const badOrigin = await start()
    await badOrigin.verify(first.login(badOrigin.challenge, 'https://example.test'), 403)
    await badOrigin.verify(first.login(badOrigin.challenge), 403)
    const noUV = await start()
    await noUV.verify(first.login(noUV.challenge, origin, 1), 403)
  })
  await t.test('cadastro de reserva e revogação exigem nova confirmação', async () => {
    const second = testPasskey()
    const check = await start({ operation: 'add' }, session, csrf)
    const next = await readStep(await check.verify(first.login(check.challenge)), session)
    await next.verify(second.register(next.challenge))
    const keys = await (await expect(200, 'auth/passkeys', undefined, session, csrf)).json()
    assert.equal(keys.length, 2)
    assert.deepEqual(Object.keys(keys[0]).sort(), ['createdAt', 'id', 'lastUsedAt'])
    const revoke = await start({ operation: 'remove', target: keys[0].id }, session, csrf)
    await revoke.verify(second.login(revoke.challenge))
    await expect(401, 'me', undefined, session)
  })
  await t.test('recuperação invalida credenciais e sessão anterior', async () => {
    await assert.rejects(approve('initial'))
    await assert.rejects(admin('block', userId), /gestor ativo/)
    await assert.rejects(admin('role', userId, 'agent'), /gestor ativo/)
    await approve('recovery')
    const response = await expect(200, 'auth/begin', { operation: 'login' })
    assert.deepEqual(await response.json(), { needsCode: true })
    assert.equal(await db.collection('crm_passkeys').countDocuments({ revoked_at: null }), 0)
  })
  await t.test('uma sessão encerrada, expirada ou de usuário bloqueado não abre o painel', async () => {
    const token = await approve('recovery')
    const credential = testPasskey()
    const register = await start(token)
    const next = await register.verify(credential.register(register.challenge))
    const login = await readStep(next)
    session = cookie(await login.verify(credential.login(login.challenge)), '__Host-crm')
    const me = await call('me', undefined, session)
    assert.ok(!(me instanceof Response))
    await start({ operation: 'add' }, session, me.csrf)
    await expect(403, 'auth/logout', {}, session, 'wrong-token')
    await expect(200, 'auth/logout', {}, session, me.csrf)
    await expect(401, 'me', undefined, session)
    assert.equal(await challenges.countDocuments({ user_id: userId }), 0)
    const again = await start()
    session = cookie(await again.verify(credential.login(again.challenge)), '__Host-crm')
    await sessions.updateOne(
      { user_id: userId },
      { $set: { last_used_at: new Date(Date.now() - 31 * 60_000) } }
    )
    await expect(401, 'me', undefined, session)
    const other = await admin('create', randomUUID(), 'manager', 'Gestor 2')
    await assert.rejects(admin('block', userId), /gestor ativo/)
    await users.updateOne({ _id: other.id }, { $set: { status: 'active' } })
    const current = await start()
    session = cookie(await current.verify(credential.login(current.challenge)), '__Host-crm')
    await admin('role', userId, 'agent')
    await expect(401, 'me', undefined, session)
    assert.equal((await users.findOne({ _id: userId }))?.role, 'agent')
    await admin('block', userId)
    await expect(403, 'auth/begin', { operation: 'login' })
    await assert.rejects(approve('recovery'))
  })
  await t.test('revogação administrativa cancela o código e registra a operação sem o segredo', async () => {
    const created = await admin('create', randomUUID(), 'agent', 'Atendente')
    await admin('revoke', created.id)
    assert.equal(await grants.countDocuments({ _id: created.id }), 0)
    assert.equal((await users.findOne({ _id: created.id }))?.status, 'pending')
    const log = await db.collection('crm_auth_log').find({ user_id: created.id }).toArray()
    assert.equal(log.length, 2)
    assert.ok(log.some((event) => event.action === 'revoke:owner'))
    assert.ok(!JSON.stringify(log).includes(created.code!))
  })
  await t.test('operações concorrentes preservam pelo menos um gestor do projeto', async () => {
    const manager = await admin('create', randomUUID(), 'manager', 'Gestor 3')
    await users.updateOne({ _id: manager.id }, { $set: { status: 'active' } })
    const filter = { role: 'manager', status: 'active', project_id: env.SITE_ID }
    const [a, b] = await users.find(filter).toArray()
    const results = await Promise.allSettled([admin('block', a._id), admin('role', b._id, 'agent')])
    assert.equal(results.filter((r) => r.status === 'fulfilled').length, 1)
    assert.equal(await users.countDocuments(filter), 1)
  })
})
