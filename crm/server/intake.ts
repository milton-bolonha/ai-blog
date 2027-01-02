import { createHash, randomUUID } from 'node:crypto'
import { z } from 'zod'
import { topics } from '../shared.js'
import type { Database, Store } from './db.js'

export type Submission = { id?: string; created_at: string; data: unknown }
type Source = 'csv' | 'direct'
const origins = { csv: 'contato-csv', direct: 'contato-direto' }
const identifier = /^[A-Za-z0-9_-]{1,128}$/
const timestamp = z.iso.datetime({ offset: true })
const bySubject = new Map(Object.entries(topics))
for (const label of Object.values(topics)) bySubject.set(label, label)

function normalizePhone(value: string) {
  if (!/^(?:\+55\s*)?[\d().\s-]+$/.test(value)) return null
  const digits = value.replace(/\D/g, '')
  const local =
    value.startsWith('+55') || (digits.length >= 12 && digits.startsWith('55')) ? digits.slice(2) : digits
  return /^[1-9]\d(?:9\d{8}|[2-5]\d{7})$/.test(local) && !/^(\d)\1+$/.test(local) ? '+55' + local : null
}

const clean = (max: number, multiline = false) =>
  z
    .string()
    .max(max)
    .refine((value) => multiline || !/[\t\r\n\u2028\u2029]/.test(value))
    .refine(
      (value) =>
        !/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u200B\u202A-\u202E\u2066-\u2069\uD800-\uDFFF]/u.test(
          value
        )
    )
    .trim()

const emptyHoneypot = z.literal('')
const directContact = z.strictObject({
  name: clean(100).min(1),
  whatsapp: clean(24).transform(normalizePhone),
  email: clean(254)
    .pipe(z.union([z.literal(''), z.email()]))
    .optional(),
  assunto: clean(120),
  message: clean(1200, true).min(1),
  'bot-field': emptyHoneypot
})

// Somente os arquivos históricos podem ter vindo sem a coluna da armadilha.
const csvContact = directContact.extend({
  'bot-field': emptyHoneypot.optional(),
  'form-name': z.literal('contato').optional()
})

export function normalizeContact(data: unknown, source: Source = 'direct') {
  const parsed = (source === 'csv' ? csvContact : directContact).safeParse(data)
  if (!parsed.success || !parsed.data.whatsapp) return null
  const { name, whatsapp, email, assunto, message } = parsed.data
  const subject = bySubject.get(assunto)
  if (!subject && source === 'direct') return null
  return { name, phone: whatsapp, email: email || null, subject: subject ?? 'Triagem', message }
}

type Contact = NonNullable<ReturnType<typeof normalizeContact>>
type Entry = Contact & { received_at: Date; source_id: string }

// O CSV não traz o identificador da Netlify. A data diferencia pedidos com o mesmo texto.
function csvKey(time: Date, { name, phone, email, subject, message }: Contact) {
  const fields = [time.getTime(), name, phone, email, subject, message.replace(/\r\n?/g, '\n')]
  return createHash('sha256').update(JSON.stringify(fields)).digest('hex')
}

export class IntakeUnavailable extends Error {}

async function candidates(tx: Store, site: string, source: Source, batch: Entry[]) {
  const key = { source_site: site, source_form: origins[source] }
  const options = { session: tx.session }
  const suppressed = tx.collection('crm_suppressions')
  const active = { $or: [{ expires_at: null }, { expires_at: { $gt: new Date() } }] }
  const blocked = new Set(
    await suppressed.distinct(
      'source_id',
      { ...key, ...active, source_id: { $in: batch.map((row) => row.source_id) } },
      options
    )
  )
  if (source === 'csv') {
    // Não reintroduzir um envio retirado pelo ID antigo, ausente do arquivo exportado.
    const prior = await suppressed.findOne(
      { source_site: site, source_form: { $nin: Object.values(origins) }, ...active },
      { ...options, projection: { _id: 1 } }
    )
    if (prior)
      throw new IntakeUnavailable('Há bloqueios ativos no histórico antigo. Confira antes de importar.')
    const existing = await tx
      .collection<Contact & { received_at: Date }>('crm_entries')
      .find(
        { source_site: site, received_at: { $in: batch.map((row) => row.received_at) } },
        { ...options, projection: { received_at: 1, name: 1, phone: 1, email: 1, subject: 1, message: 1 } }
      )
      .toArray()
    for (const entry of existing) blocked.add(csvKey(entry.received_at, entry))
  }
  return batch
    .filter((row) => !blocked.has(row.source_id))
    .map((row) => ({
      _id: randomUUID(),
      ...key,
      ...row,
      status: 'new',
      owner_id: null,
      contact_id: null,
      version: 1
    }))
}

