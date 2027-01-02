import assert from 'node:assert/strict'
import test from 'node:test'
import { dashboardRoute, tools } from '../src/routes.js'
import { privateRoutes } from '../server/handler.js'
import type { Database } from '../server/db.js'

test('atalhos de marketing mantêm Meu dia e aceitam somente as rotas privadas previstas', () => {
  for (const [name, path] of Object.entries(tools)) {
    for (const suffix of ['', '/']) {
      assert.deepEqual(dashboardRoute(path + suffix), { view: name, path, slug: undefined })
    }
  }
  const slug = 'o-que-e-arte-final'
  const path = '/dashboard/redes/' + slug
  assert.deepEqual(dashboardRoute(path + '/'), { view: 'Imagens para redes', path, slug })
  for (const url of ['/', '/dashboard/', '/login', '/dashboard/redes/../', '//outro.site',
    '/dashboard/ads/slug', '/dashboard/redes/um%2Fdois', '/blog/ads', '/dashboard/ads?destino=outro']) {
    assert.equal(dashboardRoute(url).view, 'Meu dia')
    assert.equal(dashboardRoute(url).path, '/dashboard')
  }
})

test('a prévia de demonstração nunca lê a pesquisa da escola pela API de produção', async () => {
  const request = new Request('https://example.org/api/inteligencia')
  const db = new Proxy({} as Database, { get: () => assert.fail('acesso inesperado ao banco') })
  const user = { id: 'local', role: 'agent' as const, name: 'Teste', csrf: 'teste' }
  assert.equal((await privateRoutes(request, db, user)).status, 403)
  const response = await privateRoutes(request, db, user, 'identity')
  assert.equal(response.status, 200)
  assert.match(response.headers.get('cache-control') ?? '', /no-store/)
  assert.ok((await response.json()).segments.length)
})
