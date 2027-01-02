import { mongoUriSource } from './env.js'
import { ConfigurationError, connection } from '../server/db.js'
import { initialize } from '../server/schema.js'
import { describeInitFailure } from './init-error.js'

let stage = 'configuração'
async function main() {
  const args = process.argv.slice(2)
  if (args.length && (args.length !== 2 || args[0] !== '--preservar-vazia' || !args[1]))
    throw new ConfigurationError('Use npm run db:init ou npm run db:init -- --preservar-vazia BANCO.COLECAO.')
  const { client, db } = connection(process.env)
  try {
    stage = 'conexão com o Atlas'
    await client.connect()
    stage = 'preparação do banco'
    const result = await initialize(db, args[1])
    console.log(
      'CRM pronto em %s (versão %d). Novas coleções de aplicação: %d. Novos índices: %d.',
      db.databaseName,
      result.version,
      result.created,
      result.indexes
    )
  } finally {
    await client.close()
  }
}

main().catch((error) => {
  // Driver messages may include connection details or the document that failed validation.
  const reason = error instanceof ConfigurationError ? error.message : describeInitFailure(error)
  console.error('Falha na etapa de %s. %s', stage, reason)
  console.error('Origem de MONGODB_URI: %s.', mongoUriSource)
  process.exitCode = 1
})
