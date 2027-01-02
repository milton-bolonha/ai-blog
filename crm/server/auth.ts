import { readCookie, verifyIdentity } from './identity.js'
import { relyingParty } from './environment.js'
import type { RecordStage } from './diagnostics.js'
import { z } from 'zod'
import type { Database, Store } from './db.js'
import type { Env, Session } from './handler.js'
import {
  audit,
  checkKey,
  digest,
  endSessions,
  issue,
  registerKey,
  secret,
  type Challenge,
  type RelyingParty
} from './auth-keys.js'

const SESSION = '__Host-crm'
const TICKET = '__Host-crm-step'
const EXPIRED = 'Entre novamente para continuar.'
const DENIED = 'Acesso não autorizado. Confira o convite e a liberação com a gestão.'
const FAILURE = 'Não foi possível confirmar a chave. Reinicie a verificação.'
const begin = z.discriminatedUnion('operation', [
  z.strictObject({ operation: z.literal('login') }),
  z.strictObject({ operation: z.literal('enroll'), code: z.uuid() }),
  z.strictObject({ operation: z.literal('add') }),
  z.strictObject({ operation: z.literal('remove'), target: z.uuid() })
])
const proof = {
  id: z.string().regex(/^[A-Za-z0-9_-]{1,1500}$/),
  rawId: z.string(),
  type: z.literal('public-key'),
  clientExtensionResults: z.record(z.string(), z.unknown()),
  authenticatorAttachment: z.enum(['platform', 'cross-platform']).optional()
}
const registration = z
  .strictObject({
    ...proof,
    response: z.strictObject({
      clientDataJSON: z.string(),
      attestationObject: z.string(),
      transports: z
        .array(z.enum(['ble', 'cable', 'hybrid', 'internal', 'nfc', 'smart-card', 'usb']))
        .optional(),
      publicKeyAlgorithm: z.number().optional(),
      publicKey: z.string().optional(),
      authenticatorData: z.string().optional()
    })
  })
  .refine((body) => body.id === body.rawId)
const assertion = z
  .strictObject({
    ...proof,
    response: z.strictObject({
      clientDataJSON: z.string(),
      authenticatorData: z.string(),
      signature: z.string(),
      userHandle: z.string().optional()
    })
  })
  .refine((body) => body.id === body.rawId)

const cookie = (key: string, value: string, age: number) =>
  key + '=' + value + '; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=' + age
const clear = (key: string) => cookie(key, '', 0)
const error = (status: number, message: string) => Response.json({ error: message }, { status })
const csrfOf = (token: string) => digest('csrf/' + token)

function readToken(req: Request, name: string) {
  const value = readCookie(req, name)
  return value && /^[A-Za-z0-9_-]{43}$/.test(value) ? value : null
}

function success(data: object, ...cookies: string[]) {
  const response = Response.json(data)
  for (const value of cookies) response.headers.append('Set-Cookie', value)
  return response
}

async function deny(tx: Store, id: string, message = FAILURE) {
  await audit(tx, id, 'passkey_denied')
  return error(403, message)
}

type Context = {
  rp: RelyingParty
  identity: string
  project: string
  signedInAt: number | null
  mark?: RecordStage
}
type Member = {
  _id: string
  name: string
  role: Session['role']
  status: 'pending' | 'active' | 'blocked'
  project_id: string
  identity_id: string
  auth_attempts: number
}

const identityFilter = (ctx: Context) => ({ identity_id: ctx.identity, project_id: ctx.project })

// As janelas e os contadores são compartilhados entre todas as funções.
function budget(window: string, count: string, duration: number, now: Date) {
  const reset = { $lt: [{ $ifNull: ['$' + window, new Date(0)] }, new Date(now.getTime() - duration)] }
  return {
    [window]: { $cond: [reset, now, '$' + window] },
    [count]: { $cond: [reset, 1, { $add: ['$' + count, 1] }] }
  }
}

