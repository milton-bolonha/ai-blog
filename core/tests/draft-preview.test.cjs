const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");
const { randomBytes } = require("node:crypto");
const { createDraftPreview } = require("../src/lib/draft-preview.mjs");
const parseFrontmatter = require("../../shared/parse-frontmatter.mjs").default;

const base = "http://127.0.0.1/blog/draft/";
const password = randomBytes(32).toString("hex");
const authorization = "Basic " + Buffer.from("editor:" + password).toString("base64");
const headers = { authorization };

test("a prévia exige credencial antes de ler as fontes, inclusive em HEAD", async () => {
  const postsDirectory = path.join(os.tmpdir(), "editorial-directory-not-configured");
  const off = createDraftPreview({ postsDirectory });
  assert.equal((await off(new Request(base, { headers }))).status, 503);
  const serve = createDraftPreview({ postsDirectory, password });
  for (const url of [base, base + "artigo/"]) {
    for (const method of ["GET", "HEAD"]) {
      const response = await serve(new Request(url, { method, headers: { authorization: "Basic ZWRpdG9yOg==" } }));
      assert.equal(response.status, 401);
      assert.match(response.headers.get("www-authenticate"), /^Basic /);
      assert.match(response.headers.get("cache-control"), /no-store/);
      assert.equal(response.headers.get("vary"), "Authorization");
    }
  }
  assert.equal((await serve(new Request(base, { method: "POST", headers }))).status, 405);
});

test("o editor lê rascunhos e agendados pelo URL e alterações de publicação aparecem ao recarregar", async t => {
  const postsDirectory = fs.mkdtempSync(path.join(os.tmpdir(), "editorial-preview-"));
  t.after(() => fs.rmSync(postsDirectory, { recursive: true, force: true }));
  function write(name, metadata, body) {
    const filename = path.join(postsDirectory, name + ".md");
    fs.mkdirSync(path.dirname(filename), { recursive: true });
    fs.writeFileSync(filename, "---\ntitle: Artigo de teste\nauthor: Equipe\n" + metadata + "\n---\n" + body);
  }
  write("novo", "date: 2020-01-01\ndraft: true", "## Revisão\n\n**Em edição**");
  write("series/café", "date: 2099-01-01", "Capítulo previsto");
  write("interno", "date: 2020-01-01\npublic: false", "Revisão restrita");
  write("publicado", "date: 2020-01-01", "Matéria publicada");
  const serve = createDraftPreview({ postsDirectory, password });
  const read = (segment, method = "GET") => serve(new Request(base + segment, { headers, method }));
  const index = await (await read("")).text();
  assert.match(index, /href="\/blog\/draft\/novo\/"/);
  assert.match(index, /href="\/blog\/draft\/series\/caf%C3%A9\/"/);
  assert.match(index, /Agendado/);
  assert.match(index, /Restrito/);
  assert.doesNotMatch(index, /publicado|Capítulo previsto/);
  const article = await read("novo");
  assert.equal(article.status, 200);
  assert.match(article.headers.get("content-security-policy"), /frame-ancestors 'none'/);
  assert.match(article.headers.get("x-robots-tag"), /noindex/);
  assert.match(await article.text(), /<strong>Em edição<\/strong>/);
  const scheduled = await read("series/caf%C3%A9/");
  assert.match(await scheduled.text(), /Capítulo previsto/);
  assert.equal(await (await read("novo", "HEAD")).text(), "");
  assert.equal((await read("publicado")).status, 404);
  write("novo", "date: 2020-01-01\ndraft: false", "Texto revisado");
  assert.equal((await read("novo/")).status, 404);
  assert.doesNotMatch(await (await read("")).text(), /\/novo\//);
  assert.deepEqual(fs.readdirSync(postsDirectory).sort(), ["interno.md", "novo.md", "publicado.md", "series"]);
});

test("os leitores editoriais aceitam YAML e rejeitam seletores de motor alternativo", () => {
  assert.equal(parseFrontmatter("\uFEFF---yaml\ntitle: Matéria\n---\nTexto").data.title, "Matéria");
  for (const label of ["js", "JavaScript", "coffee", "xml"]) {
    assert.throws(() => parseFrontmatter("---" + label + "\ntitle: Matéria\n---\nTexto"), /devem usar YAML/);
  }
});
