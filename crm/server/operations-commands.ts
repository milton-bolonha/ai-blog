import { createHash, randomUUID } from 'node:crypto'
import { MongoServerError } from 'mongodb'
import { z } from 'zod'
import { acceptsDeal } from '../shared.js'
import type { Command, Mutation, Stage, User } from '../shared.js'
import type { Database, Store } from './db.js'
import {
  audit,
  conflict,
  type Locked,
  lockEntry,
  manager,
  missing,
  queue,
  Rejected,
  stage,
  suppressions,
  text,
  uuid,
  visible
} from './operations-policy.js'
import { suggestions } from './operations-queries.js'

const version = z.int().positive().max(2_147_483_646)
const reason = text(160)
const commands = z.discriminatedUnion('action', [
  z.strictObject({ version, action: z.literal('claim') }),
  z.strictObject({ version, action: z.literal('assign'), ownerId: uuid, reason }),
  z.strictObject({ version, action: z.literal('note'), body: text(1200) }),
  z.strictObject({
    version,
    action: z.literal('schedule'),
    at: z.iso
      .datetime({ offset: true })
      .refine((value) => Number.isFinite(Date.parse(value)) && value >= '1900' && value < '9999'),
    task: text(160)
  }),
  z.strictObject({ version, action: z.literal(['complete', 'cancel']) }),
  z.strictObject({ version, action: z.literal('close'), result: text(500) }),
  z.strictObject({ version, action: z.literal('reopen'), reason }),
  z.strictObject({
    version,
    action: z.literal('deal'),
    solution: text(160),
    cents: z.int().nonnegative().max(2_147_483_647).optional()
  }),
  z.strictObject({ version, action: z.literal('stage'), stage, reason: reason.optional() }),
  z.strictObject({
    version,
    action: z.literal('contact'),
    name: text(100),
    company: text(100, 0).optional(),
    contactVersion: version.optional()
  }),
  z.strictObject({ version, action: z.literal('link'), contactId: uuid })
])

const labels: Record<Stage, string> = {
  conversation: 'Em conversa',
  proposal: 'Proposta enviada',
  negotiation: 'Negociação',
  won: 'Ganha',
  lost: 'Perdida'
}
const brTime = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  dateStyle: 'short',
  timeStyle: 'short'
})

async function editContact(
  tx: Store,
  user: User,
  entry: Locked,
  command: Extract<Command, { action: 'contact' }>
) {
  const { session } = tx
  const contacts = tx.collection('crm_contacts')
  const fields = { name: command.name, company: command.company || null }
  if (!entry.contact_id) {
    if (command.contactVersion !== undefined) conflict()
    entry.contact_id = randomUUID()
    await contacts.insertOne(
      { _id: entry.contact_id, ...fields, phone: entry.phone, email: entry.email, version: 1 },
      { session }
    )
    return 'Ficha de contato criada.'
  }
  if (command.contactVersion === undefined) conflict()
  if (user.role !== 'manager') {
    const shared = await tx
      .collection('crm_entries')
      .aggregate(
        [
          { $match: { contact_id: entry.contact_id } },
          suppressions,
          { $match: { $or: [{ owner_id: { $ne: user.id } }, { 'suppressed.0': { $exists: true } }] } },
          { $limit: 1 },
          { $project: { _id: 1 } }
        ],
        { session }
      )
      .next()
    if (shared) throw new Rejected(403, 'Peça à gestão a correção desta ficha compartilhada.')
  }
  const updated = await contacts.updateOne(
    { _id: entry.contact_id, version: command.contactVersion },
    { $set: fields, $inc: { version: 1 } },
    { session }
  )
  if (!updated.matchedCount) conflict()
  return 'Ficha de contato atualizada.'
}

// Uma transferência ou inclusão de vínculo concorre com as edições da ficha,
// sem mudar a versão pública dos dados cadastrais.
async function touchContact(tx: Store, id: string) {
  const result = await tx
    .collection('crm_contacts')
    .updateOne({ _id: id }, { $currentDate: { linked_at: true } }, { session: tx.session })
  if (!result.matchedCount) missing()
}

