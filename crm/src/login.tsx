import business from '../../content/settings/business.json' with { type: 'json' }
import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  acceptInvite,
  getSettings,
  getUser,
  handleAuthCallback,
  login,
  logout,
  oauthLogin,
  requestPasswordRecovery,
  updateUser
} from '@netlify/identity'
import {
  browserSupportsWebAuthn,
  startAuthentication,
  startRegistration,
  type PublicKeyCredentialCreationOptionsJSON,
  type PublicKeyCredentialRequestOptionsJSON
} from '@simplewebauthn/browser'
import {
  ArrowRight,
  Fingerprint,
  KeyRound,
  LockKeyhole,
  Mail,
  Plus,
  ShieldCheck,
  Trash2
} from 'lucide-react'
import { externalProviders, type ExternalProvider } from '../shared.js'
import './login.css'

type Prompt = { csrf: string } & (
  | { register: true; options: PublicKeyCredentialCreationOptionsJSON }
  | { register: false; options: PublicKeyCredentialRequestOptionsJSON }
)
type Result = Prompt | { ok: true } | { signedOut: true } | { needsCode: true }
type Key = { id: string; createdAt: string; lastUsedAt: string | null }
class AccessError extends Error {
  constructor(message: string, readonly status?: number) {
    super(message)
  }
}
const providerLabels = { github: 'GitHub', google: 'Google' } satisfies Record<ExternalProvider, string>

async function api<T>(path: string, csrf?: string, payload: object = {}): Promise<T> {
  const response = await fetch('/api/auth/' + path, {
    method: path === 'passkeys' ? 'GET' : 'POST',
    credentials: 'same-origin',
    cache: 'no-store',
    redirect: 'error',
    ...(csrf && {
      headers: { 'X-CSRF-Token': csrf, 'Content-Type': 'application/json' },
      body: path === 'passkeys' ? undefined : JSON.stringify(payload)
    })
  })
  const data = await response.json().catch(() => null)
  if (!response.ok || !data) {
    const ref = response.headers.get('X-CRM-Reference') ?? ''
    const reference = /^CRM-(?:[DBV]\d{2}|H\d{3}|00)-[a-f0-9]{8}$/.test(ref) ? ' Referência ' + ref + '.' : ''
    const message = data?.error || 'Não foi possível concluir. Tente novamente.'
    throw new AccessError(message + reference, response.status)
  }
  return data
}

function notifyExit() {
  if (typeof BroadcastChannel !== 'function') return
  const channel = new BroadcastChannel('crm-access')
  channel.postMessage('logout')
  channel.close()
}

export async function signOut(csrf: string) {
  try {
    await api('logout', csrf)
  } finally {
    notifyExit()
    await logout()
  }
}

async function confirmKey(prompt: Prompt) {
  if (!browserSupportsWebAuthn())
    throw new AccessError('Abra o painel em um navegador compatível com passkeys.')
  const proof = prompt.register
    ? await startRegistration({ optionsJSON: prompt.options })
    : await startAuthentication({ optionsJSON: prompt.options })
  return api<Result>('verify', prompt.csrf, proof)
}

function reason(error: unknown) {
  if (error instanceof AccessError) return error.message
  if (error instanceof Error && error.name === 'NotAllowedError') return 'Verificação cancelada ou expirada.'
  return 'Não foi possível entrar. Confira os dados e tente novamente.'
}

type Step = 'login' | 'invite' | 'recovery' | 'reset' | 'code' | 'key' | 'retry'
const headings: Record<Step, string> = {
  login: 'Entrar no painel',
  invite: 'Aceitar convite',
  recovery: 'Redefinir senha',
  reset: 'Criar nova senha',
  code: 'Ativar sua conta',
  key: 'Confirmar acesso',
  retry: 'Verificar acesso'
}
const labels: Record<Step, string> = {
  login: 'Continuar',
  invite: 'Salvar senha',
  recovery: 'Enviar instruções',
  reset: 'Atualizar senha',
  code: 'Validar código',
  key: 'Usar passkey',
  retry: 'Tentar novamente'
}

