import { randomUUID } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { MongoClient } from 'mongodb'
import { MongoMemoryReplSet } from 'mongodb-memory-server-core'
import { fromMongo } from './db.js'
import { initialize } from './schema.js'

// Integration tests and the explicit demo use a private loopback replica set.
// Never read the customer's connection string or load .env.local here.
export async function localDatabase() {
  const server = await MongoMemoryReplSet.create({
    instanceOpts: [{ launchTimeout: 60000 }],
    binary: {
      version: '8.0.40',
      downloadDir: fileURLToPath(new URL('../.cache/mongodb-binaries/', import.meta.url))
    },
    replSet: { count: 1, ip: '127.0.0.1', storageEngine: 'wiredTiger' }
  })
  const uri = server.getUri('', '127.0.0.1')
  const client = new MongoClient(uri)
  async function close() {
    try {
      await client.close()
    } finally {
      await server.stop()
    }
  }
  try {
    await client.connect()
    const raw = client.db('test_' + randomUUID().replaceAll('-', ''))
    await initialize(raw)
    return { db: fromMongo(raw), close, raw, uri }
  } catch (error) {
    await close()
    throw error
  }
}
