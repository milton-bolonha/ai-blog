import { randomUUID } from 'node:crypto'
import { databaseFailure, loginReference } from './db-failure.js'
import type { verifyIdentity } from './identity.js'

type IdentityIssue = Extract<Awaited<ReturnType<typeof verifyIdentity>>, { issue: string }>['issue']
type Phase =
  | 'request' | 'identity' | 'database' | 'connect' | 'marker' | 'begin' | 'verify' | 'session' | 'logout' | 'route'
  | 'member' | 'freshness' | 'approval' | 'challenge' | 'ticket' | 'register' | 'assertion' | 'save_session'
  | 'commit'
type Reason = IdentityIssue | 'stale' | 'future' | 'binding' | 'rate_limit' | 'code_invalid'
export type RecordStage = (phase: Phase, reason?: Reason, upstream?: number) => void

function exceptionType(error: unknown) {
  if (error instanceof TypeError) return 'type'
  if (error instanceof RangeError) return 'range'
  if (error instanceof SyntaxError) return 'syntax'
  if (error instanceof ReferenceError) return 'reference'
  if (!(error instanceof Error)) return undefined
  switch (error.name) {
    case 'MongoServerSelectionError': return 'selection'
    case 'MongoNetworkTimeoutError':
    case 'MongoOperationTimeoutError':
    case 'TimeoutError': return 'timeout'
    case 'MongoTopologyClosedError':
    case 'MongoNotConnectedError': return 'disconnected'
    case 'MongoInvalidArgumentError': return 'driver_argument'
    case 'MongoServerError': return 'mongo_server'
    case 'MongoNetworkError': return 'mongo_network'
    case 'BSONError':
    case 'BSONVersionError': return 'bson'
    default: return undefined
  }
}

function failureDetails(error: unknown) {
  const failure = databaseFailure(error)
  return {
    kind: failure.kind,
    exceptionType: exceptionType(error),
    ...('code' in failure && failure.kind !== 'server' && { driverCode: failure.code })
  }
}

export function logContactFailure(error: unknown) {
  console.error('crm_contact_failed', JSON.stringify(failureDetails(error)))
}

// O identificador é novo a cada requisição. Não derivar do usuário, cookie ou cabeçalhos recebidos.
export function apiDiagnostics(path: string, debug: boolean) {
  const start = performance.now()
  const operation = path === '/api/auth/begin' ? 'begin' : path === '/api/auth/verify' ? 'verify' : 'other'
  const durations: Partial<Record<Phase, number>> = {}
  let previous = start
  let stage: Phase = 'request'
  let reason: Reason | undefined
  let identityStatus: number | undefined
  const elapsed = () => {
    const now = performance.now()
    durations[stage] = (durations[stage] ?? 0) + Math.round(now - previous)
    previous = now
    return Math.round(now - start)
  }
  const mark: RecordStage = (next, detail, upstream) => {
    elapsed()
    stage = next
    reason = detail
    if (upstream !== undefined) identityStatus = upstream
  }

  function finish(response: Response, exception?: { error: unknown }) {
    const status = response.status
    const failed = status >= 500
    const login = operation !== 'other'
    if (!failed && (!login || (response.ok && !debug))) return response
    const durationMs = elapsed()
    const failure = exception && failureDetails(exception.error)
    const kind = failure?.kind ?? reason ?? (response.ok ? 'success' : 'denied')
    const opening = stage === 'database' || stage === 'connect' || stage === 'marker'
    const group =
      failure && login
        ? loginReference(opening ? 'database' : operation, failure.kind)
        : 'CRM-H' + status
    const reference = group + '-' + randomUUID().slice(0, 8)
    const entry = {
      reference,
      operation,
      status,
      stage,
      kind,
      durationMs,
      identityStatus,
      exceptionType: failure?.exceptionType,
      driverCode: failure?.driverCode,
      ...(failed || debug ? { timingsMs: durations } : {})
    }
    const line = JSON.stringify(entry)
    if (failed) console.error('crm_api_failed', line)
    else if (!response.ok) console.warn(stage === 'identity' ? 'crm_identity_denied' : 'crm_auth_denied', line)
    else console.info('crm_auth_ok', line)
    if (!response.ok) response.headers.set('X-CRM-Reference', reference)
    return response
  }
  return { mark, finish }
}
