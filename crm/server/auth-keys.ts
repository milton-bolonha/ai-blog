import business from '../../content/settings/business.json' with { type: 'json' }
import { createHash, randomBytes, randomUUID } from 'node:crypto'
import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
  type AuthenticationResponseJSON,
  type RegistrationResponseJSON
} from '@simplewebauthn/server'
import type { Binary } from 'mongodb'
import type { Store } from './db.js'

export type RelyingParty = { origin: string; rpID: string }
export type Operation = 'login' | 'enroll' | 'add' | 'remove' | 'backup'
export type Challenge = {
  _id: string
  csrf_hash: string
  user_id: string
  session_hash: string | null
  operation: Operation
  target: string | null
  challenge: string
  expires_at: Date
}
export const digest = (value: string) => createHash('sha256').update(value).digest('hex')
export const secret = () => randomBytes(32).toString('base64url')

type Key = {
  _id: string
  user_id: string
  credential: string
  transports: string[]
  public_key: Binary
  counter: number
  last_used_at: Date | null
  revoked_at: Date | null
}

export async function audit(tx: Store, user_id: string, action: string) {
  await tx
    .collection('crm_auth_log')
    .insertOne({ _id: randomUUID(), user_id, action, created_at: new Date() }, { session: tx.session })
}

// Ao trocar de conta ou encerrar a sessão, descarte também as etapas ligadas a ela.
export async function endSessions(tx: Store, user_id: string, sessionHash?: string) {
  const options = { session: tx.session }
  const removed = await tx
    .collection('crm_sessions')
    .deleteMany(sessionHash ? { user_id, _id: sessionHash } : { user_id }, options)
  await tx
    .collection('crm_challenges')
    .deleteMany(sessionHash ? { user_id, session_hash: sessionHash } : { user_id }, options)
  return removed.deletedCount
}

export async function issue(
  tx: Store,
  rp: RelyingParty,
  user: string,
  operation: Operation,
  session: string | null = null,
  target: string | null = null
) {
  const keys = await tx
    .collection<Key>('crm_passkeys')
    .find(
      { user_id: user, revoked_at: null },
      {
        session: tx.session,
        projection: { credential: 1, transports: 1 }
      }
    )
    .toArray()
  const register = operation === 'enroll' || operation === 'backup'
  if (register && keys.length >= 5) return null
  if (operation === 'remove' && !keys.some((key) => key._id === target)) return null
  if ((operation === 'add' || operation === 'remove' || operation === 'backup') && !session) return null
  const usable = keys
    .filter((key) => key._id !== target)
    .map((key) => ({ id: key.credential, transports: key.transports }))
  if (!register && !usable.length) return null
  const options = register
    ? await generateRegistrationOptions({
        rpID: rp.rpID,
        rpName: business.brandName,
        userID: new TextEncoder().encode(user),
        userName: 'Equipe · ' + user.slice(0, 8),
        excludeCredentials: usable,
        authenticatorSelection: { userVerification: 'required', residentKey: 'required' }
      })
    : await generateAuthenticationOptions({
        rpID: rp.rpID,
        allowCredentials: usable,
        userVerification: 'required'
      })
  const ticket = secret()
  const csrf = secret()
  await tx.collection<Challenge>('crm_challenges').insertOne(
    {
      _id: digest(ticket),
      csrf_hash: digest(csrf),
      user_id: user,
      session_hash: session,
      operation,
      target,
      challenge: options.challenge,
      expires_at: new Date(Date.now() + 5 * 60_000)
    },
    { session: tx.session }
  )
  return { ticket, prompt: { register, options, csrf } }
}

const expected = (rp: RelyingParty, challenge: string) => ({
  expectedOrigin: rp.origin,
  expectedRPID: rp.rpID,
  expectedChallenge: challenge,
  requireUserVerification: true
})

export async function registerKey(
  tx: Store,
  rp: RelyingParty,
  user: string,
  challenge: string,
  response: RegistrationResponseJSON
) {
  const result = await verifyRegistrationResponse({
    ...expected(rp, challenge),
    requireUserPresence: true,
    response
  }).catch(() => null)
  if (!result?.verified) return false
  const key = result.registrationInfo.credential
  const transports = key.transports ?? []
  if (transports.length > 10 || transports.some((t) => typeof t !== 'string' || !/^[a-z-]{1,32}$/.test(t)))
    return false
  if (key.id !== response.id) return false
  // A etapa já atualizou o usuário na mesma transação, serializando cadastros simultâneos.
  const keys = tx.collection('crm_passkeys')
  const active = await keys.countDocuments({ user_id: user, revoked_at: null }, { session: tx.session })
  if (active >= 5) return false
  const saved = await keys.updateOne(
    { credential: key.id },
    {
      $setOnInsert: {
        _id: randomUUID(),
        user_id: user,
        credential: key.id,
        public_key: Buffer.from(key.publicKey),
        counter: key.counter,
        transports,
        created_at: new Date(),
        last_used_at: null,
        revoked_at: null
      }
    },
    { session: tx.session, upsert: true }
  )
  return saved.upsertedCount === 1
}

export async function checkKey(
  tx: Store,
  rp: RelyingParty,
  user: string,
  attempt: Challenge,
  response: AuthenticationResponseJSON
) {
  const keys = tx.collection<Key>('crm_passkeys')
  const key = await keys.findOne(
    { user_id: user, credential: response.id, revoked_at: null },
    { session: tx.session }
  )
  // Para excluir uma chave, sempre exigir outra ainda válida.
  if (!key || key._id === attempt.target) return null
  const result = await verifyAuthenticationResponse({
    ...expected(rp, attempt.challenge),
    response,
    credential: {
      id: key.credential,
      publicKey: new Uint8Array(key.public_key.value()),
      counter: key.counter
    }
  }).catch(() => null)
  if (!result?.verified) return null
  await keys.updateOne(
    { _id: key._id },
    { $set: { last_used_at: new Date(), counter: result.authenticationInfo.newCounter } },
    { session: tx.session }
  )
  return key._id
}