export default function Login({ onSuccess }: { onSuccess: () => void }) {
  const [step, setStep] = useState<Step>('login')
  const [prompt, setPrompt] = useState<Prompt | null>(null)
  const [busy, setBusy] = useState(true)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [providers, setProviders] = useState<ExternalProvider[]>([])
  const invite = useRef('')
  const started = useRef(false)

  function advance(result: Result) {
    if ('ok' in result) return onSuccess()
    if ('needsCode' in result) return setStep('code')
    if ('options' in result) {
      setPrompt(result)
      setStep('key')
    }
  }

  async function task(fn: () => Promise<void>) {
    setMessage('')
    setError('')
    setBusy(true)
    try {
      await fn()
    } catch (e) {
      if (e instanceof AccessError && e.status === 401) {
        setStep('login')
        setPrompt(null)
      }
      setError(reason(e))
    } finally {
      setBusy(false)
    }
  }

  async function start() {
    setStep('retry')
    advance(await api<Result>('begin', 'start', { operation: 'login' }))
  }

  async function resumeActivation() {
    // O atalho só retoma uma sessão. A API continua validando a identidade e o vínculo.
    if (!(await getUser())) {
      setMessage('Informe o e-mail do convite e a senha e clique em Continuar. Você também pode usar o provedor da conta convidada.')
      return
    }
    await start()
  }

  useEffect(() => {
    if (step !== 'login') return
    let active = true
    // As opções vêm do Identity. Uma falha de consulta mantém o acesso por e-mail.
    void getSettings()
      .then(({ providers }) => {
        if (active) setProviders(externalProviders.filter((key) => providers[key] === true))
      })
      .catch(() => {
        if (active) setProviders([])
      })
    return () => {
      active = false
    }
  }, [step])

  function startOAuth(provider: ExternalProvider) {
    try {
      oauthLogin(provider)
    } catch (e) {
      if (!(e instanceof Error && e.message === 'Redirecting to OAuth provider')) setError(reason(e))
    }
  }

  useEffect(() => {
    if (started.current) return
    started.current = true
    void task(async () => {
      if (!location.hash) return
      // The SDK reads the fragment synchronously. Never send it to another origin.
      const callback = handleAuthCallback()
      history.replaceState(null, '', location.pathname)
      const result = await callback
      if (result?.type === 'invite' && result.token) {
        invite.current = result.token
        setStep('invite')
      } else if (result?.type === 'recovery') {
        setStep('reset')
      } else if (result?.user) await start()
    })
  }, [])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const form = new FormData(event.currentTarget)
    const email = String(form.get('email') ?? '').trim()
    const password = String(form.get('password') ?? '')
    void task(async () => {
      if (step === 'key' && prompt) {
        setStep('retry')
        return advance(await confirmKey(prompt))
      }
      if (step === 'code') {
        const code = String(form.get('code') ?? '').trim()
        return advance(await api<Result>('begin', 'start', { operation: 'enroll', code }))
      }
      if (step === 'recovery') {
        await requestPasswordRecovery(email).catch(() => undefined)
        setMessage('Se a conta existir, verifique sua caixa de entrada.')
        return setStep('login')
      }
      if (step === 'reset') {
        await updateUser({ password })
        await logout()
        setMessage('Senha atualizada. Entre novamente com sua passkey.')
        return setStep('login')
      }
      if (step === 'invite') {
        await acceptInvite(invite.current, password)
        invite.current = ''
        // Accepting an invite does not establish the server-side Identity cookie
        // for every SDK version. Start a fresh login after the operator's approval.
        await logout().catch(() => undefined)
        setMessage(
          'Convite aceito. Após a aprovação da gestão, entre com seu e-mail e senha para cadastrar a passkey.'
        )
        return setStep('login')
      } else if (step === 'login') await login(email, password)
      await start()
    })
  }

  const newPassword = step === 'invite' || step === 'reset'
  return (
    <main className="auth-page">
      <div className="auth-wrap">
        <div className="auth-logo">
          <span>
            <img src={import.meta.env.BASE_URL + "marca.svg"} width="26" height="26" alt="" />
          </span>
          {business.brandName}
        </div>
        <section className="auth-card" aria-labelledby="auth-title">
          <small>
            <LockKeyhole size={15} /> Área da equipe
          </small>
          <h1 id="auth-title">{step === 'key' && prompt?.register ? 'Cadastrar passkey' : headings[step]}</h1>
          {step === 'login' && (
            <>
              <p>Entre com a conta convidada. No primeiro acesso, o campo do código aparece depois do login.</p>
              {providers.map((provider) => (
                <button
                  key={provider}
                  className="auth-provider"
                  type="button"
                  disabled={busy}
                  onClick={() => startOAuth(provider)}
                >
                  Entrar com {providerLabels[provider]}
                </button>
              ))}
              {providers.length > 0 && <div className="auth-divider">ou use seu e-mail</div>}
            </>
          )}
          {step === 'code' && <p>Cole o código de uso único fornecido pela gestão. Ele vale por 15 minutos.</p>}
          {step === 'key' && <p>Confirme no seu dispositivo com a digital, reconhecimento facial ou PIN.</p>}
          {step === 'retry' && !error && <p>Conferindo sua conta…</p>}
          {newPassword && <p>Use uma senha exclusiva com pelo menos 12 caracteres.</p>}
          <form key={step} onSubmit={submit}>
            {(step === 'login' || step === 'recovery') && (
              <label>
                <Mail size={16} /> E-mail
                <input name="email" type="email" required autoComplete="username" maxLength={254} />
              </label>
            )}
            {(step === 'login' || newPassword) && (
              <label>
                <KeyRound size={16} /> {newPassword ? 'Nova senha' : 'Senha'}
                <input
                  name="password"
                  type="password"
                  required
                  minLength={newPassword ? 12 : 1}
                  autoComplete={newPassword ? 'new-password' : 'current-password'}
                />
              </label>
            )}
            {step === 'code' && (
              <label>
                Código de ativação
                <input
                  name="code"
                  type="password"
                  required
                  autoFocus
                  autoComplete="one-time-code"
                  spellCheck={false}
                  maxLength={36}
                />
              </label>
            )}
            {message && <p role="status">{message}</p>}
            {error && <p role="alert">{error}</p>}
            <button className="auth-submit" disabled={busy} type="submit">
              {busy ? 'Verificando…' : step === 'key' && prompt?.register ? 'Criar passkey' : labels[step]}
              {step === 'key' ? <Fingerprint size={20} /> : <ArrowRight size={18} />}
            </button>
          </form>
          {step === 'login' && (
            <button type="button" className="auth-link" disabled={busy} onClick={() => void task(resumeActivation)}>
              Retomar ativação com sessão aberta
            </button>
          )}
          <button
            type="button"
            className="auth-link"
            disabled={busy}
            onClick={() => {
              setError('')
              setMessage('')
              if (step === 'login') return setStep('recovery')
              if (step === 'recovery') return setStep('login')
              void task(async () => {
                await signOut('start').catch(() => undefined)
                invite.current = ''
                setPrompt(null)
                setStep('login')
              })
            }}
          >
            {step === 'login' ? 'Esqueci a senha' : 'Voltar ao login'}
          </button>
        </section>
        <div className="auth-tip">
          <ShieldCheck size={17} /> Protegido por passkey
        </div>
      </div>
    </main>
  )
}

