import { createServer } from 'node:http'
import business from '../../content/settings/business.json' with { type: 'json' }
import { randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { build } from 'vite'
import { localDatabase } from './local-db.js'
import { checkRequest, privateRoutes, problem, protect } from './handler.js'
import { populate } from './demo-data.js'

if (process.env.NETLIFY || process.env.NODE_ENV === 'production')
  throw new Error('A demonstração é exclusiva para uso local.')
await build({ logLevel: 'warn', envDir: false })
const { db, close } = await localDatabase()
const user = { ...(await populate(db)), csrf: randomUUID() }
const types: Record<string, string> = {
  css: 'text/css',
  js: 'text/javascript',
  svg: 'image/svg+xml',
  woff2: 'font/woff2',
  html: 'text/html'
}
const port = 3003
const brand = business.brandName.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
// Isolated from Identity and production Functions. A browser must opt in to the
// in-memory demo before the first API response can contain example records.
const ticket = randomUUID()
const demoCookie = 'crm_demo=' + ticket
const server = createServer(async (req, res) => {
  const host = req.headers.host
  if (host !== 'localhost:3003' && host !== '127.0.0.1:3003') return res.writeHead(403).end()
  const origin = 'http://' + host
  try {
    const url = new URL(req.url!, origin)
    if (url.origin !== origin) return res.writeHead(403).end()
    res.setHeader('Cache-Control', 'private, no-store')
    res.setHeader('X-Frame-Options', 'DENY')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    // Keep the Origin on the local HTML form's same-origin POST.
    res.setHeader('Referrer-Policy', 'same-origin')
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'none'; base-uri 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; form-action 'self'; object-src 'none'"
    )
    const inDemo = req.headers.cookie?.split(/;\s*/).includes(demoCookie)
    if (url.pathname === '/demo/start') {
      if (req.method !== 'POST' || req.headers.origin !== origin) return res.writeHead(403).end()
      return res
        .writeHead(303, {
          Location: '/dashboard',
          'Set-Cookie': demoCookie + '; Path=/; HttpOnly; SameSite=Strict'
        })
        .end()
    }
    if (url.pathname.startsWith('/api/')) {
      if (!inDemo)
        return res
          .writeHead(401, { 'content-type': 'application/json' })
          .end(JSON.stringify({ error: 'Abra a demonstração local.' }))
      const chunks: Buffer[] = []
      let bytes = 0
      for await (const chunk of req) {
        bytes += chunk.length
        if (bytes > 32768) return res.writeHead(413).end()
        chunks.push(chunk)
      }
      const request = new Request(url, {
        method: req.method,
        headers: req.headers as Record<string, string>,
        body: chunks.length ? Buffer.concat(chunks) : undefined
      })
      let response = await checkRequest(request, origin)
      if (!response && request.method === 'POST' && request.headers.get('X-CSRF-Token') !== user.csrf) {
        response = problem(403, 'Sessão inválida.')
      }
      if (!response && url.pathname === '/api/me' && request.method === 'GET')
        response = Response.json({ ...user, demo: true })
      if (!response && url.pathname === '/api/demo/exit' && request.method === 'POST') {
        res.setHeader('Set-Cookie', 'crm_demo=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0')
        response = Response.json({ ok: true })
      }
      response ??= await privateRoutes(request, db, user)
      res.writeHead(response.status, Object.fromEntries(protect(response).headers))
      return res.end(Buffer.from(await response.arrayBuffer()))
    }
    if (url.pathname === '/demo.css') {
      const css = await readFile(new URL('../src/login.css', import.meta.url), 'utf8')
      res.writeHead(200, { 'content-type': 'text/css; charset=utf-8' })
      return res.end('*{box-sizing:border-box}body{margin:0;font-family:system-ui,sans-serif}' + css)
    }
    const file = ['/', '/login', '/login/', '/dashboard', '/dashboard/'].includes(url.pathname)
      ? '/index.html'
      : url.pathname.replace(/^\/_crm\//, '/')
    if (!/^\/(?:assets\/[\w.-]+\.(?:woff2|js|css|svg)|index\.html|marca\.svg)$/.test(file))
      return res.writeHead(404).end()
    const localIntro = file === '/index.html' && !inDemo
    const data = await readFile(new URL(localIntro ? './demo.html' : '../dist' + file, import.meta.url))
    res.writeHead(200, {
      'content-type': types[file.split('.').pop()!],
      'cache-control': 'no-store',
      'x-frame-options': 'DENY'
    })
    res.end(localIntro ? data.toString('utf8').replaceAll('{{brandName}}', () => brand) : data)
  } catch (error) {
    console.warn('Falha local', error instanceof Error ? error.name : 'unknown')
    res
      .writeHead(503, { 'content-type': 'application/json' })
      .end(JSON.stringify({ error: 'Falha na demonstração.' }))
  }
})
server.listen(port, '127.0.0.1', () =>
  console.log('Demonstração com dados fictícios em http://localhost:3003/dashboard')
)
server.once('close', () => void close())
process.once('SIGINT', () => server.close())
process.once('SIGTERM', () => server.close())