async function readSession(tx: Store, user: Member, token: string): Promise<Session | Response> {
  if (user.status !== 'active') return error(401, EXPIRED)
  const now = new Date()
  // TTL remove registros em segundo plano. A autorização sempre verifica os dois prazos.
  const session = await tx.collection('crm_sessions').findOneAndUpdate(
    {
      _id: digest(token),
      user_id: user._id,
      last_used_at: { $gt: new Date(now.getTime() - 30 * 60_000) },
      expires_at: { $gt: now }
    },
    [{ $set: { last_used_at: now, ...budget('request_window', 'requests', 60_000, now) } }],
    { session: tx.session, returnDocument: 'after' }
  )
  if (!session) return error(401, EXPIRED)
  if (session.requests > 100) return error(429, 'Aguarde um minuto antes de tentar de novo.')
  const key = await tx
    .collection('crm_passkeys')
    .findOne(
      { _id: session.passkey_id, user_id: user._id, revoked_at: null },
      { session: tx.session, projection: { _id: 1 } }
    )
  if (!key) return error(401, EXPIRED)
  return { id: user._id, name: user.name, role: user.role, csrf: csrfOf(token) }
}

async function logout(db: Database, ctx: Context, token: string | null, ticket: string | null) {
  if (token || ticket) {
    await db.transaction(async (tx) => {
      const options = { session: tx.session }
      const user = await tx.collection('crm_users').findOne(identityFilter(ctx), options)
      if (!user) return
      if (ticket)
        await tx.collection('crm_challenges').deleteOne({ _id: digest(ticket), user_id: user._id }, options)
      if (token && (await endSessions(tx, user._id, digest(token)))) await audit(tx, user._id, 'logout')
    })
  }
  return success({ ok: true }, clear(SESSION), clear(TICKET))
}

function prompt(result: Awaited<ReturnType<typeof issue>>) {
  return result ? success(result.prompt, cookie(TICKET, result.ticket, 300)) : error(403, FAILURE)
}

async function openStep(tx: Store, ctx: Context, user: Member, session: string | null, body: unknown) {
  const data = begin.safeParse(body)
  if (!data.success) return error(400, FAILURE)
  const { operation } = data.data
  if (operation === 'add' || operation === 'remove') {
    if (!session || user.status !== 'active') return error(401, EXPIRED)
    ctx.mark?.('challenge')
    return prompt(
      await issue(
        tx,
        ctx.rp,
        user._id,
        operation,
        session,
        data.data.operation === 'remove' ? data.data.target : null
      )
    )
  }
  // Sem data do Identity, o cadastro ainda exige aprovação de 15 minutos
  // e a sessão só nasce após a verificação de um desafio novo da passkey.
  if (ctx.signedInAt !== null) {
    const age = Date.now() - ctx.signedInAt
    if (age < -30_000 || age > 15 * 60_000) {
      ctx.mark?.('freshness', age < 0 ? 'future' : 'stale')
      return error(401, EXPIRED)
    }
  }
  if (data.data.operation === 'enroll') {
    ctx.mark?.('approval')
    if (user.status !== 'pending') return deny(tx, user._id)
    const options = { session: tx.session }
    const approval = await tx
      .collection('crm_enrollments')
      .findOne({ _id: user._id, digest: digest(data.data.code), expires_at: { $gt: new Date() } }, options)
    if (!approval) {
      ctx.mark?.('approval', 'code_invalid')
      return deny(tx, user._id, 'Código inválido ou expirado. Use o código mais recente ou peça outro à gestão.')
    }
    await tx.collection('crm_challenges').deleteMany({ user_id: user._id, operation: 'enroll' }, options)
    await audit(tx, user._id, 'enrollment_started')
    ctx.mark?.('challenge')
    return prompt(await issue(tx, ctx.rp, user._id, 'enroll'))
  }
  ctx.mark?.('challenge')
  const step = await issue(tx, ctx.rp, user._id, 'login')
  if (!step && user.status === 'pending') return success({ needsCode: true })
  return prompt(step)
}

