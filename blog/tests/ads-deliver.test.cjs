const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");
const sharp = require("sharp");
const { deliver } = require("../../.github/scripts/deliver-ads.cjs");
const { draft } = require("../src/lib/ads-post/article.cjs");
const { offline } = require("./fixtures/ads.cjs");

const env = {
  GITHUB_ACTIONS: "true", GITHUB_REPOSITORY: "milton-bolonha/ai-blog",
  GITHUB_REF: "refs/heads/master", GITHUB_EVENT_NAME: "workflow_dispatch",
  ADS_HEAD: "a".repeat(40), ADS_SLUG: "prova-grafica",
  CMYK_WRITE_TOKEN: "token-de-teste",
};
const cron = { GITHUB_EVENT_NAME: "schedule", CMYK_ADS_AUTO_PUBLISH: "true" };
const config = { enabled: true, market: "BR", language: "pt-BR", scheduleEnabled: true, autoPublish: true };
const ref = oid => ({ name: "cmyk", target: { oid } });
const inspection = (settings = config) => ({
  ref: ref(env.ADS_HEAD), post: null, cover: null, settings: { isTruncated: false, text: JSON.stringify(settings) },
});
const sha = "b".repeat(40);
const success = { createCommitOnBranch: { commit: { oid: sha }, ref: ref(sha) } };
const response = data => Response.json({ data });

function generate(publish, requestId = "agenda-20311001-0800") {
  const winner = { title: "Como conferir uma prova gráfica?", slug: env.ADS_SLUG };
  return draft({ winner, article: offline.write({ winner }), inventory: [], publish,
    market: config.market, language: config.language,
    date: new Date("2031-10-01T11:00:00Z"), requestId,
    cover: { image: "/blog/posts/capas/prova-grafica.jpg", alt: "Prova impressa em quatro cores." } });
}

const jpeg = width => sharp({ create: { width, height: 630, channels: 3, background: "yellow" } })
  .jpeg({ quality: 88, mozjpeg: true }).toBuffer();

async function setup(t) {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "ads-deliver-"));
  t.after(() => fs.rmSync(folder, { recursive: true, force: true }));
  const post = path.join(folder, env.ADS_SLUG + ".md");
  const cover = path.join(folder, env.ADS_SLUG + ".jpg");
  const markdown = generate(false);
  const image = await jpeg(1200);
  fs.writeFileSync(post, markdown);
  fs.writeFileSync(cover, image);
  return { input: { ...env, ADS_FILES: folder }, post, cover, markdown, image };
}

test("Ads Post confere destinos e configuração na SHA antes de um único commit com artigo e capa", async t => {
  const { input, markdown, image } = await setup(t);
  const calls = [];
  await deliver(input, async (url, options) => {
    assert.equal(url, "https://api.github.com/graphql");
    assert.equal(options.method, "POST");
    assert.equal(options.redirect, "error");
    assert.equal(options.headers.Authorization, "Bearer " + env.CMYK_WRITE_TOKEN);
    assert.ok(options.signal instanceof AbortSignal);
    calls.push(JSON.parse(options.body));
    return response(calls.length === 1 ? { repository: inspection() } : success);
  });
  const post = "content/posts/prova-grafica.md", cover = "content/public/posts/capas/prova-grafica.jpg";
  assert.equal(calls.length, 2);
  assert.match(calls[0].query, /ref\(qualifiedName: "refs\/heads\/cmyk"\)/);
  assert.deepEqual(calls[0].variables, {
    settings: env.ADS_HEAD + ":content/settings/adsPost.json",
    post: env.ADS_HEAD + ":" + post, cover: env.ADS_HEAD + ":" + cover,
  });
  const mutation = calls[1].variables.input;
  assert.match(calls[1].query, /createCommitOnBranch/);
  assert.deepEqual(mutation.branch, { repositoryNameWithOwner: env.GITHUB_REPOSITORY, branchName: "cmyk" });
  assert.equal(mutation.expectedHeadOid, env.ADS_HEAD);
  assert.deepEqual(mutation.fileChanges, { additions: [
    { path: post, contents: Buffer.from(markdown).toString("base64") },
    { path: cover, contents: image.toString("base64") },
  ] });
  assert.match(mutation.message.headline, /rascunho/);
  assert.doesNotMatch(mutation.message.headline, /token-de-teste|agenda-/);
});

test("a entrega pública exige cron recorrente, autorização no ambiente e interruptores na SHA", async t => {
  const { input, post } = await setup(t);
  let calls = 0;
  const mock = async (_, options) => {
    if (++calls === 1) return response({ repository: inspection() });
    assert.match(JSON.parse(options.body).variables.input.message.headline, /Publicar/);
    return response(success);
  };
  fs.writeFileSync(post, generate(true, "pauta-avulsa"));
  await assert.rejects(deliver({ ...input, ...cron }, mock));
  fs.writeFileSync(post, generate(true));
  for (const options of [{}, { CMYK_ADS_AUTO_PUBLISH: "true" }, { GITHUB_EVENT_NAME: "schedule" }]) {
    await assert.rejects(deliver({ ...input, ...options }, mock));
  }
  assert.equal(calls, 0);
  for (const patch of [{ enabled: false }, { scheduleEnabled: false }, { autoPublish: false }, { autoPublish: "true" }]) {
    let checks = 0;
    await assert.rejects(deliver({ ...input, ...cron }, async () => {
      checks++;
      return response({ repository: inspection({ ...config, ...patch }) });
    }));
    assert.equal(checks, 1);
  }
  await deliver({ ...input, ...cron }, mock);
  assert.equal(calls, 2);
});

