import { z } from 'zod'
import { externalProviders } from '../shared.js'

export function readCookie(req: Request, name: string) {
  const matches = (req.headers.get('cookie') ?? '')
    .split(';')
    .map((value) => value.trim())
    .filter((value) => value.startsWith(name + '='))
  return matches.length === 1 ? matches[0].slice(name.length + 1) : null
}

const timestamp = z.string().refine((value) => Number.isFinite(Date.parse(value)))
const profile = z.object({
  id: z.guid().toLowerCase(),
  confirmed_at: timestamp,
  invited_at: timestamp,
  // O perfil do GoTrue pode omitir a data. Uma data presente precisa ser válida.
  last_sign_in_at: timestamp.nullish(),
  app_metadata: z.object({ provider: z.enum(['email', ...externalProviders]) })
})

// A origem já passou pelas verificações de projeto, publicação e domínio.
// O token de operador das Functions não representa o usuário desta requisição.
export async function verifyIdentity(req: Request, origin: string) {
  const token = readCookie(req, 'nf_jwt')
  let status: number | undefined
  if (!token || token.length > 4096 || !/^[\w-]+\.[\w-]+\.[\w-]+$/.test(token))
    return { issue: 'session', status } as const

  try {
    const response = await fetch(origin + '/.netlify/identity/user', {
      headers: { Authorization: 'Bearer ' + token, Accept: 'application/json' },
      redirect: 'error',
      cache: 'no-store',
      signal: AbortSignal.timeout(5000)
    })
    status = response.status
    if ([400, 401, 403].includes(status)) return { issue: 'rejected', status } as const
    if (!response.ok) return { issue: 'unavailable', status } as const
    const result = profile.safeParse(await response.json())
    if (!result.success) {
      const field = result.error.issues[0]?.path[0]
      if (field === 'confirmed_at' || field === 'invited_at') return { issue: 'invitation', status } as const
      if (field === 'app_metadata') return { issue: 'provider', status } as const
      if (field === 'last_sign_in_at') return { issue: 'signin_time', status } as const
      if (field === 'id') return { issue: 'identity_id', status } as const
      return { issue: 'profile', status } as const
    }
    const { id, last_sign_in_at } = result.data
    return { id, status, signedInAt: last_sign_in_at == null ? null : Date.parse(last_sign_in_at) } as const
  } catch {
    return { issue: 'unavailable', status } as const
  }
}
