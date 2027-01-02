import type { History } from '../inteligencia/pesquisa.js'
import { validReferences, type SearchEntry } from '../inteligencia/referencias.js'
import type { Database } from './db.js'
import type { CollectionSpec } from './schema-types.js'

export const searchCollection: CollectionSpec = {
  name: 'crm_ad_searches',
  required: ['entries', 'window', 'count'],
  properties: {
    _id: { enum: ['main'] },
    window: { bsonType: 'date' },
    count: { bsonType: ['int', 'long'], minimum: 0 },
    entries: {
      bsonType: 'array', maxItems: 20,
      items: {
        bsonType: 'object', additionalProperties: false,
        required: ['id', 'createdAt', 'site', 'market', 'key', 'report'],
        properties: {
          id: { bsonType: 'string', maxLength: 36 }, createdAt: { bsonType: 'string', maxLength: 24 },
          site: { bsonType: 'string' }, market: { bsonType: 'string', pattern: '^[A-Z]{2}$' },
          key: { bsonType: 'string' }, report: { bsonType: 'object' }
        }
      }
    }
  }
}

type Entry = SearchEntry & { site: string; market: string; key: string }
type Document = { _id: string; entries: Entry[]; window: Date; count: number }

// Um documento por banco da edição. A atualização atômica mantém até 20 pesquisas
// para a equipe, inclusive quando duas Functions concluem consultas simultâneas.
export function teamHistory(db: Database, site: string, market: string): History {
  const store = () => db.collection<Document>(searchCollection.name)
  const filter = { _id: 'main' }
  const options = { maxTimeMS: 3000 }
  return {
    async list() {
      const doc = await store().findOne(filter, options)
      if (!doc) throw Error('Inicialize a pesquisa no CRM.')
      return doc.entries
        .filter(row => row.site === site && row.market === market && validReferences(row.report))
        .map(({ id, createdAt, report }) => ({ id, createdAt, report }))
    },
    async reserve() {
      const now = new Date()
      const expired = { $lte: ['$window', new Date(now.getTime() - 60_000)] }
      const result = await store().findOneAndUpdate(filter, [{ $set: {
        count: { $cond: [expired, 1, { $add: ['$count', 1] }] },
        window: { $cond: [expired, now, '$window'] }
      } }], { ...options, returnDocument: 'after', projection: { count: 1 } })
      if (!result) throw Error('Inicialize a pesquisa no CRM.')
      return result.count <= 6
    },
    async save(entry) {
      const key = entry.report.term.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
      const row = { ...entry, site, market, key }
      const remaining = { $filter: { input: '$entries', as: 'old', cond: { $or: [
        { $ne: ['$$old.site', site] }, { $ne: ['$$old.market', market] }, { $ne: ['$$old.key', { $literal: key }] }
      ] } } }
      const result = await store().updateOne(filter, [{ $set: {
        entries: { $slice: [{ $concatArrays: [{ $literal: [row] }, remaining] }, 20] }
      } }], options)
      if (!result.matchedCount) throw Error('Histórico indisponível.')
    }
  }
}
