import { mongoUriSource } from './env.js'
import { describeInitFailure } from './init-error.js'
import { ConfigurationError, connection, fromMongo } from '../server/db.js'
import { databaseFailure, loginReference } from '../server/db-failure.js'

// Mesma abertura da Function. Apenas connect e findOne no marcador do CRM.
async function check() {
  const project = process.env.CRM_SITE_ID
  if (!project?.trim() || project !== project.trim() || (process.env.SITE_ID && process.env.SITE_ID !== project))
    throw new ConfigurationError('Confira CRM_SITE_ID e o projeto selecionado.', 'project')
  const { client, db } = connection(process.env)
  try {
    await fromMongo(db, project).ready()
  } finally {
    await client.close()
  }
}

console.log('Origem de MONGODB_URI: %s.', mongoUriSource)
try {
  await check()
  console.log('Conexão local, versão do banco e vínculo com o projeto confirmados. Nenhum dado foi alterado.')
} catch (error) {
  const reference = loginReference('database', databaseFailure(error).kind)
  const reason = error instanceof ConfigurationError ? error.message : describeInitFailure(error)
  console.error('%s — %s', reference, reason)
  process.exitCode = 1
}
