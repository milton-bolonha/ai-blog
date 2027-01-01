const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
const { formats } = require("../src/lib/social-cards.mjs");
const { cached, readAsset } = require("../../.workspace/scripts/multicanal-imagens.cjs");
const { verifyPublicExport } = require("../../.workspace/scripts/verify-public-export.cjs");
const { siteUrl } = require("../../content/settings/business.json");
const catalog = require("../../content/settings/marketResearch.json");

function temp(t) {
  const base = fs.mkdtempSync(path.join(require("node:os").tmpdir(), "ic-cmyk-"));
  t.after(() => fs.rmSync(base, { force: true, recursive: true }));
  return base;
}

test("Centro · o servidor limita campos, métodos, perfis e a edição", async () => {
  const { inteligencia, snapshot } = await import("../../crm/inteligencia/privado.ts");
  const request = new Request(siteUrl + "/api/inteligencia");
  for (const role of ["", "anonymous", "visitor", "admin"]) assert.equal(inteligencia(request, role).status, 403);
  assert.equal(inteligencia(new Request(request, { method: "POST" }), "agent").status, 405);
  assert.equal(inteligencia(new Request(request.url + "?site=outro"), "agent").status, 400);
  for (const role of ["agent", "manager"]) {
    const res = inteligencia(request, role);
    assert.match(res.headers.get("Cache-Control"), /no-store/);
    assert.match(res.headers.get("X-Robots-Tag"), /noindex/);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.segments.length, 6);
    assert.equal(data.profiles.filter(p => p.model).length, 2);
    for (const s of data.segments) {
      for (const url of [s.demo.href, s.reading]) assert.equal(new URL(url).origin, siteUrl);
    }
  }
  assert.equal(snapshot({ ...catalog, site: "https://outra.example" }), null);
  const changed = structuredClone(catalog);
  changed.segments[0].demo.path = "//outra.example/";
  changed.segments[0].reading = "/blog/admin/";
  changed.segments[0].privateField = "privado";
  const first = snapshot(changed).segments[0];
  assert.equal(first.demo.href, null);
  assert.equal(first.reading, null);
  assert.ok(!Object.hasOwn(first, "privateField"));
});

test("Campanhas · só lê imagem local e válida dentro do export", t => {
  const base = temp(t);
  fs.writeFileSync(path.join(base, "foto.jpg"), "abc");
  assert.equal(readAsset("/foto.jpg", base).toString(), "abc");
  for (const bad of ["https://a.example/foto.jpg", "/../foto.jpg", "//foto.jpg", "/doc.json", "data:abc", "/ausente.jpg"]) {
    assert.equal(readAsset(bad, base), null);
  }
});

test("Campanhas · cache exige os quatro ZIPs íntegros e da mesma versão", t => {
  const base = temp(t);
  const files = formats.map(({id,height}) => {
    const name = "slug-" + id + ".zip";
    fs.writeFileSync(path.join(base, name), id);
    return { name, height, width:1080, images:id === "summary" ? 1 : 4, sha256:createHash("sha256").update(id).digest("hex") };
  });
  const valid = () => cached(base, { fingerprint: "v1", files }, "v1", "slug", 4);
  assert.ok(valid());
  assert.equal(cached(base, { fingerprint: "v1", files }, "v2", "slug", 4), false);
  fs.writeFileSync(path.join(base, files[1].name), "alterado");
  assert.equal(valid(), false);
});

test("Campanhas · export não admite ZIP editorial nem cadastros de mercado", t => {
  for (const name of ["relatorio.json", "marketResearch.json", "competitors.json", "livro-feed.zip", "livro-story.zip"]) {
    const base = temp(t);
    fs.writeFileSync(path.join(base, "index.html"), "Site");
    fs.writeFileSync(path.join(base, name), "{}");
    assert.throws(() => verifyPublicExport(base, {fragments:[],blogSlugs:new Set(),landingSlugs:new Set()}), /privada/);
  }
});
