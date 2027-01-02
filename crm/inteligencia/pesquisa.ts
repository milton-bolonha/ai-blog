// Operação comum à Function autenticada e à prévia local. Sem dados de sessão no coletor.
import { randomUUID } from 'node:crypto'
import { AdSourceError, collectAds } from './coleta.js'
import { validReferences, type SearchEntry } from './referencias.js'

export interface History {
  list(): Promise<SearchEntry[]>
  save(entry: SearchEntry): Promise<void>
  reserve(): Promise<boolean>
}
type Context = { site: string; market: string }
const problem = (status: number, error: string) => Response.json({ error }, { status })

export async function adSearch(req: Request, context: Context, history: History, collect = collectAds) {
  if (new URL(req.url).search) return problem(400, 'Consulta inválida.')
  if (req.method === 'GET') {
    try {
      return Response.json({ items: await history.list() })
    } catch {
      return problem(503, 'Não foi possível carregar o histórico. Tente atualizar o painel.')
    }
  }
  if (req.method !== 'POST') return problem(405, 'Método inválido.')
  const body = await req.json().catch(() => null)
  if (typeof body?.term !== 'string' || Object.keys(body).length !== 1 || body.term.length > 100)
    return problem(422, 'Informe apenas o termo de pesquisa.')
  const term = body.term.normalize('NFKC').trim().replace(/ +/g, ' ')
  if (!/^[\p{L}\p{M}\d &+,'’#()-]{3,100}$/u.test(term) || !/\p{L}/u.test(term))
    return problem(422, 'Use de 3 a 100 caracteres. Pesquise um produto ou serviço, sem links ou contatos.')
  try {
    if (!await history.reserve()) return problem(429, 'Limite de pesquisas atingido. Tente novamente em um minuto.')
  } catch {
    return problem(503, 'Histórico indisponível. Confira a configuração do CRM da escola.')
  }
  let report
  try {
    report = await collect(term, context.site, context.market)
    if (!validReferences(report)) throw Error('unavailable')
  } catch (error) {
    if (error instanceof AdSourceError)
      return problem(error.reason === 'timeout' ? 504 : 502, error.explanation)
    if (error instanceof Error && error.message === 'disabled')
      return problem(403, 'Pesquisa desativada no cadastro de anúncios desta edição.')
    if (error instanceof Error && error.message === 'unsupported')
      return problem(422, 'Confira os termos e o mercado. Não inclua dados pessoais ou senhas.')
    return problem(502, 'A fonte de anúncios não respondeu como esperado. Seu histórico continua disponível.')
  }
  const entry = { id: randomUUID(), createdAt: new Date().toISOString(), report }
  try {
    await history.save(entry)
    return Response.json({ entry, saved: true })
  } catch {
    // A pesquisa pode ser usada mesmo se a gravação falhar. Não repetir o GET externo.
    return Response.json({ entry, saved: false })
  }
}
