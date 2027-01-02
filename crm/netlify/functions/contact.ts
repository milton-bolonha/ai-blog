import { createHash } from 'node:crypto'
import type { Context } from '@netlify/functions'
import { z } from 'zod'
import { database } from '../../server/db.js'
import { logContactFailure } from '../../server/diagnostics.js'
import { permitted } from '../../server/environment.js'
import { checkRequest, problem, protect } from '../../server/handler.js'
import { saveLocalSubmissions } from '../../server/intake.js'

// A única rota de escrita pública. Não aceita sessão do painel nem devolve dados do CRM.
async function receive(req: Request, ctx: Context) {
  const env = process.env
  const url = new URL(req.url)
  const site = ctx.site.id
  if (!site || !permitted(env, ctx, url) || url.pathname !== '/receber/contato') return problem(404, 'Indisponível.')
  if (req.method !== 'POST') return problem(405, 'Método inválido.')
  const invalid = await checkRequest(req, env.CRM_ORIGIN!)
  if (invalid) return invalid
  const key = z.uuidv4().safeParse(req.headers.get('Idempotency-Key'))
  const data = await req.json()
  if (!key.success || data['bot-field'] !== '' || Object.hasOwn(data, 'form-name')) {
    return problem(422, 'Confira os campos.')
  }
  // Repetir o mesmo envio após uma falha de rede não deve criar outra ficha.
  // Incluir o conteúdo impede um identificador escolhido pelo cliente de ocultar outro pedido.
  const fields = [data.name, data.whatsapp, data.email, data.assunto, data.message]
  const id = createHash('sha256').update(JSON.stringify([key.data, ...fields])).digest('hex')
  const result = await saveLocalSubmissions(database, site, 'direct', [
    { id, created_at: new Date().toISOString(), data }
  ])
  if (result.invalid) return problem(422, 'Confira os campos.')
  return Response.json({ received: true })
}

export default async (req: Request, ctx: Context) => {
  try {
    return protect(await receive(req, ctx))
  } catch (error) {
    logContactFailure(error)
    return protect(problem(503, 'Não foi possível confirmar o pedido. Tente novamente.'))
  }
}
