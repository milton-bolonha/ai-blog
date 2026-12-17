const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { getPublishedPaths } = require('../generate-sitemap');

test('indexes concrete published routes, skips missing/template and error pages', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sitemap-'));
  t.after(() => fs.rmSync(dir, { recursive: true }));
  for (const route of ['/', '/apps/op', '/404', '/blog']) {
    fs.mkdirSync(path.join(dir, route), { recursive: true });
    fs.writeFileSync(path.join(dir, route, 'index.html'), '');
  }
  assert.deepEqual(getPublishedPaths({ '/':1, '/apps/op':1, '/catalogo/[slug]':1, '/404':1, '/catalogo/missing':1 }, dir), ['/', '/apps/op', '/blog']);
});