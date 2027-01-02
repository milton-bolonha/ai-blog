/** Contrato público do painel. Campos privados só aparecem na ficha autorizada. */
export const externalProviders = ['github', 'google'] as const
export type ExternalProvider = (typeof externalProviders)[number]
export type User = { id: string; name: string; role: 'manager' | 'agent' }
export type Status = 'new' | 'active' | 'waiting' | 'closed'
export type Stage = 'conversation' | 'proposal' | 'negotiation' | 'won' | 'lost'
export type Filter = 'all' | 'new' | 'today' | 'overdue' | 'proposals'
export type Scope = 'mine' | 'team'

// O catálogo define os assuntos de pedidos recebidos diretamente e do histórico importado.
import pricing from '../landing-page/content/home/pricing.json' with { type: 'json' }
const products = [pricing.manual, ...pricing.pricingSection.plans]

export const topics = {
  geral: 'Orientação geral',
  suporte: 'Suporte ao cliente',
  ...Object.fromEntries(products.map(({ slug, name }) => [slug, name]))
}
export const subjects = [...Object.values(topics), 'Triagem']
export const acceptsDeal = (subject: string) => subject !== topics.suporte && subject !== 'Triagem'

export type Entry = {
  id: string
  version: number
  receivedAt: string
  subject: string
  status: Status
  ownerId: string | null
  owner: string | null
  /** Ocultos para todos na fila comum. */
  name: string | null
  company: string | null
  next: { at: string; task: string } | null
  deal: { stage: Stage; solution: string; cents: number | null; reason: string | null } | null
}

export type Contact = {
  id: string
  version: number
  name: string
  company: string | null
  phone: string
  email: string | null
}

export type Activity = { id: string; at: string; author: string | null; kind: string; body: string }
export type Detail = Entry & {
  name: string
  phone: string
  email: string | null
  message: string
  contact: Contact | null
  suggestions: Pick<Contact, 'id' | 'name' | 'company'>[]
  history: Activity[]
  historyCursor: string | null
}

/** GET /api/meu-dia?scope=mine. 'team' somente para gestão. */
export type Day = {
  counts: Record<Exclude<Filter, 'all'>, number>
  funnel: Record<Stage, number>
  agenda: Entry[]
  recent: Entry[]
  agents: User[]
}

/** GET /api/entradas, GET /api/oportunidades. Busca por POST /api/busca com corpo JSON. */
export type Filters = {
  filter?: Filter
  scope?: Scope
  status?: Status
  stage?: Stage
  subject?: string
  ownerId?: string
  from?: string // AAAA-MM-DD inclusive, horário de São Paulo
  to?: string
  cursor?: string
  limit?: number
}
export type Search = Filters & { query: string }
export type Page<T = Entry> = { items: T[]; cursor: string | null }

/** POST /api/entradas/:id, header Idempotency-Key com UUID por operação.
 * GET /api/entradas/:id devolve Detail. GET /api/entradas/:id/historico?cursor=… devolve Page<Activity>.
 * Datas de retorno em ISO com fuso. */
export type Command = { version: number } & (
  | { action: 'claim' }
  | { action: 'assign'; ownerId: string; reason: string }
  | { action: 'note'; body: string }
  | { action: 'schedule'; at: string; task: string }
  | { action: 'complete' | 'cancel' }
  | { action: 'close'; result: string }
  | { action: 'reopen'; reason: string }
  | { action: 'deal'; solution: string; cents?: number }
  | { action: 'stage'; stage: Stage; reason?: string }
  | { action: 'contact'; name: string; company?: string; contactVersion?: number }
  | { action: 'link'; contactId: string }
)
export type Mutation = { id: string; version: number }
