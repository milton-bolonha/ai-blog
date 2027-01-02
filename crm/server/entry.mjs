import { createServer } from 'node:http'
import settings from '../../content/settings/business.json' with { type: 'json' }

// A origem HTTPS é a mesma para o Identity, as passkeys e a sessão do CRM.
// Um fragmento vazio impede que o navegador repasse um fragmento de localhost.
const login = new URL('/login/', settings.siteUrl)
if (settings.siteUrl !== 'https://' + login.hostname) throw new Error('O login do CRM exige o domínio HTTPS exato.')
const routes = new Set(['/', '/login', '/login/', '/dashboard', '/dashboard/'])

createServer((req, res) => {
  res.setHeader('Cache-Control', 'private, no-store')
  res.setHeader('Referrer-Policy', 'no-referrer')
  res.setHeader('X-Robots-Tag', 'noindex, nofollow')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'; base-uri 'none'")
  if (!['localhost:3002', '127.0.0.1:3002'].includes(req.headers.host) || !['GET', 'HEAD'].includes(req.method))
    return res.writeHead(403).end()
  if (!routes.has(req.url)) return res.writeHead(404).end()
  res.writeHead(302, { Location: login.href + '#' }).end()
}).listen(3002, '127.0.0.1', () =>
  console.log('CRM em http://localhost:3002/login → login seguro em ' + login.href)
)
