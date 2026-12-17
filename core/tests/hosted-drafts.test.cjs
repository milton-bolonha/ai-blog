const assert = require("node:assert/strict");
const { randomBytes } = require("node:crypto");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");

test("a função publicada autentica a equipe e lê o Markdown do pacote privado", async (t) => {
  const { config, default: preview } = await import("../../netlify/functions/draft-preview.mjs");
  const originalDirectory = process.cwd();
  const previousPassword = process.env.DRAFT_PREVIEW_PASSWORD;
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "netlify-editorial-"));
  t.after(() => {
    process.chdir(originalDirectory);
    if (previousPassword === undefined) delete process.env.DRAFT_PREVIEW_PASSWORD;
    else process.env.DRAFT_PREVIEW_PASSWORD = previousPassword;
    fs.rmSync(directory, { recursive: true, force: true });
  });
  process.chdir(directory);
  const posts = path.join(directory, "content", "posts");
  const password = randomBytes(32).toString("hex");
  const title = "Edição de prova";
  const text = "Artigo sintético para revisão pela equipe.";
  const prefix = "/blog/draft/";
  const patterns = config.path.map(pathname => new URLPattern({ pathname }));
  const url = slug => "https://site.example" + prefix + slug;
  for (const route of [url(""), url("revisao/")]) {
    assert.ok(patterns.some(pattern => pattern.test(route)));
  }
  assert.ok(patterns.every(pattern => !pattern.test("https://site.example/blog/materia-publica/")));

  fs.mkdirSync(posts, { recursive: true });
  fs.writeFileSync(path.join(posts, "revisao.md"), "---\ntitle: " + title + "\ndate: 2020-05-01\ndraft: true\n---\n\n" + text);
  const anonymous = new Request(url("revisao/"));
  delete process.env.DRAFT_PREVIEW_PASSWORD;
  assert.equal((await preview(anonymous)).status, 503);
  process.env.DRAFT_PREVIEW_PASSWORD = password;
  const challenge = await preview(anonymous);
  assert.equal(challenge.status, 401);
  assert.match(challenge.headers.get("www-authenticate"), /^Basic /);
  assert.ok(!(await challenge.text()).includes(text));
  const headers = { Authorization: "Basic " + Buffer.from("editor:" + password).toString("base64") };
  for (const [slug, expected] of [["", title], ["revisao/", text]]) {
    const response = await preview(new Request(url(slug), { headers }));
    assert.equal(response.status, 200);
    assert.match(response.headers.get("cache-control"), /no-store/);
    assert.equal(response.headers.get("netlify-cdn-cache-control"), "no-store");
    assert.ok((await response.text()).includes(expected));
  }
});
