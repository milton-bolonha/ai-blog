import { isDeepStrictEqual } from 'node:util'
import type { Db, Document } from 'mongodb'
import { ConfigurationError, schemaId, schemaVersion, validateName, type Row } from './db.js'
import { authCollections } from './schema-auth.js'
import { operationCollections } from './schema-operations.js'
import { formCollections } from './schema-forms.js'
import { searchCollection } from './ads-history.js'
import { checkInitialCollection } from './schema-initial.js'
import type { CollectionSpec } from './schema-types.js'

export const collections = [...authCollections, ...operationCollections, ...formCollections, searchCollection]

function validator(spec: CollectionSpec) {
  const schema = {
    $jsonSchema: {
      bsonType: 'object',
      additionalProperties: false,
      required: [...new Set(['_id', ...spec.required])],
      properties: { _id: { bsonType: 'string', minLength: 1 }, ...spec.properties }
    }
  }
  return spec.expression ? { $and: [schema, { $expr: spec.expression }] } : schema
}

function incompatible(name: string): never {
  throw new ConfigurationError(
    'Estrutura incompatível em ' + name + '. Revise o destino e o esquema antes de continuar.'
  )
}

// Never adopt a database belonging to another application. Version zero is a
// resumable bootstrap, and only the last write makes it usable by the Functions.
export async function initialize(db: Db, confirmation?: string) {
  validateName(db.databaseName)
  const current = new Map(
    (await db.listCollections({}, { nameOnly: false }).toArray()).map((item) => [item.name, item])
  )
  const metadata = db.collection<Row>('crm_schema')
  const identity = { _id: schemaId, database: db.databaseName }
  const marker = await db.client.withSession((session) =>
    session.withTransaction(() => metadata.findOne(identity, { session }), { timeoutMS: 8000 })
  )
  if (marker && ![0, schemaVersion].includes(marker.version)) incompatible('crm_schema')
  const names = new Set(['crm_schema', ...collections.map((spec) => spec.name)])
  const initial = await checkInitialCollection(db, current, names, marker, confirmation)
  if (
    names.size !== collections.length + 1 ||
    [...current.keys()].some((name) => name !== initial?.name && !names.has(name))
  )
    throw new ConfigurationError('O banco tem coleções inesperadas. Confira o nome do banco na MONGODB_URI.')

  for (const spec of collections) {
    const existing = current.get(spec.name)
    if (!existing) continue
    const options = existing.options
    if (
      existing.type !== 'collection' ||
      options?.validationAction !== 'error' ||
      options?.validationLevel !== 'strict' ||
      !isDeepStrictEqual(options.validator, validator(spec))
    )
      incompatible(spec.name)
  }
  if (!marker)
    await metadata.insertOne({
      ...identity,
      version: 0,
      created_at: new Date(),
      ...(initial && { initial_collection: initial })
    })
  let created = 0
  let indexes = 0
  for (const spec of collections) {
    if (!current.has(spec.name)) {
      await db.createCollection(spec.name, {
        validator: validator(spec),
        validationLevel: 'strict',
        validationAction: 'error'
      })
      created++
    }
    if (!spec.indexes?.length) continue
    const collection = db.collection(spec.name)
    const byName = new Map((await collection.listIndexes().toArray()).map((idx) => [idx.name, idx]))
    const missing = spec.indexes.filter((expected) => {
      const actual = byName.get(expected.name)
      if (!actual) return true
      if (
        !isDeepStrictEqual(Object.entries(actual.key), Object.entries(expected.key as Document)) ||
        !!actual.unique !== !!expected.unique ||
        !!actual.sparse !== !!expected.sparse ||
        actual.hidden ||
        actual.expireAfterSeconds !== expected.expireAfterSeconds ||
        !isDeepStrictEqual(actual.partialFilterExpression, expected.partialFilterExpression)
      )
        incompatible(spec.name)
      return false
    })
    if (missing.length) await collection.createIndexes(missing)
    indexes += missing.length
  }

  await db.collection<Row>(searchCollection.name).updateOne(
    { _id: 'main' },
    { $setOnInsert: { entries: [], window: new Date(0), count: 0 } },
    { upsert: true }
  )
  await db.collection<Row>('crm_forms_sync').updateOne(
    { _id: 'main' },
    {
      $setOnInsert: {
        source_site: null,
        source_form: null,
        paused: false,
        pending: false,
        next_page: 1,
        window_runs: 0
      }
    },
    { upsert: true }
  )
  if (marker?.version !== schemaVersion) {
    const result = await metadata.updateOne(
      { ...identity, version: 0 },
      {
        $set: { version: schemaVersion, initialized_at: new Date() }
      }
    )
    if (!result.matchedCount) incompatible('crm_schema')
  }
  return { version: schemaVersion, created, indexes }
}
