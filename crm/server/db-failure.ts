type ConfigurationIssue = 'uri_missing' | 'uri_format' | 'database' | 'tls_required' | 'schema' | 'project'

export class ConfigurationError extends Error {
  constructor(message: string, readonly issue: ConfigurationIssue = 'schema') {
    super(message)
  }
}

// A CLI pode usar o código numérico. A Function só registra códigos reconhecidos.
// Não propagar mensagens, stack, URI, documentos ou endereços de servidores.
export function databaseFailure(error: unknown) {
  if (error instanceof ConfigurationError) return { kind: error.issue } as const
  const pending: unknown[] = [error]
  const seen = new Set<unknown>()
  let serverCode: number | undefined
  let selection = false
  while (pending.length && seen.size < 24) {
    const item = pending.shift()
    if (!item || typeof item !== 'object' || seen.has(item)) continue
    seen.add(item)
    const e = item as Record<string, unknown>
    const code = e.code
    const message = typeof e.message === 'string' ? e.message : ''
    if (
      code === 'ERR_SSL_TLSV1_ALERT_INTERNAL_ERROR' ||
      /\b(?:SSL alert number 80|tlsv1 alert internal error)\b/i.test(message)
    )
      return { kind: 'tls_remote' } as const
    // O código 8000 do Atlas pode indicar causas distintas.
    const atlas = code === 8000 ? message : ''
    if (code === 13 || /\b(?:not authorized|unauthorized|not authorised)\b/i.test(atlas))
      return { kind: 'permission', code: code === 13 ? 13 : 8000 } as const
    if (
      code === 18 ||
      /\b(?:bad auth|authentication failed|auth failed|unable to authenticate|authentication failure)\b/i.test(atlas)
    )
      return { kind: 'credentials', code: code === 18 ? 18 : 8000 } as const
    if (code === 20 || code === 251 || code === 263) return { kind: 'transaction', code } as const
    if (typeof code === 'number' && Number.isSafeInteger(code)) {
      if ([85, 86, 11000, 121].includes(code)) return { kind: 'validation', code } as const
      serverCode ??= code
    }
    if (typeof code === 'string') {
      if (['ENOTFOUND', 'EAI_AGAIN', 'ENODATA', 'ESERVFAIL'].includes(code))
        return { kind: 'dns', code } as const
      if (code === 'ERR_TLS_CERT_ALTNAME_INVALID') return { kind: 'tls_name' } as const
      if (code === 'CERT_HAS_EXPIRED' || code === 'CERT_NOT_YET_VALID')
        return { kind: 'tls_date', code } as const
      if (
        [
          'UNABLE_TO_GET_ISSUER_CERT_LOCALLY',
          'UNABLE_TO_VERIFY_LEAF_SIGNATURE',
          'SELF_SIGNED_CERT_IN_CHAIN',
          'DEPTH_ZERO_SELF_SIGNED_CERT'
        ].includes(code)
      )
        return { kind: 'tls_chain' } as const
      if (/CERT|TLS|SSL|SELF_SIGNED|UNABLE_TO_VERIFY/.test(code)) return { kind: 'tls' } as const
      if (['ECONNREFUSED', 'ECONNRESET', 'ETIMEDOUT', 'ENETUNREACH', 'EHOSTUNREACH'].includes(code))
        return { kind: 'network', code } as const
    }
    if (
      e.name === 'MongoServerSelectionError' ||
      e.name === 'MongoNetworkTimeoutError' ||
      e.name === 'MongoTopologyClosedError' ||
      e.name === 'MongoNotConnectedError'
    ) selection = true
    pending.push(e.cause, e.error, e.reason)
    if (e.servers instanceof Map) pending.push(...Array.from(e.servers.values()).slice(0, 8))
    if (Array.isArray(e.errors)) pending.push(...e.errors.slice(0, 8))
  }
  if (serverCode !== undefined) return { kind: 'server', code: serverCode } as const
  return { kind: selection ? 'selection' : 'unknown' } as const
}

// Referência fixa para suporte. Nenhum valor fornecido pelo driver chega à tela de login.
const references = {
  uri_missing: '01',
  uri_format: '02',
  database: '03',
  tls_required: '04',
  schema: '05',
  project: '06',
  credentials: '07',
  permission: '08',
  dns: '09',
  tls_remote: '10',
  tls_name: '11',
  tls_date: '12',
  tls_chain: '13',
  tls: '14',
  network: '15',
  selection: '16',
  validation: '17',
  transaction: '18',
  server: '19',
  unknown: '20'
} as const satisfies Record<ReturnType<typeof databaseFailure>['kind'], string>

export function loginReference(stage: string, kind: keyof typeof references) {
  if (stage === 'database') return 'CRM-D' + references[kind]
  if (stage === 'begin') return 'CRM-B' + references[kind]
  if (stage === 'verify') return 'CRM-V' + references[kind]
  return 'CRM-00'
}
