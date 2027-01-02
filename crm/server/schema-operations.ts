import type { CollectionSpec } from './schema-types.js'

const string = { bsonType: 'string' }
const optionalString = { bsonType: ['string', 'null'] }
const date = { bsonType: 'date' }
const optionalDate = { bsonType: ['date', 'null'] }
const version = { bsonType: 'int', minimum: 1 }
const name = { ...string, minLength: 1, maxLength: 100 }
const description = { ...string, minLength: 1, maxLength: 160 }
const sameCondition = (field: string, value: string, nullable: string) => ({
  $eq: [{ $eq: [field, value] }, { $eq: [nullable, null] }]
})

export const operationCollections: CollectionSpec[] = [
  {
    name: 'crm_entries',
    required: [
      'source_site',
      'source_form',
      'source_id',
      'received_at',
      'name',
      'phone',
      'email',
      'subject',
      'message',
      'status',
      'owner_id',
      'contact_id',
      'version'
    ],
    properties: {
      source_site: string,
      source_form: string,
      source_id: string,
      received_at: date,
      name: string,
      phone: string,
      email: optionalString,
      subject: string,
      message: string,
      status: { enum: ['new', 'active', 'waiting', 'closed'] },
      owner_id: optionalString,
      contact_id: optionalString,
      version,
      accessed_at: date
    },
    expression: sameCondition('$status', 'new', '$owner_id'),
    indexes: [
      { name: 'crm_entries_source', key: { source_site: 1, source_form: 1, source_id: 1 }, unique: true },
      {
        name: 'crm_entries_contact',
        key: { contact_id: 1 },
        partialFilterExpression: { contact_id: { $type: 'string' } }
      },
      { name: 'crm_entries_owner_time', key: { owner_id: 1, received_at: -1, _id: -1 } },
      { name: 'crm_entries_queue_time', key: { status: 1, received_at: -1, _id: -1 } },
      { name: 'crm_entries_time', key: { received_at: -1, _id: -1 } }
    ]
  },
  {
    name: 'crm_history',
    required: ['entry_id', 'actor_id', 'kind', 'body', 'created_at'],
    properties: { entry_id: string, actor_id: optionalString, kind: string, body: string, created_at: date },
    indexes: [{ name: 'crm_history_time', key: { entry_id: 1, created_at: -1, _id: -1 } }]
  },
  {
    name: 'crm_contacts',
    required: ['name', 'company', 'phone', 'email', 'version'],
    properties: {
      name,
      company: { ...name, ...optionalString },
      phone: string,
      email: optionalString,
      version,
      linked_at: date
    },
    indexes: [
      { name: 'crm_contacts_phone', key: { phone: 1 } },
      {
        name: 'crm_contacts_email',
        key: { email: 1 },
        partialFilterExpression: { email: { $type: 'string' } }
      }
    ]
  },
  {
    name: 'crm_followups',
    required: ['entry_id', 'due_at', 'task', 'status', 'finished_at'],
    properties: {
      entry_id: string,
      due_at: date,
      task: description,
      status: { enum: ['pending', 'complete', 'cancel', 'rescheduled'] },
      finished_at: optionalDate
    },
    expression: sameCondition('$status', 'pending', '$finished_at'),
    indexes: [
      {
        name: 'crm_one_pending_followup',
        key: { entry_id: 1 },
        unique: true,
        partialFilterExpression: { status: 'pending' }
      },
      { name: 'crm_followups_due', key: { due_at: 1 }, partialFilterExpression: { status: 'pending' } }
    ]
  },
  {
    // O identificador da entrada também é a chave única da oportunidade.
    name: 'crm_deals',
    required: ['stage', 'solution', 'cents', 'reason', 'closed_at'],
    properties: {
      stage: { enum: ['conversation', 'proposal', 'negotiation', 'won', 'lost'] },
      solution: description,
      cents: { bsonType: ['int', 'null'], minimum: 0 },
      reason: { ...description, ...optionalString },
      closed_at: optionalDate
    },
    expression: {
      $and: [
        { $eq: [{ $eq: ['$stage', 'lost'] }, { $ne: ['$reason', null] }] },
        { $eq: [{ $in: ['$stage', ['won', 'lost']] }, { $ne: ['$closed_at', null] }] }
      ]
    },
    indexes: [{ name: 'crm_deals_stage', key: { stage: 1 } }]
  },
  {
    name: 'crm_operation_log',
    required: ['actor_id', 'entry_id', 'action', 'created_at'],
    properties: { actor_id: string, entry_id: string, action: string, created_at: date },
    indexes: [{ name: 'crm_operation_log_entry', key: { entry_id: 1, created_at: 1 } }]
  },
  {
    name: 'crm_commands',
    required: ['fingerprint', 'result_version', 'expires_at'],
    properties: { fingerprint: string, result_version: version, expires_at: date },
    indexes: [{ name: 'crm_command_expiry', key: { expires_at: 1 }, expireAfterSeconds: 0 }]
  }
]
