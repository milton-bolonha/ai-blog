import { createRoot } from 'react-dom/client'
import Centro from './Centro.js'

const access = 'ic-access'
if (location.hash.length > 1) {
  sessionStorage.setItem(access, location.hash.slice(1))
  history.replaceState(null, '', location.pathname)
}
const client = {
  async get<T>(resource: string): Promise<T> {
    const response = await fetch('/api/' + resource, {
      cache: 'no-store', credentials: 'omit', redirect: 'error',
      headers: { Authorization: 'Bearer ' + (sessionStorage.getItem(access) || '') }
    })
    if (!response.ok) throw Error('Acesso local indisponível.')
    return response.json()
  }
}
createRoot(document.getElementById('centro')!).render(
  <Centro client={client} adsRoute={location.pathname === '/dashboard/ads'} />
)