export async function saveLocalSubmissions(
  db: Database,
  site: string,
  source: Source,
  items: Submission[],
  preview = false
) {
  if (!identifier.test(site) || items.length > 50) throw new IntakeUnavailable('Projeto ou lote inválido.')
  const accepted = new Map<string, Entry>()
  let invalid = 0
  const now = Date.now()
  for (const item of items) {
    const data = normalizeContact(item.data, source)
    const time = Date.parse(item.created_at)
    if (
      !data ||
      !timestamp.safeParse(item.created_at).success ||
      !Number.isFinite(time) ||
      time > now + 60000
    ) {
      invalid++
      continue
    }
    const received_at = new Date(time)
    const source_id = source === 'csv' ? csvKey(received_at, data) : item.id
    if (!source_id || !identifier.test(source_id)) {
      invalid++
      continue
    }
    if (!accepted.has(source_id)) accepted.set(source_id, { ...data, source_id, received_at })
  }
  const total = items.length - invalid
  if (!accepted.size) return { imported: 0, invalid, skipped: total }
  const batch = [...accepted.values()]
  if (preview) {
    await db.ready?.()
    const sync = await db.collection('crm_forms_sync').findOne({ _id: 'main', paused: false })
    if (!sync || (sync.source_site && sync.source_site !== site))
      throw new IntakeUnavailable('Confira a pausa do recebimento e o projeto do CRM.')
    const rows = await candidates(db, site, source, batch)
    return { imported: 0, invalid, skipped: total - rows.length }
  }
  const imported = await db.transaction(async (tx) => {
    const options = { session: tx.session }
    const sync = tx.collection('crm_forms_sync')
    // A mesma revisão serializa a pausa, uma reentrega e a recuperação pelo CSV.
    const state = await sync.findOneAndUpdate(
      { _id: 'main', paused: false },
      { $inc: { revision: 1 } },
      { ...options, returnDocument: 'after' }
    )
    if (!state || (state.source_site && state.source_site !== site))
      throw new IntakeUnavailable('Confira a pausa do recebimento e o projeto do CRM.')
    const entries = await candidates(tx, site, source, batch)
    if (!entries.length) return 0
    const result = await tx.collection('crm_entries').bulkWrite(
      entries.map((entry) => ({
        updateOne: {
          filter: { source_site: site, source_form: entry.source_form, source_id: entry.source_id },
          update: { $setOnInsert: entry },
          upsert: true
        }
      })),
      options
    )
    const added = entries.filter((_, i) => Object.hasOwn(result.upsertedIds, i))
    if (!added.length) return 0
    await tx.collection('crm_history').insertMany(
      added.map((entry) => ({
        _id: randomUUID(),
        entry_id: entry._id,
        kind: 'received',
        body:
          source === 'csv'
            ? 'Pedido recuperado do histórico em CSV.'
            : 'Pedido recebido pelo formulário do site.',
        created_at: entry.received_at,
        actor_id: null
      })),
      options
    )
    await sync.updateOne({ _id: 'main' }, { $set: { last_import: new Date() } }, options)
    return added.length
  })
  return { imported, invalid, skipped: total - imported }
}
