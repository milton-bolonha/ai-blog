import type { CollectionSpec } from './schema-types.js'

const optionalDate = { bsonType: ['date', 'null'] }
const optionalString = { bsonType: ['string', 'null'] }
const sourceID = { bsonType: 'string', pattern: '^[A-Za-z0-9_-]{1,128}$' }

export const formCollections: CollectionSpec[] = [
  {
    name: 'crm_forms_sync',
    required: ['source_site', 'source_form', 'paused', 'pending', 'next_page', 'window_runs'],
    properties: {
      _id: { bsonType: 'string', enum: ['main'] },
      source_site: optionalString,
      source_form: optionalString,
      paused: { bsonType: 'bool' },
      pending: { bsonType: 'bool' },
      revision: { bsonType: ['int', 'long'], minimum: 1 },
      last_notice: optionalDate,
      last_import: optionalDate,
      last_check: optionalDate,
      lease_id: optionalString,
      lease_until: optionalDate,
      next_page: { bsonType: 'int', minimum: 1 },
      last_error: optionalString,
      retry_at: optionalDate,
      window_start: optionalDate,
      window_runs: { bsonType: 'int', minimum: 0 }
    }
  },
  {
    name: 'crm_forms_notices',
    required: ['received_at'],
    properties: { received_at: { bsonType: 'date' } },
    indexes: [{ key: { received_at: 1 }, name: 'crm_forms_notices_expiry', expireAfterSeconds: 300 }]
  },
  {
    // O próprio ID de origem é a chave. Não copiar dados do formulário para a varredura.
    name: 'crm_forms_seen',
    required: [],
    properties: { _id: sourceID }
  },
  {
    name: 'crm_forms_issues',
    required: ['reason', 'detected_at'],
    properties: {
      _id: sourceID,
      reason: { enum: ['invalid', 'missing', 'spam'] },
      detected_at: { bsonType: 'date' }
    }
  },
  {
    name: 'crm_suppressions',
    required: ['source_site', 'source_form', 'source_id', 'expires_at'],
    properties: {
      source_site: sourceID,
      source_form: sourceID,
      source_id: sourceID,
      // null é uma supressão sem prazo, inclusive para spam confirmado.
      expires_at: optionalDate
    },
    indexes: [
      {
        key: { source_site: 1, source_form: 1, source_id: 1 },
        name: 'crm_suppressions_source',
        unique: true
      }
    ]
  }
]