async function verifyStep(
  tx: Store,
  ctx: Context,
  user: Member,
  session: string | null,
  ticket: string,
  csrf: string,
  body: unknown
) {
  const options = { session: tx.session }
  const id = user._id
  ctx.mark?.('ticket')
  // Uma tentativa com prova inválida também consome o desafio.
  const attempt = await tx.collection<Challenge>('crm_challenges').findOneAndDelete(
    {
      _id: digest(ticket),
      csrf_hash: digest(csrf),
      user_id: id,
      expires_at: { $gt: new Date() },
      session_hash: { $in: [null, session] }
    },
    options
  )
  if (!attempt) return deny(tx, id)
  const { operation } = attempt
  if (operation !== 'login' && operation !== 'enroll' && (!session || session !== attempt.session_hash))
    return deny(tx, id)
  if (operation === 'enroll' || operation === 'backup') {
    ctx.mark?.('register')
    const result = registration.safeParse(body)
    if (!result.success) return deny(tx, id)
    if (operation === 'enroll') {
      const grant = await tx
        .collection('crm_enrollments')
        .deleteOne({ _id: id, expires_at: { $gt: new Date() } }, options)
      if (!grant.deletedCount || user.status !== 'pending') return deny(tx, id)
    }
    const registered = await registerKey(tx, ctx.rp, id, attempt.challenge, result.data)
    if (!registered) return deny(tx, id)
    await audit(tx, id, 'key_registered')
    if (operation === 'backup') return success({ ok: true }, clear(TICKET))
    // A new account only becomes active after a real assertion with the enrolled key.
    return prompt(await issue(tx, ctx.rp, id, 'login'))
  }
  ctx.mark?.('assertion')
  const result = assertion.safeParse(body)
  if (!result.success) return deny(tx, id)
  if (
    result.data.response.userHandle &&
    result.data.response.userHandle !== Buffer.from(id).toString('base64url')
  )
    return deny(tx, id)
  const key = await checkKey(tx, ctx.rp, id, attempt, result.data)
  if (!key) return deny(tx, id)
  if (operation === 'add') {
    return prompt(await issue(tx, ctx.rp, id, 'backup', session))
  }
  if (operation === 'remove') {
    if (!attempt.target) return deny(tx, id)
    const removed = await tx
      .collection('crm_passkeys')
      .updateOne(
        { _id: attempt.target, user_id: id, revoked_at: null },
        { $set: { revoked_at: new Date() } },
        options
      )
    if (!removed.matchedCount) return deny(tx, id)
    await endSessions(tx, id)
    await audit(tx, id, 'key_revoked')
    return success({ signedOut: true }, clear(SESSION), clear(TICKET))
  }
  ctx.mark?.('save_session')
  if (user.status === 'pending') {
    await tx.collection('crm_users').updateOne({ _id: id }, { $set: { status: 'active' } }, options)
    await endSessions(tx, id)
    await audit(tx, id, 'access_changed')
  } else if (session) await endSessions(tx, id, session)
  const token = secret()
  const now = new Date()
  await tx.collection('crm_sessions').insertOne(
    {
      _id: digest(token),
      user_id: id,
      passkey_id: key,
      created_at: now,
      last_used_at: now,
      expires_at: new Date(now.getTime() + 8 * 60 * 60_000),
      request_window: now,
      requests: 0
    },
    options
  )
  await audit(tx, id, 'login')
  return success({ ok: true }, clear(TICKET), cookie(SESSION, token, 28800))
}

async function step(
  req: Request,
  db: Database,
  ctx: Context,
  verify: boolean,
  token: string | null,
  ticket: string | null
) {
  const csrf = req.headers.get('X-CSRF-Token')
  if (!csrf || (verify && !ticket)) return error(403, FAILURE)
  const body: unknown = await req.json().catch(() => null)
  return db.transaction(async (tx) => {
    ctx.mark?.('member')
    const user = await tx
      .collection<Member>('crm_users')
      .findOneAndUpdate(
        { ...identityFilter(ctx), status: { $in: ['active', 'pending'] } },
        [{ $set: budget('auth_window', 'auth_attempts', 5 * 60_000, new Date()) }],
        { session: tx.session, returnDocument: 'after' }
      )
    if (!user) {
      ctx.mark?.('member', 'binding')
      return error(403, DENIED)
    }
    if (user.auth_attempts > 24) {
      ctx.mark?.('member', 'rate_limit')
      return error(429, 'Aguarde cinco minutos antes de tentar de novo.')
    }
    let session: string | null = null
    if (token && (verify || csrf === csrfOf(token))) {
      ctx.mark?.('session')
      const active = await readSession(tx, user, token)
      if (active instanceof Response && active.status === 429) return active
      if (!(active instanceof Response)) session = digest(token)
    }
    if (!verify && !session && csrf !== 'start') return error(403, EXPIRED)
    const response =
      verify && ticket
        ? await verifyStep(tx, ctx, user, session, ticket, csrf, body)
        : await openStep(tx, ctx, user, session, body)
    if (response.ok) ctx.mark?.('commit')
    return response
  })
}

