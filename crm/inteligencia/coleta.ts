// Somente no servidor, depois da autorização e do limite de consultas.
import business from '../../content/settings/business.json' with { type: 'json' }
import settings from '../../content/settings/adsPost.json' with { type: 'json' }
import { query } from './fonte-publica.cjs'
import { readReferences, type References } from './referencias.js'

const maxHtml = 2_000_000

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
    throw Error('unavailable')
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
      if (size > maxHtml) throw Error('unavailable')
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
  try {
    const rows = await query(term, settings, url => page(url, fetchImpl), now)
    const report = readReferences({
      mode: 'pesquisa', site, market, started: now.toISOString(), source: 'publico', archive: { term }, ...rows
    }, site, market)
    if (report?.term) return report
  } catch (error) {
    if (error instanceof Error && ['disabled', 'unsupported'].includes(error.message)) throw error
  }
  throw Error('unavailable')
}
