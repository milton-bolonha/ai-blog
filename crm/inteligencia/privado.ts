// Somente servidor. O painel de demonstração não tem acesso a essa rota.
import business from '../../content/settings/business.json' with { type: 'json' }
import research from '../../content/settings/marketResearch.json' with { type: 'json' }
import directory from '../../content/settings/competitors.json' with { type: 'json' }
import settings from '../../content/settings/adsPost.json' with { type: 'json' }

interface Evidence { name: string; source: string; checked: string }
interface Profile {
  company: string
  roles: string[]
  checked: string
  source?: string
  offer?: string
  strength?: string
  model?: string
  features?: Record<string, boolean>
  seller?: Evidence
  segments?: string[]
}
interface Segment {
  name: string
  buyer: string
  keyword: string
  offer: string
  question: string
  reading?: string
  demo?: { label: string; path: string }
  creative?: {
    terms?: string[]
    product: string
    path: string
    cta: string
    artwork: string
    variants: { angle: string; headline: string; body: string }[]
  }
}
interface Catalog {
  site?: string
  market: string
  language: string
  criteria?: string[]
  profiles: Profile[]
  segments: Segment[]
}

function publicLink(site: string, path?: string) {
  if (!path || !/^\/(?:[a-z0-9-]+\/)+$/.test(path) || /^\/(?:_?crm|login|api|dashboard|blog\/(?:admin|draft))\//.test(path)) return null
  return new URL(path, site).href
}

function source(url?: string) {
  if (!url) return null
  try {
    const page = new URL(url)
    return page.protocol === 'https:' && !page.username && !page.password && !page.search && !page.hash ? page.href : null
  } catch {
    return null
  }
}

// Projeção explícita. Relatórios de anúncios, dados de pessoas e credenciais ficam de fora.
export function snapshot(catalog: Catalog = research, config = business, vendors = directory.competitors) {
  if (!catalog.site || catalog.site !== config.siteUrl || catalog.market !== settings.market ||
      catalog.language !== settings.language || new URL(catalog.site).origin !== catalog.site ||
      !catalog.site.startsWith('https://')) return null

  const active = new Map(vendors.filter(item => item.enabled).map(item => [item.name, item]))
  const profiles = catalog.profiles.flatMap(profile => {
    const company = active.get(profile.company)
    if (!company) return []
    const seller = profile.seller
    const link = source(seller?.source)
    return [{
      company: profile.company, roles: profile.roles, relation: company.relationship,
      segments: profile.segments ?? [], strength: profile.strength, offer: profile.offer,
      checked: profile.checked, source: source(profile.source ?? company.website), model: profile.model,
      seller: seller && link ? { name: seller.name, source: link, checked: seller.checked } : null,
      features: (catalog.criteria ?? []).map(name => ({
        name, value: typeof profile.features?.[name] === 'boolean' ? profile.features[name] : null
      }))
    }]
  })
  const segments = catalog.segments.map(({ name, buyer, question, keyword, offer, reading, demo, creative }) => {
    const productURL = publicLink(config.siteUrl, creative?.path)
    return {
      name, buyer, question, keyword, offer,
      creative: creative?.variants?.length && productURL ? {
        terms: creative.terms ?? [],
        product: creative.product, url: productURL, cta: creative.cta,
        artwork: /^\/[a-z\d_-]+\.(?:jpg|webp|png)$/i.test(creative.artwork) ? creative.artwork : '',
        variants: creative.variants.map(({ angle, headline, body }) => ({ angle, headline, body }))
      } : null,
      reading: publicLink(config.siteUrl, reading),
      demo: demo ? { label: demo.label, href: publicLink(config.siteUrl, demo.path) } : null
    }
  })
  return { site: config.siteUrl, brand: config.brandName, market: catalog.market, segments, profiles }
}

export type Intelligence = NonNullable<ReturnType<typeof snapshot>>

export function inteligencia(request: Request, role: string): Response {
  const headers = {
    'Cache-Control': 'private, no-store',
    'X-Robots-Tag': 'noindex, nofollow',
    'X-Content-Type-Options': 'nosniff',
    'Cross-Origin-Resource-Policy': 'same-origin'
  }
  if (role !== 'manager' && role !== 'agent') return new Response(null, { status: 403, headers })
  if (request.method !== 'GET') return new Response(null, { status: 405, headers: { ...headers, Allow: 'GET' } })
  if (new URL(request.url).search) return new Response(null, { status: 400, headers })
  const data = snapshot()
  if (!data) return Response.json({ error: 'Confira a edição e o mercado do centro.' }, { status: 503, headers })
  return Response.json(data, { headers })
}
