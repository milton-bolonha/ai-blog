import { createRoot } from 'react-dom/client'
import App from '../src/App.js'
import type { Api } from '../src/api.js'
import { Failure } from '../src/api.js'
import type { Day } from '../shared.js'
import '../src/style.css'

const access = 'ic-access'
if (location.hash.length > 1) {
  sessionStorage.setItem(access, location.hash.slice(1))
  history.replaceState(null, '', location.pathname)
}
// O adaptador é exclusivo da prévia por loopback. Não carrega credenciais de produção.
const root = createRoot(document.getElementById('centro')!)
const day: Day = {
  counts: { new: 0, today: 0, overdue: 0, proposals: 0 },
  funnel: { conversation: 0, proposal: 0, negotiation: 0, won: 0, lost: 0 },
  agenda: [], recent: [], agents: []
}
const empty = { items: [], cursor: null }
const ads = 'inteligencia/anuncios'
async function local(resource: 'preview' | 'inteligencia' | typeof ads, body?: unknown) {
  const response = await fetch('/api/' + resource, {
    cache: 'no-store', credentials: 'omit', redirect: 'error',
    ...(body !== undefined && { method: 'POST', body: JSON.stringify(body) }),
    headers: { Authorization: 'Bearer ' + (sessionStorage.getItem(access) || ''),
      ...(body !== undefined && { 'Content-Type': 'application/json' }) }
  })
  if (!response.ok) {
    const data = await response.json().catch(() => null)
    throw new Failure(data?.error || 'Acesso local indisponível. Reabra o painel.', response.status)
  }
  return response
}
const client: Api = {
  async get<T>(resource: string): Promise<T> {
    switch (resource.split('?')[0]) {
      case 'meu-dia': return day as T
      case 'entradas':
      case 'oportunidades': return empty as T
      case 'inteligencia': return (await local('inteligencia')).json()
      case ads: return (await local(ads)).json()
      default: throw Error('Rota indisponível na prévia.')
    }
  },
  async post<T>(path: string, body: unknown): Promise<T> {
    if (path === ads) return (await local(ads, body)).json()
    if (path === 'busca') return empty as T
    throw Error('Gravação indisponível na prévia.')
  },
  async command() { throw Error('Gravação indisponível na prévia.') }
}
function exit() {
  sessionStorage.removeItem(access)
  root.render(<p className="screen" role="alert">Acesso local encerrado. Reabra o painel pelo atalho do terminal.</p>)
}
local('preview').then(() => {
  root.render(<App preview={client} me={{ id: 'local', name: 'Prévia local', role: 'manager', csrf: '' }} exit={exit} />)
}).catch(exit)