async function finish(tx: Store, id: string, result: 'complete' | 'cancel' | 'rescheduled') {
  const finished = await tx
    .collection('crm_followups')
    .updateOne(
      { entry_id: id, status: 'pending' },
      { $set: { status: result, finished_at: new Date() } },
      { session: tx.session }
    )
  return finished.matchedCount > 0
}

async function advance(tx: Store, id: string, command: Extract<Command, { action: 'stage' }>) {
  if (command.stage === 'lost' && !command.reason) throw new Rejected(422, 'Informe o motivo da perda.')
  if (command.stage !== 'lost' && command.reason)
    throw new Rejected(422, 'Motivo permitido somente em uma perda.')
  const { matchedCount } = await tx.collection('crm_deals').updateOne(
    { _id: id, stage: { $nin: ['won', 'lost', command.stage] } },
    {
      $set: {
        stage: command.stage,
        reason: command.reason ?? null,
        closed_at: ['won', 'lost'].includes(command.stage) ? new Date() : null
      }
    },
    { session: tx.session }
  )
  if (!matchedCount) throw new Rejected(409, 'Verifique se a oportunidade está aberta e se a etapa mudou.')
  return `Oportunidade · ${labels[command.stage]}${command.reason ? ' · ' + command.reason : ''}`
}

async function apply(tx: Store, user: User, entry: Locked, command: Command): Promise<string> {
  const { session } = tx
  if (entry.status === 'closed' && command.action !== 'reopen')
    throw new Rejected(409, 'O atendimento já foi concluído.')
  if (!entry.owner_id && !['claim', 'assign'].includes(command.action))
    throw new Rejected(409, 'Atribua esta entrada primeiro.')
  switch (command.action) {
    case 'claim':
      if (entry.owner_id || entry.status !== 'new') conflict()
      entry.owner_id = user.id
      entry.status = 'active'
      return 'Atendimento assumido.'
    case 'assign': {
      manager(user)
      if (entry.owner_id === command.ownerId) throw new Rejected(422, 'Selecione outro responsável.')
      const owner = await tx
        .collection('crm_users')
        .findOneAndUpdate(
          { _id: command.ownerId, status: 'active' },
          { $currentDate: { assigned_at: true } },
          { session, projection: { name: 1 } }
        )
      if (!owner) throw new Rejected(422, 'Selecione um responsável ativo.')
      if (entry.contact_id) await touchContact(tx, entry.contact_id)
      entry.owner_id = command.ownerId
      if (entry.status === 'new') entry.status = 'active'
      return `Atribuído a ${owner.name} · ${command.reason}`
    }
    case 'note':
      return command.body
    case 'schedule': {
      const rescheduled = await finish(tx, entry._id, 'rescheduled')
      const when = new Date(command.at)
      await tx.collection('crm_followups').insertOne(
        {
          _id: randomUUID(),
          entry_id: entry._id,
          due_at: when,
          task: command.task,
          status: 'pending',
          finished_at: null
        },
        { session }
      )
      entry.status = 'waiting'
      return `Retorno ${rescheduled ? 'reagendado' : 'agendado'} para ${brTime.format(when)} · ${command.task}`
    }
    case 'complete':
    case 'cancel':
      if (!(await finish(tx, entry._id, command.action))) throw new Rejected(409, 'Nenhum retorno pendente.')
      entry.status = 'active'
      return command.action === 'complete' ? 'Retorno realizado.' : 'Retorno cancelado.'
    case 'close': {
      const sale = await tx
        .collection('crm_deals')
        .findOne({ _id: entry._id, closed_at: null }, { session, projection: { _id: 1 } })
      if (sale) throw new Rejected(409, 'Encerre a oportunidade antes de concluir este atendimento.')
      const cancelled = await finish(tx, entry._id, 'cancel')
      entry.status = 'closed'
      return `Atendimento concluído${cancelled ? ' e retorno cancelado' : ''} · ${command.result}`
    }
    case 'reopen':
      manager(user)
      if (entry.status !== 'closed') conflict()
      entry.status = 'active'
      return `Atendimento reaberto · ${command.reason}`
    case 'deal': {
      if (!acceptsDeal(entry.subject)) throw new Rejected(422, 'Este pedido não é comercial.')
      const result = await tx.collection('crm_deals').updateOne(
        { _id: entry._id },
        {
          $setOnInsert: {
            stage: 'conversation',
            solution: command.solution,
            cents: command.cents ?? null,
            reason: null,
            closed_at: null
          }
        },
        { upsert: true, session }
      )
      if (!result.upsertedCount) throw new Rejected(409, 'Já existe uma oportunidade neste atendimento.')
      return `Oportunidade aberta · ${command.solution}`
    }
    case 'stage':
      return advance(tx, entry._id, command)
    case 'contact':
      return editContact(tx, user, entry, command)
    case 'link': {
      if (entry.contact_id) throw new Rejected(409, 'Já existe uma ficha vinculada.')
      const [match] = await suggestions(tx, user, entry, command.contactId)
      if (!match) missing()
      await touchContact(tx, command.contactId)
      entry.contact_id = command.contactId
      return 'Ficha existente vinculada após confirmação.'
    }
  }
}

