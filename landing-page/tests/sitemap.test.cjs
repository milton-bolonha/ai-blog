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

test('os mapas publicam os dois workshops e só as 16 aulas de seus programas', t => {
  const { generatePagesSitemap } = require('../../blog/src/lib/prompt-digestion/lib/sitemaps');
  const { siteUrl } = require('../../content/settings/business.json');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sitemap-workshops-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const blog = path.join(dir, 'blog');
  const courses = ['workshop', 'workshop/capa-dura'];
  const lessons = [
    ...require('../../blog/src/workshop/lessons.json').map(({ slug }) => 'workshop/' + slug),
    ...require('../../blog/src/workshop/capa-dura.json').map(({ slug }) => 'workshop/capa-dura/' + slug),
  ];
  const unknown = ['workshop/interno', 'workshop/capa-dura-extra', 'workshop/capa-dura/rascunho',
    'workshop/gabarito-e-viradas', 'workshop/capa-dura/pedido-da-grafica', 'workshop/capa-dura/medir-o-miolo/extra'];
  function publish(slug) {
    fs.mkdirSync(path.join(blog, slug), { recursive: true });
    fs.writeFileSync(path.join(blog, slug, 'index.html'), '');
  }
  ['', ...courses, ...unknown].forEach(publish);
  generatePagesSitemap(unknown.map(slug => ({ slug })), siteUrl, 'blog', blog);
  const pageMap = path.join(blog, 'page-sitemap.xml');
  const xml = fs.readFileSync(pageMap, 'utf8');
  const expected = [...courses, ...lessons].map(slug => '/blog/' + slug).sort();
  assert.equal(new Set(expected).size, 18);
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
  assert.deepEqual(urls.filter(url => url.includes('/blog/workshop/')).sort(),
    expected.map(route => siteUrl + route + '/').sort());
  // As aulas só entram no mapa integrado quando o HTML já existe.
  assert.deepEqual(getPublishedPaths({}, dir), ['/blog', '/blog/workshop', '/blog/workshop/capa-dura']);
  lessons.forEach(publish);
  // Mesmo com um XML desatualizado, a loja não inclui aulas sob o curso errado.
  const extra = unknown.map(slug => `<url><loc>${siteUrl}/blog/${slug}/</loc></url>`).join('');
  fs.writeFileSync(pageMap, xml.replace('</urlset>', extra + '</urlset>'));
  assert.deepEqual(getPublishedPaths({}, dir), ['/blog', ...expected]);
  fs.renameSync(pageMap, path.join(blog, 'post-sitemap.xml'));
  assert.deepEqual(getPublishedPaths({}, dir), ['/blog']);
});
