import { createRoot } from 'react-dom/client'
import { useCallback, useEffect, useRef, useState, lazy, Suspense } from 'react'
import { client, Failure, message, type Me } from './api.js'
import { dashboardRoute } from './routes.js'
import './style.css'

const App = lazy(() => import('./App.js'))
const Login = lazy(() => import('./login.js'))
function identityFragment() {
  return /(?:^#|&)(?:invite|recovery|confirmation|access|email_change)_token=/.test(location.hash)
    ? location.hash
    : ''
}
function SessionGate() {
  const pending = useRef(dashboardRoute(location.pathname).path)
  const [me, setMe] = useState<Me | null>()
  const [error, setError] = useState('')
  const exit = useCallback(() => {
    // Keep the Identity callback in the browser until the login SDK consumes it.
    history.replaceState(null, '', '/login' + identityFragment())
    setMe(null)
  }, [])
  const enter = useCallback(async () => {
    setError('')
    try {
      // Even an Identity callback must first reach the API on the approved origin.
      const profile = await client('', exit).get<Me>('me')
      if (identityFragment()) return exit()
      history.replaceState(null, '', profile.demo ? '/dashboard' : pending.current)
      pending.current = '/dashboard'
      setMe(profile)
    } catch (e) {
      if (e instanceof Failure && e.status === 401) return
      if (e instanceof Failure && e.status === 404) {
        history.replaceState(null, '', location.pathname)
        setError('O acesso ao CRM está indisponível. Peça à gestão que confira a ativação na Netlify.')
        return
      }
      setError(message(e))
    }
  }, [exit])
  useEffect(() => {
    void enter()
    const channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel('crm-access') : null
    if (channel)
      channel.onmessage = (event) => {
        if (event.data === 'logout') exit()
      }
    const restore = (event: PageTransitionEvent | HashChangeEvent) => {
      if ('persisted' in event ? event.persisted : identityFragment()) {
        setMe(undefined)
        void enter()
      }
    }
    window.addEventListener('pageshow', restore)
    window.addEventListener('hashchange', restore)
    return () => {
      channel?.close()
      window.removeEventListener('pageshow', restore)
      window.removeEventListener('hashchange', restore)
    }
  }, [enter, exit])
  if (error)
    return (
      <div className="screen">
        <p role="alert">{error}</p>
        <button className="secondary" onClick={enter}>
          Tentar novamente
        </button>
      </div>
    )
  return me === null ? <Login onSuccess={enter} /> : me ? <App me={me} exit={exit} /> : <Loading />
}
function Loading() {
  return (
    <div className="screen" role="status">
      Abrindo painel…
    </div>
  )
}
createRoot(document.getElementById('root')!).render(
  <Suspense fallback={<Loading />}>
    <SessionGate />
  </Suspense>
)
