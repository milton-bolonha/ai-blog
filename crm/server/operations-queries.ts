import type { Document } from 'mongodb'
import { z } from 'zod'
import type { Activity, Day, Detail, Entry, Filters, Page, User } from '../shared.js'
import type { Database, Store } from './db.js'
import {
  audit,
  eligible,
  lockEntry,
  manager,
  missing,
  Rejected,
  stage,
  team,
  text,
  uuid,
  visible
} from './operations-policy.js'

const scope = z.enum(['mine', 'team']).optional()
const paging = {
  limit: z
    .union([
      z.number(),
      z
        .string()
        .regex(/^\d{1,2}$/)
        .transform(Number)
    ])
    .pipe(z.int().min(1).max(50))
    .optional(),
  cursor: z
    .string()
    .regex(/^[\w-]{10,150}$/)
    .optional()
}
const dayParams = z.strictObject({ scope })
const date = z.iso.date().refine((value) => value >= '1900-01-01' && value <= '9998-12-31')
const filters = z.strictObject({
  ...paging,
  scope,
  filter: z.enum(['all', 'new', 'today', 'overdue', 'proposals']).optional(),
  status: z.enum(['new', 'active', 'waiting', 'closed']).optional(),
  stage: stage.optional(),
  ownerId: uuid.optional(),
  subject: text(120).optional(),
  from: date.optional(),
  to: date.optional()
})
const search = filters.extend({ query: text(100, 2) })

const timezone = 'America/Sao_Paulo'
// Consultas do painel fora de transações também precisam de um prazo no servidor.
const dashboardMaxTimeMS = 4000
const nextDay = (startDate: Document) => ({ $dateAdd: { startDate, unit: 'day', amount: 1, timezone } })
const midnight = (dateString: string) => ({ $dateFromString: { dateString, timezone } })
const tomorrow = nextDay({ $dateTrunc: { date: '$$NOW', unit: 'day', timezone } })
const iso = (field: string) => ({ $dateToString: { date: field } })

// Cada vínculo retorna no máximo um documento. Projetar apenas os campos
// permitidos antes de incluir os resultados na consulta da entrada.
function related(
  from: string,
  localField: string,
  as: string,
  fields: Document,
  foreignField = '_id',
  match?: Document
) {
  return [
    {
      $lookup: {
        from,
        localField,
        foreignField,
        as,
        pipeline: [...(match ? [{ $match: match }] : []), { $project: { _id: 0, ...fields } }]
      }
    },
    { $set: { [as]: { $ifNull: [{ $first: '$' + as }, null] } } }
  ]
}
const owner = related('crm_users', 'owner_id', 'owner', { name: 1 })
const contact = related('crm_contacts', 'contact_id', 'contact', {
  id: '$_id',
  version: 1,
  name: 1,
  company: 1,
  phone: 1,
  email: 1
})
const pending = related('crm_followups', '_id', 'followup', { due_at: 1, task: 1 }, 'entry_id', {
  status: 'pending'
})
const deal = related('crm_deals', '_id', 'deal', { stage: 1, solution: 1, cents: 1, reason: 1 })

const assigned = { $ne: ['$owner_id', null] }
const name = { $ifNull: ['$contact.name', '$name'] }
const summary = {
  _id: 0,
  id: '$_id',
  version: 1,
  receivedAt: iso('$received_at'),
  subject: 1,
  status: 1,
  ownerId: '$owner_id',
  owner: { $ifNull: ['$owner.name', null] },
  name: { $cond: [assigned, name, null] },
  company: { $cond: [assigned, { $ifNull: ['$contact.company', null] }, null] },
  next: {
    $cond: [{ $and: [assigned, '$followup'] }, { at: iso('$followup.due_at'), task: '$followup.task' }, null]
  },
  deal: { $cond: [assigned, '$deal', null] }
}
const indicators = {
  new: { $eq: ['$status', 'new'] },
  today: { $and: [{ $gte: ['$followup.due_at', '$$NOW'] }, { $lt: ['$followup.due_at', tomorrow] }] },
  overdue: { $and: ['$followup', { $lt: ['$followup.due_at', '$$NOW'] }] },
  proposals: { $in: ['$deal.stage', ['proposal', 'negotiation']] }
}

function totals(conditions: Record<string, Document>) {
  const counts = Object.entries(conditions).map(([key, condition]) => [
    key,
    { $sum: { $cond: [condition, 1, 0] } }
  ])
  return [{ $group: { _id: null, ...Object.fromEntries(counts) } }, { $project: { _id: 0 } }]
}