async function replay(
  tx: Store,
  user: User,
  id: string,
  key: string,
  command: Command
): Promise<Mutation | null> {
  // Resultado mínimo e sem dados pessoais. A chave é adquirida na mesma transação da escrita.
  const digest = createHash('sha256')
    .update(JSON.stringify([id, command]))
    .digest('hex')
  const { session } = tx
  const receipts = tx.collection('crm_commands')
  const _id = user.id + ':' + key
  const saved = await receipts.findOne({ _id }, { session })
  const now = Date.now()
  const duplicated = () => new Rejected(409, 'A chave de operação já foi usada em outro comando.')
  if (saved && saved.expires_at.getTime() > now) {
    if (saved.fingerprint !== digest) throw duplicated()
    return { id, version: saved.result_version }
  }
  const receipt = {
    _id,
    fingerprint: digest,
    result_version: command.version + 1,
    expires_at: new Date(now + 86_400_000)
  }
  // O TTL é assíncrono. A chave expirada já pode ser reutilizada antes da limpeza.
  if (saved) await receipts.replaceOne({ _id }, receipt, { session })
  else {
    try {
      await receipts.insertOne(receipt, { session })
    } catch (error) {
      // Outro atendimento pode ter reservado a mesma chave em paralelo.
      if (error instanceof MongoServerError && error.code === 11000) throw duplicated()
      throw error
    }
  }
  return null
}

export async function mutate(
  db: Database,
  user: User,
  id: string,
  raw: unknown,
  key: string | null
): Promise<Mutation> {
  const command = commands.parse(raw)
  const requestId = uuid.parse(key)
  if (command.action === 'assign' || command.action === 'reopen') manager(user)
  const claim = command.action === 'claim'
  return db.transaction(async (tx) => {
    const entry = await lockEntry(tx, user, id, claim)
    const prior = await replay(tx, user, id, requestId, command)
    if (prior) return prior
    if (entry.version !== command.version) conflict()

    const body = await apply(tx, user, entry, command)
    const { session } = tx
    const change = await tx.collection('crm_entries').updateOne(
      { _id: id, version: command.version, ...(claim ? queue : visible(user)) },
      {
        $set: { status: entry.status, owner_id: entry.owner_id, contact_id: entry.contact_id },
        $inc: { version: 1 }
      },
      { session }
    )
    if (!change.matchedCount) conflict()
    await tx.collection('crm_history').insertOne(
      {
        _id: randomUUID(),
        entry_id: id,
        actor_id: user.id,
        kind: command.action,
        body,
        created_at: new Date()
      },
      { session }
    )
    await audit(tx, user.id, id, command.action)
    return { id, version: command.version + 1 }
  })
}