export async function auth(
  req: Request,
  db: Database,
  env: Env,
  onStage?: RecordStage
): Promise<Session | Response> {
  const project = env.SITE_ID
  const rp = relyingParty(env.CRM_ORIGIN)
  const url = new URL(req.url)
  if (!project || !rp || url.origin !== rp.origin) return error(403, DENIED)
  const { origin } = rp
  const post = req.method === 'POST'
  if (req.method !== 'GET' && !post) return error(405, DENIED)
  if (
    post &&
    (req.headers.get('origin') !== origin ||
      !/^application\/json(?:;|$)/i.test(req.headers.get('content-type') ?? ''))
  )
    return error(403, DENIED)
  const token = readToken(req, SESSION)
  const ticket = readToken(req, TICKET)
  const path = url.pathname
  const exiting = post && path === '/api/auth/logout'
  const verifying = post && path === '/api/auth/verify'
  const isStep = verifying || (post && path === '/api/auth/begin')
  if (!token && !isStep && !exiting) return error(401, EXPIRED)
  // Só /me inicia uma aba sem o token da sessão. Verificar antes de acionar
  // Identity ou o banco impede que pedidos inválidos renovem a sessão.
  const supplied = req.headers.get('X-CSRF-Token')
  const sessionMatches = token !== null && supplied === csrfOf(token)
  if (verifying) {
    // Cada desafio tem um segredo distinto, conferido e consumido na transação.
    if (!ticket || !supplied || !/^[A-Za-z0-9_-]{43}$/.test(supplied)) return error(403, FAILURE)
  } else if (post) {
    const initial = supplied === 'start' && (isStep || (exiting && !token))
    if (!initial && !sessionMatches) return error(403, EXPIRED)
    if (exiting && !token && !ticket) return success({ ok: true }, clear(SESSION), clear(TICKET))
  } else if (!sessionMatches && (path !== '/api/me' || supplied !== null)) {
    return error(401, EXPIRED)
  }
  onStage?.('identity')
  const identity = await verifyIdentity(req, origin)
  if ('issue' in identity) {
    if (exiting) return success({ ok: true }, clear(SESSION), clear(TICKET))
    onStage?.('identity', identity.issue, identity.status)
    if (identity.issue === 'unavailable')
      return error(503, 'Não foi possível consultar o Netlify Identity. Tente novamente em instantes.')
    if (isStep && identity.issue === 'invitation')
      return error(401, 'Use a conta que recebeu o convite e confirme o e-mail antes de entrar.')
    if (isStep && identity.issue === 'provider')
      return error(401, 'O Identity não informou um provedor aceito. Confira o provedor da conta convidada.')
    if (isStep && identity.issue === 'signin_time')
      return error(401, 'O Identity retornou uma data de login inválida. Entre novamente.')
    if (isStep && (identity.issue === 'identity_id' || identity.issue === 'profile'))
      return error(401, 'O Identity não identificou a conta. Confira o usuário em Identity → Users.')
    return error(401, isStep ? 'Entre com a conta convidada antes de continuar a ativação.' : EXPIRED)
  }
  const ctx = {
    rp,
    identity: identity.id,
    project,
    signedInAt: identity.signedInAt,
    mark: onStage
  }
  onStage?.('database', undefined, identity.status)
  await db.ready?.(onStage)
  onStage?.(exiting ? 'logout' : verifying ? 'verify' : isStep ? 'begin' : 'session')
  if (exiting) return logout(db, ctx, token, ticket)
  if (isStep) return step(req, db, ctx, verifying, token, ticket)
  if (!token) return error(401, EXPIRED)
  return db.transaction(async (tx) => {
    const user = await tx
      .collection<Member>('crm_users')
      .findOne(identityFilter(ctx), { session: tx.session })
    if (!user) return error(401, EXPIRED)
    const session = await readSession(tx, user, token)
    if (session instanceof Response || post || path !== '/api/auth/passkeys') return session
    const keys = await tx
      .collection('crm_passkeys')
      .find(
        { user_id: user._id, revoked_at: null },
        {
          session: tx.session,
          projection: { created_at: 1, last_used_at: 1 }
        }
      )
      .sort({ created_at: 1 })
      .toArray()
    return Response.json(
      keys.map((key) => ({ id: key._id, createdAt: key.created_at, lastUsedAt: key.last_used_at }))
    )
  })
}