test("a entrega rejeita escopo, arquivos, dados editoriais e JPEG inválidos antes de consultar o GitHub", async t => {
  const { input, post, cover, markdown, image } = await setup(t);
  let requests = 0;
  const reject = patch => assert.rejects(deliver({ ...input, ...patch }, async () => { requests++; }));
  for (const patch of [
    { GITHUB_ACTIONS: "false" }, { GITHUB_REPOSITORY: "outra/conta" }, { GITHUB_REF: "refs/heads/feature" },
    { GITHUB_EVENT_NAME: "push" }, { CMYK_WRITE_TOKEN: "" }, { ADS_HEAD: "deadbeef" }, { ADS_FILES: undefined },
    ...["../action", "a/b", "a.md", "a--b", "", "a".repeat(141), undefined].map(ADS_SLUG => ({ ADS_SLUG })),
  ]) await reject(patch);
  for (const invalid of [
    Buffer.from([255, 254]), markdown.replace("draft: true", "draft: false"), markdown.replace("draft: true", "draft: 'true'"),
    markdown.replace("draft: true", "draft: true\n'draft': false"),
    markdown.replace("Como conferir", "'Como conferir"),
    markdown.replace("draft: true", "") + "\ndraft: true",
    markdown.replace("adsRequest: agenda-20311001-0800", ""), markdown.replace("agenda-", "t/2"),
    markdown.replace("agenda-", "a".repeat(91)), markdown.replace("agenda-", "x\nadsRequest: x"),
    markdown.replace("---", "---js"), markdown.replace("---\n\n", ""), markdown.split("\n---\n")[0] + "\n---\n",
    markdown + "x".repeat(90000), markdown + "\0", markdown + "<script>",
    markdown.replace("adsMarket: BR", "adsMarket: US"), markdown.replace("adsLanguage: pt-BR", "adsLanguage: pt-PT"),
    markdown.replace("/blog/posts/capas/prova-grafica.jpg", "/blog/posts/capas/outra.jpg"),
    markdown.replace(/^imageAlt: .+$/m, "imageAlt: ''"),
    markdown.replace(/^imageAlt: .+$/m, "imageAlt: null"),
  ]) {
    fs.writeFileSync(post, invalid);
    await reject();
  }
  fs.writeFileSync(post, markdown);
  for (const invalid of [
    "", "fake", image.subarray(2), image.subarray(0, -2), Buffer.concat([image, Buffer.alloc(500 * 1024)]),
    Buffer.from([255, 216, 0, 1, 255, 217]), await jpeg(640),
  ]) {
    fs.writeFileSync(cover, invalid);
    await reject();
  }
  fs.writeFileSync(cover, image);
  fs.writeFileSync(path.join(input.ADS_FILES, "extra.txt"), "x");
  await reject();
  assert.equal(requests, 0);
});

test("ausências incertas, concorrência, destinos ocupados e configuração divergente impedem a escrita", async t => {
  const { input } = await setup(t);
  for (const patch of [
    { ref: ref(sha) }, { ref: { ...ref(input.ADS_HEAD), name: "master" } },
    { post: { oid: sha } }, { cover: { oid: sha } }, { post: undefined }, { cover: undefined },
    { settings: null }, { settings: { isTruncated: true, text: JSON.stringify(config) } },
    { settings: { isTruncated: false, text: "broken" } },
    inspection({ ...config, language: "es-MX", market: "MX" }),
  ]) {
    let count = 0;
    await assert.rejects(deliver(input, async () => { count++; return response({ repository: { ...inspection(), ...patch } }); }));
    assert.equal(count, 1);
  }
  let reads = 0;
  await assert.rejects(deliver(input, async () => {
    reads++;
    return Response.json({ data: { repository: inspection() }, errors: [{ message: "no access" }] });
  }), /consultar/);
  assert.equal(reads, 1);
});

test("falhas HTTP, GraphQL e respostas de escrita incertas nunca expõem dados nem disparam outra escrita", async t => {
  const { input, markdown } = await setup(t);
  const secret = env.CMYK_WRITE_TOKEN + markdown;
  for (const failure of [
    () => { throw new Error(secret); },
    () => Response.json({ data: success, errors: [{ message: secret }] }),
    () => Response.json({ error: secret }, { status: 409 }),
    () => response({ createCommitOnBranch: { commit: { oid: sha }, ref: ref(input.ADS_HEAD) } }),
    () => response({}),
  ]) {
    let count = 0;
    await assert.rejects(deliver(input, async () => ++count === 1 ? response({ repository: inspection() }) : failure()), error => {
      assert.match(error.message, /Criação não confirmada/);
      assert.doesNotMatch(error.message, /token-de-teste|agenda-20311001/);
      return true;
    });
    assert.equal(count, 2);
  }
});
