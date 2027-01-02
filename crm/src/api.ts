import type { User, Command, Mutation } from '../shared.js'

export type Me = User & { csrf: string; demo?: boolean }
export type Sync = { lastImport: string | null }
export class Failure extends Error {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message)
  }
}
export function client(csrf: string, onExpired: () => void) {
  async function request<T>(path: string, body?: unknown, key?: string): Promise<T> {
    const res = await fetch('/api/' + path, {
      cache: 'no-store',
      credentials: 'same-origin',
      redirect: 'error',
      headers: csrf ? { 'X-CSRF-Token': csrf } : {},
      ...(body === undefined
        ? {}
        : {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-CSRF-Token': csrf,
              ...(key ? { 'Idempotency-Key': key } : {})
            },
            body: JSON.stringify(body)
          })
    })
    if (res.status === 401) onExpired()
    const data = await res.json().catch(() => null)
    if (!res.ok || data === null)
      throw new Failure(data?.error || 'Serviço indisponível. Tente novamente.', res.status)
    return data
  }
  return {
    get: <T>(path: string) => request<T>(path),
    post: <T>(path: string, body: unknown) => request<T>(path, body),
    command: (id: string, command: Command, key = crypto.randomUUID()) =>
      request<Mutation>('entradas/' + id, command, key)
  }
}
export type Api = ReturnType<typeof client>
export const message = (e: unknown) =>
  e instanceof Failure ? e.message : 'Sem resposta do servidor. Verifique sua conexão.'
