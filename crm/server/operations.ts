import { z } from 'zod'
import type { User } from '../shared.js'
import type { Database } from './db.js'
import { mutate } from './operations-commands.js'
import { missing, Rejected, uuid } from './operations-policy.js'
import { day, detail, list } from './operations-queries.js'

async function body(request: Request) {
  const type = request.headers.get('content-type')?.split(';', 1)[0]?.trim().toLowerCase()
  if (type !== 'application/json') throw new Rejected(415, 'Envie o conteúdo em JSON.')
  try {
    return await request.json()
  } catch {
    throw new Rejected(400, 'Não foi possível ler os dados enviados.')
  }
}

async function route(request: Request, db: Database, user: User) {
  const { pathname, searchParams } = new URL(request.url)
  const params = Object.fromEntries(searchParams)
  if (searchParams.size !== Object.keys(params).length) throw new Rejected(422, 'Filtro repetido.')
  const get = request.method === 'GET'
  const post = request.method === 'POST'
  if (post && searchParams.size) throw new Rejected(422, 'Envie os campos apenas no corpo do pedido.')
  if (pathname === '/api/meu-dia' && get) return day(db, user, params)
  if (pathname === '/api/entradas' && get) return list(db, user, params, 'entradas')
  if (pathname === '/api/oportunidades' && get) return list(db, user, params, 'oportunidades')
  if (pathname === '/api/busca' && post) return list(db, user, await body(request), 'busca')
  const entry = /^\/api\/entradas\/([^/]+)(\/historico)?$/.exec(pathname)
  const parsed = uuid.safeParse(entry?.[1])
  if (!entry || !parsed.success) missing()
  const id = parsed.data
  if (get) return detail(db, user, id, params, Boolean(entry[2]))
  if (post && !entry[2])
    return mutate(db, user, id, await body(request), request.headers.get('idempotency-key'))
  throw new Rejected(405, 'Método não permitido.')
}

/** Recebe a identidade verificada pela API, sem aceitar papéis ou autores enviados pelo navegador. */
export async function operations(request: Request, db: Database, user: User): Promise<Response> {
  try {
    return Response.json(await route(request, db, user))
  } catch (error) {
    if (error instanceof Rejected) return Response.json({ error: error.message }, { status: error.status })
    if (error instanceof z.ZodError)
      return Response.json({ error: 'Confira os campos enviados.' }, { status: 422 })
    throw error
  }
}
