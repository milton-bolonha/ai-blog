const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const yaml = require("js-yaml");
const { checkDue } = require("../../.workspace/scripts/publish-due.cjs");

const siteUrl = "https://school.example";
const hook = "https://api.netlify.com/build_hooks/demo";
const post = { slug: "adesivo", date: "2030-06-01T08:17:00-03:00", frontmatter: { title: "Prova & arte", draft: false } };
const args = { now: Date.parse("2030-06-01T11:17:00Z"), config: { enabled: true, publishEnabled: true },
  siteUrl, hook, posts: [post], sleep: async () => {} };

test("sem publicação aprovada e vencida o monitor não acessa a rede", async () => {
  const fetchImpl = () => assert.fail("requisição indevida");
  for (const config of [{}, { enabled: true }, { enabled: false, publishEnabled: true }]) {
    assert.equal(await checkDue({ ...args, config, fetchImpl }), "desligado");
  }
  const posts = [{ ...post, date: "2030-06-01T11:17:01Z" }, { ...post, date: "2030-01-01" },
    ...[{ draft: true }, { draft: false, published: false }, { draft: false, public: false }, {}]
      .map(frontmatter => ({ ...post, frontmatter }))];
  assert.equal(await checkDue({ ...args, posts, fetchImpl }), "sem-pendencias");
});

test("um lote vencido pede build apenas após reservar, confere canônica e título e respeita deploy anterior", async () => {
  let builds = 0, polls = 0;
  const posts = [post, { ...post, slug: "prova" }];
  const fetchImpl = async (url, options) => {
    assert.equal(options.redirect, "error");
    if (options.method === "POST") {
      assert.equal(url, hook + "?trigger_branch=cmyk");
      builds++;
      return new Response("{}");
    }
    if (url.endsWith("post-sitemap.xml")) {
      if (builds) polls++;
      const links = posts.map(p => "<url><loc>" + siteUrl + "/blog/" + p.slug + "/</loc></url>");
      return new Response("<urlset>" + (builds ? links.join("") : "") + "</urlset>");
    }
    const canonical = polls === 1 ? siteUrl : url;
    const title = polls === 2 ? "Outro" : "Prova &amp; arte";
    return new Response('<link rel="canonical" href="' + canonical + '"><main><h1>' + title + '</h1></main>');
  };
  const input = { ...args, posts, fetchImpl };
  const expected = await checkDue(input);
  assert.match(expected, /^[a-f0-9]{64}$/);
  await assert.rejects(checkDue({ ...input, expected: "diferente" }));
  await assert.rejects(checkDue({ ...input, expected, hook: "https://evil.example" }));
  assert.equal(builds, 0);
  assert.equal(await checkDue({ ...input, expected }), "confirmado");
  assert.equal(polls, 3);
  assert.equal(await checkDue(input), "confirmado");
  assert.equal(builds, 1);
});

test("mapa inválido não autoriza build e nenhuma retentativa repete o POST", async () => {
  await assert.rejects(checkDue({ ...args, fetchImpl: async () => new Response("<html></html>") }));
  let posts = 0;
  const input = { ...args, fetchImpl: async (_, options) => {
    if (options.method === "POST") posts++;
    return new Response("<urlset></urlset>");
  } };
  const expected = await checkDue(input);
  await assert.rejects(checkDue({ ...input, expected }));
  assert.equal(posts, 1);
});

test("monitor restrito à CMYK com segredo isolado e sem escrita Git", () => {
  const workflow = yaml.load(fs.readFileSync(path.join(__dirname, "../../.github/workflows/publish-due.yml"), "utf8"));
  const job = workflow.jobs.verify;
  assert.match(job.if, /CMYK_PUBLISH_DUE.*master.*default_branch/);
  assert.deepEqual(workflow.permissions, { contents: "read" });
  assert.equal(job.steps[0].with.ref, "cmyk");
  assert.equal(job.steps[0].with["persist-credentials"], false);
  assert.equal(job.steps.filter(s => s.env?.CMYK_BUILD_HOOK).length, 1);
  assert.match(job.steps.find(s => s.env?.CMYK_BUILD_HOOK).if, /saved.outputs.cache-hit/);
});