const newest = { $sort: { received_at: -1, _id: -1 } }

/** Uma consulta e uma referência de horário para indicadores, funil, retornos e últimas entradas. */
export async function day(db: Store, user: User, params: unknown): Promise<Day> {
  const { scope } = dayParams.parse(params)
  const allOwners = team(user, scope)
  const stages = Object.fromEntries(stage.options.map((value) => [value, { $eq: ['$deal.stage', value] }]))
  const cards = [...owner, ...contact, { $project: summary }]
  type Dashboard = Pick<Day, 'agenda' | 'recent' | 'agents'> & {
    counts: Day['counts'][]
    funnel: Day['funnel'][]
  }
  const [result] = await db
    .collection('crm_entries')
    .aggregate<Dashboard>(
      [
        { $match: visible(user, true, allOwners) },
        ...eligible,
        ...pending,
        ...deal,
        {
          $facet: {
            counts: totals(indicators),
            funnel: totals(stages),
            agenda: [
              { $match: { ...visible(user, false, allOwners), followup: { $ne: null } } },
              { $sort: { 'followup.due_at': 1, _id: 1 } },
              { $limit: 6 },
              ...cards
            ],
            recent: [newest, { $limit: 5 }, ...cards]
          }
        },
        {
          $lookup: {
            from: 'crm_users',
            pipeline: [
              { $match: { status: 'active', ...(user.role === 'manager' ? {} : { _id: user.id }) } },
              { $sort: { name: 1, _id: 1 } },
              { $project: { _id: 0, id: '$_id', name: 1, role: 1 } }
            ],
            as: 'agents'
          }
        }
      ],
      { session: db.session, maxTimeMS: dashboardMaxTimeMS }
    )
    .toArray()
  return {
    ...result,
    counts: result.counts[0] ?? { new: 0, today: 0, overdue: 0, proposals: 0 },
    funnel: result.funnel[0] ?? { conversation: 0, proposal: 0, negotiation: 0, won: 0, lost: 0 }
  }
}

// BSON Date tem precisão de milissegundos. O UUID desempata datas iguais.
function after(cursor: string, field: string) {
  const parts = Buffer.from(cursor, 'base64url').toString().split('|')
  const [instant, id] = z.tuple([z.iso.datetime(), uuid]).parse(parts)
  const time = new Date(instant)
  return { $or: [{ [field]: { $lt: time } }, { [field]: time, _id: { $lt: id } }] }
}

function paginate<T extends { id: string }>(rows: T[], limit: number, stamp: (row: T) => string): Page<T> {
  const last = rows[limit - 1]
  const cursor =
    last && rows.length > limit ? Buffer.from(stamp(last) + '|' + last.id).toString('base64url') : null
  return { items: rows.slice(0, limit), cursor }
}

