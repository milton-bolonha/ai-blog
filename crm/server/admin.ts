import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { schemaId, type Database, type Store } from './db.js'
import { audit, digest, endSessions } from './auth-keys.js'

export class AdminError extends Error {}

const role = z.enum(['manager', 'agent'])
const operator = z.string().regex(/^[A-Za-z0-9._-]{1,80}$/)
const member = z.uuid().toLowerCase()
const command = z.union([
  z.tuple([z.literal('create'), z.guid().toLowerCase(), role, z.string().trim().min(1).max(100), operator]),
  z.tuple([z.literal('role'), member, role, operator]),
  z.tuple([z.enum(['initial', 'recovery', 'block', 'revoke']), member, operator])
])

async function approve(tx: Store, id: string, purpose: 'initial' | 'recovery', approved_by: string) {
  const code = randomUUID()
  const now = new Date()
  await tx.collection('crm_enrollments').replaceOne(
    { _id: id },
    {
      _id: id,
      digest: digest(code),
      approved_by,
      purpose,
      created_at: now,
      expires_at: new Date(now.getTime() + 15 * 60_000)
    },
    { session: tx.session, upsert: true }
  )
  await audit(tx, id, purpose + '_approved:' + approved_by)
  return { id, code }
}

// Somente a CLI do operador chama esta função. Não há rota pública de administração.
export async function manageUser(
  db: Database,
  project: string,
  args: string[]
): Promise<{ id: string; code?: string }> {
  if (!project || project.trim() !== project) throw new AdminError('Confira CRM_SITE_ID.')
  const parsed = command.safeParse(args)
  if (!parsed.success) throw new AdminError('Argumentos inválidos. Consulte os comandos em crm/README.md.')
  const input = parsed.data
  return db.transaction(async (tx) => {
    const users = tx.collection('crm_users')
    const options = { session: tx.session }
    const now = new Date()
    if (input[0] === 'create') {
      const [, identity_id, role, name, operator] = input
      // Only the first operator can bind this database to a Netlify project.
      const binding = await tx
        .collection('crm_schema')
        .updateOne(
          { _id: schemaId, $or: [{ project_id: { $exists: false } }, { project_id: project }] },
          { $set: { project_id: project } },
          options
        )
      if (!binding.matchedCount) throw new AdminError('Este banco já pertence a outro projeto CRM.')
      const id = randomUUID()
      await users.insertOne(
        {
          _id: id,
          name,
          role,
          status: 'pending',
          project_id: project,
          identity_id,
          auth_attempts: 0,
          auth_window: now
        },
        options
      )
      return approve(tx, id, 'initial', operator)
    }

    const [action, id] = input
    const operator = input[0] === 'role' ? input[3] : input[2]
    const user = await users.findOne({ _id: id, project_id: project }, options)
    if (!user && action === 'initial') {
      // Ajude o operador a corrigir o comando sem reemitir um código por outro tipo de ID.
      const pending = await users.findOne(
        { identity_id: id, project_id: project, status: 'pending' },
        { ...options, projection: { _id: 1 } }
      )
      if (pending && member.safeParse(pending._id).success) {
        throw new AdminError(
          'Você informou o UUID do Identity. Use o UUID interno do CRM no comando abaixo, na raiz.\n' +
            `npm run crm:user -- initial ${pending._id} ${operator}`
        )
      }
    }
    if (!user?.identity_id || user.status === 'blocked') {
      throw new AdminError('Vínculo ausente ou bloqueado neste projeto.')
    }
    const keys = tx.collection('crm_passkeys')
    const activeKeys = { user_id: id, revoked_at: null }
    if (action === 'initial' && (user.status !== 'pending' || (await keys.findOne(activeKeys, options)))) {
      throw new AdminError('Aprovação inicial exige conta pendente sem chave ativa.')
    }
    const role = input[0] === 'role' ? input[2] : user.role
    if (action === 'role' && role === user.role) throw new AdminError('A conta já possui este perfil.')
    if (user.role === 'manager' && user.status === 'active' && (action === 'block' || role !== 'manager')) {
      // Gravar também no gestor que permanece ativo evita que dois desligamentos
      // simultâneos aprovem um ao outro em snapshots diferentes.
      const backup = await users.updateOne(
        { _id: { $ne: id }, project_id: project, role: 'manager', status: 'active' },
        { $inc: { access_version: 1 } },
        options
      )
      if (!backup.matchedCount) throw new AdminError('Mantenha pelo menos um gestor ativo neste projeto.')
    }
    const status = action === 'block' ? 'blocked' : action === 'recovery' ? 'pending' : user.status
    await users.updateOne({ _id: id }, { $set: { role, status }, $inc: { access_version: 1 } }, options)
    await endSessions(tx, id)
    if (action === 'block' || action === 'recovery') {
      await keys.updateMany(activeKeys, { $set: { revoked_at: now } }, options)
    }
    if (action === 'initial' || action === 'recovery') return approve(tx, id, action, operator)
    await tx.collection('crm_enrollments').deleteOne({ _id: id }, options)
    await audit(tx, id, (action === 'role' ? 'role_' + role : action) + ':' + operator)
    return { id }
  })
}
