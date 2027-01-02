import type { CollectionSpec } from './schema-types.js'

const date = { bsonType: 'date' }
const optionalDate = { bsonType: ['date', 'null'] }
const id = { bsonType: 'string', minLength: 1 }
const hash = { bsonType: 'string', pattern: '^[0-9a-f]{64}$' }
const count = { bsonType: 'int', minimum: 0 }

export const authCollections: CollectionSpec[] = [
  {
    name: 'crm_users',
    required: ['name', 'role', 'status'],
    properties: {
      name: { ...id, maxLength: 100 },
      role: { enum: ['manager', 'agent'] },
      status: { enum: ['pending', 'active', 'blocked'] },
      project_id: id,
      identity_id: { ...id, pattern: '^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$' },
      auth_window: date,
      auth_attempts: count,
      access_version: count,
      assigned_at: date
    },
    expression: { $eq: [{ $type: '$project_id' }, { $type: '$identity_id' }] },
    indexes: [
      {
        name: 'crm_identity',
        key: { project_id: 1, identity_id: 1 },
        unique: true,
        // Usuários da demonstração não têm vínculo com o Identity.
        partialFilterExpression: { identity_id: { $exists: true } }
      },
      { name: 'crm_active_users', key: { status: 1, role: 1, name: 1 } }
    ]
  },
  {
    name: 'crm_passkeys',
    required: ['user_id', 'credential', 'public_key', 'counter', 'transports', 'created_at', 'revoked_at'],
    properties: {
      user_id: id,
      credential: { ...id, maxLength: 1500 },
      public_key: { bsonType: 'binData' },
      counter: { bsonType: ['int', 'long', 'double'], minimum: 0, maximum: 4294967295, multipleOf: 1 },
      transports: { bsonType: 'array', maxItems: 10, items: { bsonType: 'string' } },
      created_at: date,
      last_used_at: optionalDate,
      revoked_at: optionalDate
    },
    indexes: [
      { name: 'crm_credential', key: { credential: 1 }, unique: true },
      { name: 'crm_active_passkeys', key: { user_id: 1, revoked_at: 1, created_at: 1 } }
    ]
  },
  {
    name: 'crm_auth_log',
    required: ['user_id', 'action', 'created_at'],
    properties: { user_id: id, action: id, created_at: date },
    indexes: [{ name: 'crm_auth_log_by_user', key: { user_id: 1, created_at: -1 } }]
  },
  {
    // _id = UUID do usuário. Só pode haver uma autorização por vez.
    name: 'crm_enrollments',
    required: ['digest', 'approved_by', 'purpose', 'created_at', 'expires_at'],
    properties: {
      digest: hash,
      approved_by: { ...id, maxLength: 80 },
      purpose: { enum: ['initial', 'recovery'] },
      created_at: date,
      expires_at: date
    },
    expression: {
      $and: [
        { $gte: ['$expires_at', '$created_at'] },
        { $lte: ['$expires_at', { $add: ['$created_at', 15 * 60_000] }] }
      ]
    },
    indexes: [
      { name: 'crm_enrollment_digest', key: { digest: 1 }, unique: true },
      { name: 'crm_enrollment_expiry', key: { expires_at: 1 }, expireAfterSeconds: 0 }
    ]
  },
  {
    name: 'crm_sessions',
    required: [
      'user_id',
      'passkey_id',
      'created_at',
      'last_used_at',
      'expires_at',
      'request_window',
      'requests'
    ],
    properties: {
      _id: hash,
      user_id: id,
      passkey_id: id,
      created_at: date,
      last_used_at: date,
      expires_at: date,
      request_window: date,
      requests: count
    },
    indexes: [
      { name: 'crm_session_user', key: { user_id: 1 } },
      { name: 'crm_session_expiry', key: { expires_at: 1 }, expireAfterSeconds: 0 },
      { name: 'crm_session_idle', key: { last_used_at: 1 }, expireAfterSeconds: 1800 }
    ]
  },
  {
    name: 'crm_challenges',
    required: ['user_id', 'session_hash', 'csrf_hash', 'operation', 'target', 'challenge', 'expires_at'],
    properties: {
      _id: hash,
      user_id: id,
      session_hash: { ...hash, bsonType: ['string', 'null'] },
      csrf_hash: hash,
      operation: { enum: ['login', 'enroll', 'add', 'remove', 'backup'] },
      target: { bsonType: ['string', 'null'] },
      challenge: id,
      expires_at: date
    },
    expression: {
      $and: [
        { $eq: [{ $in: ['$operation', ['add', 'remove', 'backup']] }, { $ne: ['$session_hash', null] }] },
        { $eq: [{ $eq: ['$operation', 'remove'] }, { $ne: ['$target', null] }] }
      ]
    },
    indexes: [
      { name: 'crm_challenge_user', key: { user_id: 1, session_hash: 1 } },
      { name: 'crm_challenge_expiry', key: { expires_at: 1 }, expireAfterSeconds: 0 }
    ]
  }
]
