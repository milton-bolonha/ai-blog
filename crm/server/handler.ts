import type { Database } from './db.js'
import type { User } from '../shared.js'
import { operations } from './operations.js'
import { inteligencia, snapshot } from '../inteligencia/privado.js'
import { adSearch } from '../inteligencia/pesquisa.js'
import { teamHistory } from './ads-history.js'

export type Env = Record<string, string | undefined>
export type Session = User & { csrf: string }
export function problem(status: number, error: string) {
  return Response.json({ error }, { status })
}

export function protect(response: Response) {
  response.headers.set('Cache-Control', 'private, no-store')
  response.headers.set('X-Content-Type-Options', 'nosniff')
  response.headers.set('Referrer-Policy', 'no-referrer')
  response.headers.set('X-Robots-Tag', 'noindex, nofollow')
  response.headers.set(
    'Content-Security-Policy',
    "default-src 'none'; frame-ancestors 'none'; base-uri 'none'"
  )
  response.headers.set('Cross-Origin-Resource-Policy', 'same-origin')
  return response
}

// A API aceita dados simples, incluindo os objetos WebAuthn. O cliente nunca
// escolhe operadores do MongoDB, caminhos de campos ou propriedades de protótipo.
const allowedField = (key: string) =>
  !key.startsWith('$') &&
  !key.includes('.') &&
  !key.includes('\0') &&
  !['__proto__', 'prototype', 'constructor'].includes(key)

function simpleData(value: unknown, depth = 0): boolean {
  if (value === null || typeof value !== 'object') return true
  if (depth >= 8) return false
  const fields = Object.entries(value)
  return fields.length <= 128 && fields.every(([key, child]) => allowedField(key) && simpleData(child, depth + 1))
}

export async function checkRequest(request: Request, origin: string): Promise<Response | null> {
  const url = new URL(request.url)
  const from = request.headers.get('Origin')
  if (
    url.origin !== origin ||
    (from && from !== origin) ||
    (request.headers.has('Sec-Fetch-Site') &&
      !['same-origin', 'none'].includes(request.headers.get('Sec-Fetch-Site')!))
  ) {
    return problem(403, 'Origem inválida.')
  }
  if (url.search.length > 1500) return problem(414, 'Endereço muito longo.')
  if (request.method === 'GET') {
    const keys = [...url.searchParams.keys()]
    if (keys.some((key) => !allowedField(key)) || new Set(keys).size !== keys.length)
      return problem(422, 'Filtros inválidos.')
    return null
  }
  if (request.method !== 'POST') return problem(405, 'Método inválido.')
  if (from !== origin) return problem(403, 'Origem inválida.')
  if (url.search) return problem(422, 'Envie os campos apenas no corpo do pedido.')
  const type = request.headers.get('Content-Type') ?? ''
  const encoding = request.headers.get('Content-Encoding') ?? 'identity'
  if (!/^application\/json(?:;\s*charset=(?:"utf-8"|utf-8))?$/i.test(type) || !/^identity$/i.test(encoding)) {
    return problem(415, 'Envie dados em JSON.')
  }
  const tooLarge = () => problem(413, 'Pedido muito grande.')
  const invalid = () => problem(400, 'Corpo do pedido inválido.')
  const length = request.headers.get('Content-Length')
  if (length !== null && !/^\d+$/.test(length)) return invalid()
  const maxBytes = 32768
  if (Number(length) > maxBytes) return tooLarge()
  // Ler a cópia com limite real antes de autenticar. O corpo original segue
  // disponível para o esquema estrito de cada operação.
  try {
    const reader = request.clone().body?.getReader()
    if (!reader) return invalid()
    const bytes = new Uint8Array(maxBytes)
    let size = 0
    for (;;) {
      const chunk = await reader.read()
      if (chunk.done) break
      if (size + chunk.value.byteLength > maxBytes) {
        void reader.cancel().catch(() => {})
        return tooLarge()
      }
      bytes.set(chunk.value, size)
      size += chunk.value.byteLength
    }
    const body: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(0, size)))
    if (!body || typeof body !== 'object' || Array.isArray(body) || !simpleData(body)) return invalid()
  } catch {
    return invalid()
  }
  return null
}

// Both the development harness and production invoke these routes after authentication.
export async function privateRoutes(request: Request, db: Database, user: Session, source?: 'identity') {
  const { pathname } = new URL(request.url)
  if (pathname === '/api/inteligencia/anuncios') {
    if (source !== 'identity' || !['manager', 'agent'].includes(user.role))
      return problem(403, 'Acesso restrito à equipe.')
    const context = snapshot()
    if (!context) return problem(503, 'Confira o mercado e o domínio da edição.')
    return adSearch(request, context, teamHistory(db, context.site, context.market))
  }
  if (pathname === '/api/inteligencia' && request.method === 'GET') {
    if (source !== 'identity') return problem(403, 'Acesso restrito à equipe.')
    return inteligencia(request, user.role)
  }
  if (pathname === '/api/me' && request.method === 'GET') {
    const { id, name, role, csrf } = user
    return Response.json({ id, name, role, csrf })
  }
  if (request.method === 'GET' && (pathname === '/api/sincronizacao' || pathname === '/api/meu-dia')) {
    // Share a single session check and HTTP round-trip for the dashboard.
    const day = pathname === '/api/meu-dia' ? await operations(request, db, user) : null
    if (day && !day.ok) return day
    const state = await db.collection('crm_forms_sync').findOne(
      { _id: 'main' },
      { projection: { last_import: 1 }, maxTimeMS: 3000 }
    )
    const sync = { lastImport: state?.last_import ?? null }
    return Response.json(day ? { ...(await day.json()), sync } : sync)
  }
  return operations(request, db, user)
}