const date = (iso: string) => new Date(iso).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })
export function Passkeys({ csrf, onExit }: { csrf: string; onExit: () => void }) {
  const [keys, setKeys] = useState<Key[]>([])
  const [prompt, setPrompt] = useState<Prompt | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(true)
  async function refresh() {
    setKeys(await api<Key[]>('passkeys', csrf))
  }
  useEffect(() => {
    void refresh()
      .catch(() => setError('Não foi possível consultar as chaves.'))
      .finally(() => setBusy(false))
  }, [])
  async function run(operation: 'add' | 'remove', target?: string) {
    setError('')
    setBusy(true)
    try {
      if (operation === 'remove' && !window.confirm('Confirmar com outra chave e encerrar todas as sessões?'))
        return
      const first = prompt ?? (await api<Prompt>('begin', csrf, { operation, target }))
      const result = await confirmKey(first)
      if ('options' in result) setPrompt(result)
      else if ('signedOut' in result) {
        notifyExit()
        try {
          await logout()
        } finally {
          onExit()
        }
      } else {
        setPrompt(null)
        await refresh()
      }
    } catch (e) {
      setPrompt(null)
      setError(reason(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <section className="auth-keys">
      <h3>
        <Fingerprint size={21} /> Chaves de acesso
      </h3>
      <p>Cadastre uma reserva em outro dispositivo. Para revogar uma chave, confirme com outra.</p>
      {keys.map((key) => (
        <div className="auth-key" key={key.id}>
          <div>
            Criada em {date(key.createdAt)}
            <small>{key.lastUsedAt ? 'Último uso em ' + date(key.lastUsedAt) : 'Ainda sem uso'}</small>
          </div>
          {keys.length > 1 && (
            <button type="button" disabled={busy || !!prompt} onClick={() => void run('remove', key.id)}>
              <Trash2 size={16} /> Revogar
            </button>
          )}
        </div>
      ))}
      {error && <p role="alert">{error}</p>}
      {keys.length > 0 && keys.length < 5 && (
        <button type="button" className="auth-submit" disabled={busy} onClick={() => void run('add')}>
          <Plus size={18} />
          {prompt ? 'Cadastrar nova chave' : 'Confirmar e adicionar chave'}
        </button>
      )}
    </section>
  )
}
