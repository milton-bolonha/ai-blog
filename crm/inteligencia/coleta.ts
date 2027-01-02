// Somente no servidor, depois da autorização e do limite de consultas.
import business from '../../content/settings/business.json' with { type: 'json' }
import settings from '../../content/settings/adsPost.json' with { type: 'json' }
import { query } from './fonte-publica.cjs'
import { readReferences, type References } from './referencias.js'

const maxHtml = 2_000_000

// A CLI encapsula os erros do GET. Retenha apenas a categoria conhecida no
// painel, sem levar URLs, conteúdo externo ou detalhes internos para a resposta.
const failures = {
  timeout: 'O Ad Repository demorou mais de 8 segundos para responder. Tente novamente.',
  connection: 'O servidor do CRM não conseguiu se conectar ao Ad Repository. Tente novamente em instantes.',
  busy: 'O Ad Repository limitou as consultas (HTTP 429). Aguarde antes de pesquisar novamente.',
  denied: 'O Ad Repository recusou o acesso. A pesquisa não foi atualizada.',
  server: 'O Ad Repository está temporariamente indisponível. Tente novamente mais tarde.',
  size: 'A resposta do Ad Repository excedeu 2 MB. Tente um termo mais específico.',
  format: 'A fonte de anúncios devolveu uma página que o CRM não conseguiu validar para esta busca e país.',
  response: 'O Ad Repository não devolveu uma página de anúncios. Tente novamente em instantes.'
} as const

export class AdSourceError extends Error {
  constructor(readonly reason: keyof typeof failures) {
    super('unavailable')
  }
  get explanation() { return failures[this.reason] }
}

async function page(url: URL, fetchImpl: typeof fetch) {
  if (url.origin !== 'https://www.adsrepository.com' || url.pathname !== '/ads' || url.username || url.password)
    throw Error('unavailable')
  const res = await fetchImpl(url, {
    method: 'GET', credentials: 'omit', redirect: 'error', signal: AbortSignal.timeout(8000),
    headers: { Accept: 'text/html', 'Accept-Language': settings.language }
  })
  if (!res.ok || !res.body || !/^text\/html(?:\s*;|$)/i.test(res.headers.get('content-type') || '') ||
      Number(res.headers.get('content-length')) > maxHtml) {
    await res.body?.cancel().catch(() => {})
    const reason = res.status === 429 ? 'busy' : [401, 403].includes(res.status) ? 'denied'
      : res.status >= 500 ? 'server' : Number(res.headers.get('content-length')) > maxHtml ? 'size' : 'response'
    throw new AdSourceError(reason)
  }
  // Limitar também a resposta descomprimida, inclusive sem Content-Length.
  const reader = res.body.getReader()
  const chunks: Uint8Array[] = []
  let size = 0
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > maxHtml) throw new AdSourceError('size')
      chunks.push(value)
    }
  } finally {
    await reader.cancel().catch(() => {})
  }
  return new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks))
}

export async function collectAds(term: string, site: string, market: string, fetchImpl = fetch): Promise<References> {
  if (site !== business.siteUrl || market !== settings.market || typeof term !== 'string' ||
      term.trim().length < 3 || term.length > 100 ||
      /[\p{Cc}\p{Cf}<>@]|https?:|www\.|(?:\d[./()\s-]*){8,}|[a-z0-9_-]{32,}|bearer\s|(?:key|token|secret|password|senha)\s*[:=]/iu.test(term.normalize('NFKC'))) {
    throw Error('unsupported')
  }
  const now = new Date()
  let transport: AdSourceError | undefined
  try {
    const rows = await query(term, settings, async url => {
      try {
        return await page(url, fetchImpl)
      } catch (error) {
        transport = error instanceof AdSourceError ? error : new AdSourceError(
          error instanceof Error && error.name === 'TimeoutError' ? 'timeout' : 'connection'
        )
        throw transport
      }
    }, now)
    const report = readReferences({
      mode: 'pesquisa', site, market, started: now.toISOString(), source: 'publico', archive: { term }, ...rows
    }, site, market)
    if (report?.term) return report
  } catch (error) {
    if (transport) throw transport
    if (error instanceof Error && ['disabled', 'unsupported'].includes(error.message)) throw error
  }
  throw new AdSourceError('format')
}
