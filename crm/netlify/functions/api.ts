import type { Context } from '@netlify/functions'
import { database } from '../../server/db.js'
import { auth } from '../../server/auth.js'
import { apiDiagnostics } from '../../server/diagnostics.js'
import { activationIssue } from '../../server/environment.js'
import { checkRequest, privateRoutes, problem, protect } from '../../server/handler.js'

let loggedActivationIssue = false

export default async (req: Request, ctx: Context) => {
  const env = process.env
  const url = new URL(req.url)
  const trace = apiDiagnostics(url.pathname, env.CRM_DEBUG === 'true')
  try {
    const issue = activationIssue(env, ctx, url)
    if (issue || !url.pathname.startsWith('/api/')) {
      if (issue && !loggedActivationIssue && url.pathname === '/api/me' && req.method === 'GET') {
        console.warn('crm_access_disabled', issue)
        loggedActivationIssue = true
      }
      return protect(problem(404, 'Indisponível.'))
    }
    const invalid = await checkRequest(req, env.CRM_ORIGIN!)
    if (invalid) return protect(trace.finish(invalid))
    const user = await auth(req, database, env, trace.mark)
    if (user instanceof Response) return protect(trace.finish(user))
    trace.mark('route')
    return protect(trace.finish(await privateRoutes(req, database, user, 'identity')))
  } catch (error) {
    const message =
      url.pathname === '/api/auth/begin'
        ? 'Não foi possível verificar o acesso agora. Tente novamente.'
        : 'Não foi possível concluir. Confira o estado antes de repetir.'
    return protect(trace.finish(problem(503, message), { error }))
  }
}
