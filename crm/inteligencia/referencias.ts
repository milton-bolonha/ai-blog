// A pesquisa local é somente leitura. Não importar métricas, links livres ou material de campanha.
const origins = {
  publico: 'Ad Repository · arquivo independente',
  api: 'Integração de anúncios',
  meta: 'Biblioteca da Meta',
  lote: 'Lote salvo',
  arquivo: 'Arquivo salvo'
}
const networks = { meta: 'Meta', google: 'Google', linkedin: 'LinkedIn', tiktok: 'TikTok' }
type Network = keyof typeof networks
type Row = Record<string, unknown>
export const maxReportBytes = 2_000_000

function object(value: unknown): value is Row {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

function clean(value: unknown, max: number) {
  if (typeof value !== 'string' || value.length > max) return ''
  const text = value.normalize('NFKC').replace(/\p{Cf}/gu, '').replace(/\s+/gu, ' ').trim()
  // A coleta já remove links e contatos. Um arquivo local pode ter sido alterado.
  if (/[\p{Cc}<>@]|(?:https?:\/\/|www\.|(?:javascript|data|file):)|(?:\+?\d[./()\s-]*){8,}/iu.test(text) ||
      /(?:bearer\s|(?:api[_ -]?key|secret|token|password|senha)\s*[:=]|[A-Za-z0-9_-]{32,})/i.test(text)) return ''
  return text
}

function sourceLink(network: Network, row: Row, market: string, archive: boolean) {
  const { id, url } = row
  if (typeof id !== 'string') return
  if (archive) {
    if (/^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i.test(id)) return 'https://www.adsrepository.com/ads/' + id
    return
  }
  if (network === 'google' && /^CR\d{1,30}$/.test(id) && typeof url === 'string') {
    const company = /^https:\/\/adstransparency\.google\.com\/advertiser\/(AR\d{1,30})\/creative\//.exec(url)?.[1]
    if (company) return 'https://adstransparency.google.com/advertiser/' + company + '/creative/' + id + '?region=' + market
  }
  if (!/^\d{1,30}$/.test(id)) return
  if (network === 'meta') return 'https://www.facebook.com/ads/library/?id=' + id
  if (network === 'linkedin') return 'https://www.linkedin.com/ad-library/detail/' + id
  if (network === 'tiktok') return 'https://library.tiktok.com/ads/detail/?ad_id=' + id
}

function ad(row: unknown, market: string, archive: boolean) {
  if (!object(row) || typeof row.fonte !== 'string' || !Object.hasOwn(networks, row.fonte)) return
  const title = clean(row.title, 900)
  if (!title) return
  const network = row.fonte as Network
  const name = network === 'meta' && (row.network === 'Facebook' || row.network === 'Instagram')
    ? row.network : networks[network]
  return {
    name, title, advertiser: clean(row.advertiser, 120), body: clean(row.text, 900),
    href: sourceLink(network, row, market, archive), selected: row.selected === true
  }
}

export function readReferences(file: unknown, site: string, market: string) {
  if (!object(file) || file.mode !== 'pesquisa' || file.market !== market || !/^[A-Z]{2}$/.test(market) ||
      (file.site !== undefined && file.site !== site) || typeof file.source !== 'string' ||
      !Object.hasOwn(origins, file.source) || typeof file.started !== 'string' || !Number.isFinite(Date.parse(file.started)) ||
      !Array.isArray(file.matches) || !Array.isArray(file.other)) return null

  const total = file.matches.length + file.other.length
  if (total > 200 || (file.adsWithText !== undefined && total !== file.adsWithText)) return null
  const archive = file.source === 'publico'
  const extract = (rows: unknown[]) => rows.map(row => ad(row, market, archive)).filter(row => row !== undefined)
  const matches = extract(file.matches)
  const other = extract(file.other)
  const term = object(file.archive) && file.archive.term || object(file.request) && file.request.theme
  return {
    origin: origins[file.source as keyof typeof origins], legacy: file.site === undefined,
    term: clean(term, 150), date: new Date(file.started).toLocaleDateString('pt-BR'),
    ignored: total - matches.length - other.length, matches, other
  }
}

export type References = NonNullable<ReturnType<typeof readReferences>>

// O histórico só pode devolver os campos projetados da coleta, mesmo se alguém
// editar o arquivo local. Os destinos seguem as mesmas rotas de sourceLink.
export function validReferences(value: unknown): value is References {
  if (!object(value) || !Object.values(origins).some(origin => origin === value.origin) ||
      typeof value.legacy !== 'boolean' || !Number.isSafeInteger(value.ignored) ||
      typeof value.date !== 'string' || !/^\d{2}\/\d{2}\/\d{4}$/.test(value.date) ||
      value.term !== clean(value.term, 150) || !Array.isArray(value.matches) || !Array.isArray(value.other) ||
      value.matches.length + value.other.length > 200 ||
      Object.keys(value).some(k => !['origin','legacy','term','date','ignored','matches','other'].includes(k))) return false
  const names: string[] = [...Object.values(networks), 'Facebook', 'Instagram']
  return [...value.matches, ...value.other].every(row => {
    if (!object(row) || !names.some(name => name === row.name) || typeof row.selected !== 'boolean' ||
        !row.title || row.title !== clean(row.title, 900) || row.body !== clean(row.body, 900) ||
        row.advertiser !== clean(row.advertiser, 120) ||
        Object.keys(row).some(k => !['name','title','body','selected','href','advertiser'].includes(k))) return false
    if (row.href === undefined) return true
    if (typeof row.href !== 'string') return false
    const url = row.href
    const id = url.match(/(?:\/|=)([0-9a-f-]{36}|CR\d{1,30}|\d{1,30})(?:\?region=[A-Z]{2})?$/i)?.[1]
    const market = url.match(/\?region=([A-Z]{2})$/)?.[1] ?? ''
    const network = (Object.keys(networks) as Network[]).find(key => networks[key] === row.name) ?? 'meta'
    return sourceLink(network, { id, url }, market, value.origin === origins.publico) === url
  })
}

export type SearchEntry = { id: string; createdAt: string; report: References }
