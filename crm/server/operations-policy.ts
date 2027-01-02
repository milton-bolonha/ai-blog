import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import type { Store } from './db.js'
import type { Scope, Status, User } from '../shared.js'

export class Rejected extends Error {
  constructor(
    readonly status: number,
    message: string
  ) {
    super(message)
  }
}

export function conflict(): never {
  throw new Rejected(409, 'O atendimento mudou. Recarregue a ficha antes de continuar.')
}

export function missing(): never {
  throw new Rejected(404, 'Registro indisponível.')
}

export function manager(user: User) {
  if (user.role !== 'manager') throw new Rejected(403, 'Ação reservada à gestão.')
}

export function team(user: User, scope?: Scope): boolean {
  if (scope !== 'team') return false
  manager(user)
  return true
}

export const queue = { status: 'new' as const, owner_id: null }

export function visible(user: User, includeQueue = false, allOwners = user.role === 'manager') {
  if (allOwners) return {}
  const own = { owner_id: user.id }
  return includeQueue ? { $or: [own, queue] } : own
}

const active = { $or: [{ expires_at: null }, { $expr: { $gt: ['$expires_at', '$$NOW'] } }] }
export const suppressions = {
  $lookup: {
    from: 'crm_suppressions',
    let: { site: '$source_site', form: '$source_form', source: '$source_id' },
    pipeline: [
      {
        $match: {
          ...active,
          $expr: {
            $and: [
              { $eq: ['$source_site', '$$site'] },
              { $eq: ['$source_form', '$$form'] },
              { $eq: ['$source_id', '$$source'] }
            ]
          }
        }
      },
      { $project: { _id: 1 } }
    ],
    as: 'suppressed'
  }
}
export const eligible = [suppressions, { $match: { 'suppressed.0': { $exists: false } } }]

export type Locked = {
  _id: string
  accessed_at: Date
  source_site: string
  source_form: string
  source_id: string
  status: Status
  version: number
  subject: string
  phone: string
  email: string | null
  owner_id: string | null
  contact_id: string | null
}

// A escrita na própria entrada faz a transação repetir a autorização se houver
// transferência concorrente, inclusive durante uma leitura com auditoria.
export async function lockEntry(tx: Store, user: User, id: string, claim = false): Promise<Locked> {
  const { session } = tx
  const entry = await tx
    .collection<Locked>('crm_entries')
    .findOneAndUpdate(
      { _id: id, ...visible(user, claim) },
      { $currentDate: { accessed_at: true } },
      { session, returnDocument: 'after' }
    )
  if (!entry) return claim ? conflict() : missing()
  const { source_site, source_form, source_id } = entry
  const suppressed = await tx
    .collection('crm_suppressions')
    .findOne({ source_site, source_form, source_id, ...active }, { session, projection: { _id: 1 } })
  if (suppressed) return claim ? conflict() : missing()
  return entry
}

export async function audit(tx: Store, actorId: string, entryId: string, action: string) {
  await tx
    .collection('crm_operation_log')
    .insertOne(
      { _id: randomUUID(), actor_id: actorId, entry_id: entryId, action, created_at: new Date() },
      { session: tx.session }
    )
}

export const uuid = z.guid().toLowerCase()
export const stage = z.enum(['conversation', 'proposal', 'negotiation', 'won', 'lost'])
export const text = (max: number, min = 1) =>
  z
    .string()
    .trim()
    .min(min)
    .max(max)
    .refine((value) => !/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(value))
