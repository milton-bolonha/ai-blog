import { mongoUriSource } from './env.js'
import { describeInitFailure } from './init-error.js'
import { MongoServerError } from 'mongodb'
import { AdminError, manageUser } from '../server/admin.js'
import { ConfigurationError, connection, fromMongo } from '../server/db.js'

let connectionInfo: ReturnType<typeof connection> | undefined
try {
  const project = process.env.CRM_SITE_ID
  if (!project || (process.env.SITE_ID && process.env.SITE_ID !== project)) {
    throw new AdminError('Confira CRM_SITE_ID e o projeto selecionado.')
  }
  connectionInfo = connection(process.env)
  const args = process.argv.slice(2)
  // Somente a primeira criação pode ocorrer antes do vínculo com o projeto.
  const db = fromMongo(connectionInfo.db, args[0] === 'create' ? undefined : project)
  const result = await manageUser(db, project, args)
  console.log('UUID interno do CRM', result.id)
  if (result.code) console.log('Código único válido por 15 minutos', result.code)
} catch (error) {
  if (error instanceof AdminError || error instanceof ConfigurationError) console.error(error.message)
  else if (error instanceof MongoServerError && error.code === 11000) {
    console.error(
      'Vínculo já cadastrado. Para renovar o código antes de criar a primeira passkey, use ' +
        'npm run crm:user -- initial UUID_INTERNO_DO_CRM operador-01 na raiz do projeto.'
    )
  } else {
    console.error('Falha na administração do CRM.', describeInitFailure(error))
    console.error('Origem de MONGODB_URI:', mongoUriSource)
  }
  process.exitCode = 1
} finally {
  await connectionInfo?.client.close()
}
