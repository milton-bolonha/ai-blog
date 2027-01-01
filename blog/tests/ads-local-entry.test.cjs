const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const os = require("node:os");
const { allowsEntry, enterArticle } = require("../src/lib/ads-post/local-entry.cjs");
const { options } = require("../src/lib/ads-post/cli.cjs");
const seo = require("../../.workspace/scripts/marketing.cjs");

test("entrada local · opt-out, pesquisas e automação continuam privados", () => {
  assert.ok(allowsEntry(options([]), {}));
  assert.ok(allowsEntry(seo.options(["seo", "--gerar", "111111111111"]), {}));
  assert.ok(!allowsEntry(seo.options(["seo", "--gerar", "111111111111", "--rascunho"]), {}));
  for (const args of [["--rascunho"], ["--scheduled"], ["--titles"], ["--news", "papel"], ["--search", "papel", "--sem-ia"]]) {
    assert.equal(allowsEntry(options(args), {}), false);
  }
  for (const name of ["CI", "NETLIFY", "NODE_TEST_CONTEXT", "GITHUB_ACTIONS", "ADS_DELIVER"]) {
    assert.equal(allowsEntry(options([]), { [name]: "true" }), false);
  }
});

test("entrada local · grava só markdown editorial e capa, conserva data e impede sobrescrita", t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "local-editorial-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const image = "/blog/posts/capas/artigo.jpg";
  const article = {
    report: { winner: { slug: "artigo" }, private: "oculto" },
    cover: { image, buffer: Buffer.from("jpeg") },
    markdown: "---\nlayout: post\ndraft: true\nimage: " + image +
      "\ndate: 2030-03-01T12:00:00Z\nadsRequest: oculto\norigem: privado\n---\n\n## Título\n",
  };
  const file = path.join(root, enterArticle(root, article));
  const content = fs.readFileSync(file, "utf8");
  assert.match(content, /draft: false\nreviewed: false/);
  assert.match(content, /2030-03-01T12:00:00Z/);
  assert.doesNotMatch(content, /oculto|privado/);
  const cover = path.join(root, "content/public/posts/capas/artigo.jpg");
  assert.equal(fs.readFileSync(cover, "utf8"), "jpeg");
  fs.unlinkSync(cover);
  assert.throws(() => enterArticle(root, article), /já existe/);
  assert.equal(fs.existsSync(cover), false);
  assert.equal(fs.readFileSync(file, "utf8"), content);
  assert.throws(() => enterArticle(root, { ...article, report: { winner: { slug: "../fora" } } }), /inválida/);
});
