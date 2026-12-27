const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { getPublishedPaths } = require('../../.workspace/scripts/generate-sitemap');

test('indexes concrete published routes, skips missing/template and error pages', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sitemap-'));
  t.after(() => fs.rmSync(dir, { recursive: true }));
  for (const route of ['/', '/apps/op', '/404', '/blog', '/servicos', '/cities', '/cities/campinas', '/posts/design-arte-finalista', '/contatos']) {
    fs.mkdirSync(path.join(dir, route), { recursive: true });
    fs.writeFileSync(path.join(dir, route, 'index.html'), '');
  }
  const routes = ['/', '/apps/op', '/catalogo/[slug]', '/404', '/catalogo/missing', '/servicos', '/cities', '/cities/campinas', '/posts/design-arte-finalista', '/contatos'];
  assert.deepEqual(getPublishedPaths(Object.fromEntries(routes.map(route => [route, 1])), dir), ['/', '/apps/op', '/blog', '/cities', '/servicos']);
});

test('includes the mounted blog sitemap on a standalone landing export', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sitemap-blog-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const base = require('../../content/settings/business.json').siteUrl;
  for (const route of ['blog', 'blog/impresso', 'blog/404', 'blog/500', 'blog/draft', 'blog/externo']) {
    fs.mkdirSync(path.join(dir, route), { recursive: true });
    fs.writeFileSync(path.join(dir, route, 'index.html'), '');
  }
  const urls = ['/blog/', '/blog/impresso/', '/blog/impresso', '/blog/404', '/blog/500/', '/blog/draft/', '/blog/ausente/']
    .map(route => base + route).concat('https://example.org/blog/externo/');
  fs.writeFileSync(path.join(dir, 'blog/post-sitemap.xml'), `<urlset>${urls.map(url => `<url><loc>${url}</loc></url>`).join('')}</urlset>`);
  assert.deepEqual(getPublishedPaths({'/blog/': 1, '/blog/404': 1}, dir), ['/blog', '/blog/impresso']);
});
