import business from '../../content/settings/business.json' with { type: 'json' }
import type { Context } from '@netlify/functions'
import type { RelyingParty } from './auth-keys.js'
import type { Env } from './handler.js'

// Homologação deve usar outro projeto com sua própria publicação principal.
type Deployment = Pick<Context, 'deploy' | 'site'>

// A passkey pertence ao domínio exato configurado, nunca ao Host enviado pelo cliente.
export function relyingParty(origin: string | undefined): RelyingParty | null {
  const url = origin && URL.parse(origin)
  if (!url || origin !== 'https://' + url.hostname) return null
  const labels = url.hostname.split('.')
  const validLabel = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/
  if (url.hostname.length > 253 || !labels.every((label) => validLabel.test(label))) return null
  if (labels.length < 2 || /\.\d+$/.test(url.hostname)) return null
  return { origin, rpID: url.hostname }
}

// Só rótulos fixos nos logs da Function, sem URLs, IDs ou valores do ambiente.
export function activationIssue(env: Env, context: Deployment, url?: URL) {
  if (context.deploy.context !== 'production' || !context.deploy.published) return 'deployment'
  if (env.CRM_ENABLED !== 'true') return 'CRM_ENABLED'
  if (!env.CRM_SITE_ID || env.CRM_SITE_ID !== context.site.id || env.SITE_ID !== context.site.id)
    return 'CRM_SITE_ID'
  const rp = relyingParty(env.CRM_ORIGIN)
  if (!rp || rp.origin !== business.siteUrl) return 'CRM_ORIGIN'
  if (url && url.origin !== rp.origin) return 'origin'
  return null
}

export function permitted(env: Env, context: Deployment, url?: URL) {
  return activationIssue(env, context, url) === null
}