function literal(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function searchFields(query: string) {
  const term = new RegExp(literal(query), 'i')
  const checks: Document[] = [{ name: term }, { 'contact.name': term }, { 'contact.company': term }]
  const digits = query.replace(/\D/g, '')
  if (digits.length >= 3 && /^[\d()+.\s-]+$/.test(query)) {
    const phone = new RegExp(digits)
    checks.push({ phone }, { 'contact.phone': phone })
  }
  return { $or: checks }
}

export async function list(
  db: Store,
  user: User,
  params: unknown,
  mode: 'entradas' | 'oportunidades' | 'busca'
): Promise<Page> {
  const f: Filters & { query?: string } = mode === 'busca' ? search.parse(params) : filters.parse(params)
  const allOwners = team(user, f.scope)
  if (f.ownerId && f.ownerId !== user.id) manager(user)
  if (f.from && f.to && f.from > f.to) throw new Rejected(422, 'Confira o período informado.')

  // A busca por dados pessoais nunca inclui a fila comum, nem como teste de existência.
  const where: Document[] = [visible(user, !f.query, allOwners)]
  if (f.query) where.push({ owner_id: { $ne: null } })
  if (f.status) where.push({ status: f.status })
  if (f.subject) where.push({ subject: f.subject })
  if (f.ownerId) where.push({ owner_id: f.ownerId })
  if (f.from) where.push({ $expr: { $gte: ['$received_at', midnight(f.from)] } })
  if (f.to) where.push({ $expr: { $lt: ['$received_at', nextDay(midnight(f.to))] } })
  if (f.cursor) where.push(after(f.cursor, 'received_at'))
  if (f.filter === 'new') where.push({ status: 'new' })

  // Adiar as consultas que só enriquecem a apresentação até o limite da página.
  const beforeLimit: Document[] = []
  const afterLimit: Document[] = []
  const byDeal = mode === 'oportunidades' || Boolean(f.stage) || f.filter === 'proposals'
  const byFollowup = f.filter === 'today' || f.filter === 'overdue'
  const destination = (filtering: boolean) => (filtering ? beforeLimit : afterLimit)
  destination(byDeal).push(...deal)
  destination(byFollowup).push(...pending)
  destination(Boolean(f.query)).push(...contact)
  if (mode === 'oportunidades') beforeLimit.push({ $match: { deal: { $ne: null } } })
  if (f.stage) beforeLimit.push({ $match: { 'deal.stage': f.stage } })
  if (f.filter && f.filter !== 'all' && f.filter !== 'new')
    beforeLimit.push({ $match: { $expr: indicators[f.filter] } })
  if (f.query) beforeLimit.push({ $match: searchFields(f.query) })
  const limit = f.limit ?? 25
  const rows = await db
    .collection('crm_entries')
    .aggregate<Entry>(
      [
        { $match: { $and: where } },
        newest,
        ...eligible,
        ...beforeLimit,
        { $limit: limit + 1 },
        ...afterLimit,
        ...owner,
        { $project: summary }
      ],
      { session: db.session, maxTimeMS: dashboardMaxTimeMS }
    )
    .toArray()
  return paginate(rows, limit, (row) => row.receivedAt)
}

async function historyDb(tx: Store, id: string, params: unknown): Promise<Page<Activity>> {
  const { cursor, limit = 25 } = z.strictObject(paging).parse(params)
  const rows = await tx
    .collection('crm_history')
    .aggregate<Activity>(
      [
        { $match: { entry_id: id, ...(cursor && after(cursor, 'created_at')) } },
        { $sort: { created_at: -1, _id: -1 } },
        { $limit: limit + 1 },
        ...related('crm_users', 'actor_id', 'author', { name: 1 }),
        {
          $project: {
            _id: 0,
            id: '$_id',
            at: iso('$created_at'),
            author: { $ifNull: ['$author.name', null] },
            kind: 1,
            body: 1
          }
        }
      ],
      { session: tx.session }
    )
    .toArray()
  return paginate(rows, limit, (row) => row.at)
}

// Um telefone corporativo compartilhado não dá acesso automático a fichas de outro atendente.
export async function suggestions(
  tx: Store,
  user: User,
  entry: Pick<Detail, 'phone' | 'email'>,
  contactId?: string
): Promise<Detail['suggestions']> {
  const channels: Document[] = [{ phone: entry.phone }]
  if (entry.email) channels.push({ email: new RegExp('^' + literal(entry.email) + '$', 'i') })
  return tx
    .collection('crm_contacts')
    .aggregate<Detail['suggestions'][number]>(
      [
        { $match: { $or: channels, ...(contactId && { _id: contactId }) } },
        { $sort: { name: 1, _id: 1 } },
        {
          $lookup: {
            from: 'crm_entries',
            localField: '_id',
            foreignField: 'contact_id',
            as: 'links',
            pipeline: [{ $match: visible(user) }, ...eligible, { $limit: 1 }, { $project: { _id: 1 } }]
          }
        },
        { $match: { 'links.0': { $exists: true } } },
        { $limit: 5 },
        { $project: { _id: 0, id: '$_id', name: 1, company: 1 } }
      ],
      { session: tx.session }
    )
    .toArray()
}

export async function detail(db: Database, user: User, id: string, params: unknown, historyOnly: boolean) {
  if (!historyOnly) z.strictObject({}).parse(params)
  return db.transaction(async (tx) => {
    await lockEntry(tx, user, id)
    const history = await historyDb(tx, id, params)
    if (historyOnly) {
      await audit(tx, user.id, id, 'history')
      return history
    }
    type RecordDetail = Omit<Detail, 'suggestions' | 'history' | 'historyCursor'>
    const row = await tx
      .collection('crm_entries')
      .aggregate<RecordDetail>(
        [
          { $match: { _id: id } },
          ...owner,
          ...contact,
          ...pending,
          ...deal,
          { $project: { ...summary, name, phone: 1, email: 1, message: 1, contact: 1 } }
        ],
        { session: tx.session }
      )
      .next()
    if (!row) missing()
    const choices = row.contact || !row.ownerId ? [] : await suggestions(tx, user, row)
    await audit(tx, user.id, id, 'view')
    return { ...row, suggestions: choices, history: history.items, historyCursor: history.cursor }
  })
}
