import { MongoClient, type ClientSession, type Collection, type Db, type Document } from 'mongodb'
import { ConfigurationError } from './db-failure.js'
export { ConfigurationError }

// UUIDs and token hashes are strings, including references between collections.
export type Row = { _id: string; [key: string]: any }
export type Store = {
  collection<T extends Document = Row>(name: string): Collection<T>
  session?: ClientSession
}
type MarkConnection = (stage: 'connect' | 'marker') => void
export type Database = Store & {
  ready?(mark?: MarkConnection): Promise<void>
  transaction<T>(fn: (tx: Store) => Promise<T>): Promise<T>
}
export const schemaVersion = 1
export const schemaId = 'io-cmyk-crm'

export function validateName(name: string | undefined): asserts name is string {
  if (!name || !/^[a-z][a-z0-9_]{2,37}$/.test(name) || ['admin', 'config', 'local', 'test'].includes(name))
    throw new ConfigurationError(
      'Inclua na MONGODB_URI o nome exclusivo do banco após a barra (3 a 38 caracteres, em minúsculas).',
      'database'
    )
}

export function connection(env: NodeJS.ProcessEnv) {
  const uri = env.MONGODB_URI?.trim()
  if (!uri) throw new ConfigurationError('Defina MONGODB_URI com a conexão do MongoDB.', 'uri_missing')
  if (!/^mongodb(?:\+srv)?:\/\//.test(uri))
    throw new ConfigurationError('Confira o início da MONGODB_URI. Use somente o valor da URI.', 'uri_format')
  // Require a single explicit path segment, even if the query supplies dbName.
  const name = uri.split('?', 1)[0].split('/').slice(3).join('/')
  validateName(name)
  let client: MongoClient
  try {
    client = new MongoClient(uri, {
      appName: schemaId,
      maxPoolSize: 5,
      minPoolSize: 0,
      maxIdleTimeMS: 60000,
      serverSelectionTimeoutMS: 6000,
      connectTimeoutMS: 6000,
      waitQueueTimeoutMS: 4000,
      retryWrites: true,
      readPreference: 'primary',
      writeConcern: { w: 'majority' }
    })
  } catch {
    throw new ConfigurationError('Confira o formato da MONGODB_URI e a codificação da senha.', 'uri_format')
  }
  const opts = client.options
  if (opts.dbName !== name)
    throw new ConfigurationError('Confira o nome do banco no caminho da MONGODB_URI.', 'database')
  const loopback =
    !env.NETLIFY && env.NODE_ENV !== 'production' && /^mongodb:\/\/127\.0\.0\.1:\d+\//.test(uri)
  // The driver translates tlsAllowInvalid* into native Node TLS options.
  if (
    (!opts.tls && !loopback) ||
    opts.tlsInsecure ||
    opts.rejectUnauthorized === false ||
    opts.checkServerIdentity
  )
    throw new ConfigurationError('Use TLS com verificação de certificado e de servidor.', 'tls_required')
  return { client, db: client.db() }
}

export function fromMongo(db: Db, project?: string) {
  const collection = <T extends Document = Row>(name: string) => db.collection<T>(name)
  let checked: Promise<void> | undefined
  async function check(mark?: MarkConnection) {
    // Uma primeira conexão mal-sucedida pode deixar a topologia do driver fechada.
    // connect() a reabre na próxima tentativa e reaproveita o pool se ele já estiver ativo.
    mark?.('connect')
    await db.client.connect()
    mark?.('marker')
    const marker = await collection('crm_schema').findOne(
      { _id: schemaId, version: schemaVersion, database: db.databaseName },
      { projection: { _id: 1, project_id: 1 }, maxTimeMS: 4000 }
    )
    if (!marker)
      throw new ConfigurationError(
        'Banco sem o marcador esperado. Confira o destino e a versão. Preserve os dados existentes antes de prosseguir.'
      )
    if (project !== undefined && (!project || marker.project_id !== project))
      throw new ConfigurationError('O vínculo do projeto não confere. Verifique CRM_SITE_ID.', 'project')
  }
  function ready(mark?: MarkConnection) {
    return (checked ??= check(mark).catch((error) => {
      checked = undefined
      throw error
    }))
  }
  return {
    collection,
    ready,
    async transaction(fn) {
      await ready()
      return db.client.withSession((session) =>
        session.withTransaction(() => fn({ collection, session }), {
          readConcern: { level: 'snapshot' },
          writeConcern: { w: 'majority' },
          readPreference: 'primary',
          timeoutMS: 8000
        })
      )
    }
  } satisfies Database
}

// One lazy pool per warm Function. The public contact route validates input before connecting.
let shared: ReturnType<typeof fromMongo> | undefined
function runtime() {
  if (!shared) {
    const project = process.env.CRM_SITE_ID
    if (!project || project !== process.env.SITE_ID)
      throw new ConfigurationError('Projeto do CRM indisponível.', 'project')
    shared = fromMongo(connection(process.env).db, project)
  }
  return shared
}
export const database = {
  ready: (mark?: MarkConnection) => runtime().ready(mark),
  collection: <T extends Document = Row>(name: string) => runtime().collection<T>(name),
  transaction: (fn) => runtime().transaction(fn)
} satisfies Database
