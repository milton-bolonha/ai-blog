const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const yaml = require("js-yaml");
const { createJsonAllMDFiles } = require("../src/lib/sync-lib");
const { syncPublicFiles } = require("../src/lib/prompt-digestion/lib/syncPublic");
const executeStep = require("../src/lib/prompt-digestion/utils/execute-step");
const cron = require("../src/lib/prompt-digestion/lib/cron");
const serializeJsonLd = require("../src/lib/serialize-json-ld.cjs");

const root = path.resolve(__dirname, "../..");
function fixture(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "editorial-fixture-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test("nested content keeps its collection and publication status", async (t) => {
  const dir = fixture(t);
  for (const [file, fields, body] of [
    ["pages/info/about.md", "date: 2020-01-01", "Public page"],
    ["posts/news/one.md", "date: 2020-01-01\ncategories: [news]", "Public post"],
    ["posts/news/later.md", "date: 2100-01-01", "WAIT_FOR_PUBLICATION"],
    ["pages/info/later.md", "date: 2100-01-01", "WAIT_FOR_PUBLICATION"],
    ["pages/info/draft.md", "draft: true", "UNPUBLISHED"],
    ["posts/news/private.md", "public: false", "PRIVATE_POST"],
    ["pages/info/hidden.md", "published: false", "PRIVATE_PAGE"],
    ["posts/news/hidden.md", "date: 2100-01-01\npublished: false", "PRIVATE_SCHEDULE"],
    ["ai_drafts/nested/prompt.md", "title: Topic", ""],
  ]) {
    const target = path.join(dir, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, "---\n" + fields + "\n---\n" + body);
  }
  await createJsonAllMDFiles(dir);
  const cache = name => JSON.parse(fs.readFileSync(path.join(dir, "cache", name), "utf8"));
  assert.deepEqual(cache("allPagesData.json").allPages.map(p => p.slug), ["about"]);
  assert.deepEqual(cache("postsDatas.json").map(p => p.slug), ["one"]);
  assert.equal(cache("allPostsData.json").allPosts[0].relativePath, "news/one.md");
  assert.deepEqual(cache("scheduledPosts.json"), [{ date: "2100-01-01T00:00:00.000Z" }]);
  assert.equal(fs.existsSync(path.join(dir, "cache", "allPostsDraftMode.json")), false);
  assert.equal(cache("prompts.json")[0].parentFolder, "ai_drafts");
});

test("a failed mandatory copy stops subsequent publication", async (t) => {
  const dir = fixture(t);
  let published = false;
  async function build() {
    await executeStep("copy", syncPublicFiles, [path.join(dir, "missing"), path.join(dir, "dest")]);
    published = true;
  }
  await assert.rejects(build(), /Editorial step failed: copy/);
  assert.equal(published, false);
});

test("the editorial calendar keeps distinct UTC instants and does not generate recurring YAML", t => {
  const dir = fixture(t);
  fs.mkdirSync(path.join(dir, "posts"));
  const { futurePosts } = require("../src/lib/prompt-digestion/lib/schedule-post");
  for (const [slug, date, draft] of [
    ["one", "2030-01-07T22:17:00-03:00", false],
    ["two", "2030-01-08T03:17:00-03:00", false],
    ["hidden", "2030-01-07T19:00:00-03:00", true],
  ]) {
    fs.writeFileSync(path.join(dir, "posts", slug + ".md"),
      "---\ndate: '" + date + "'\ndraft: " + draft + "\n---\nArtigo");
  }
  assert.deepEqual(futurePosts(dir, 0), ["2030-01-08T01:17:00.000Z", "2030-01-08T06:17:00.000Z"]);
  assert.deepEqual(futurePosts(dir, Date.parse("2030-01-08T01:17:00Z")), ["2030-01-08T06:17:00.000Z"]);
  assert.throws(() => cron("0 5 * * 1", "gptSchedule"), /aposentada/);
  assert.deepEqual(fs.readdirSync(dir), ["posts"]);
});

test("AMP stories and syndication feeds display editorial content safely", async t => {
  const { generateAmpStories } = require("../src/lib/prompt-digestion/lib/ampStory");
  const { generateRSS } = require("../src/lib/prompt-digestion/lib/rss");
  const writeAtom = require("../src/lib/prompt-digestion/lib/atom");
  const { parse } = require("node-html-parser");
  const title = 'Guia <visual> de "papel" & cor';
  const post = {
    slug: "guia", frontmatter: { title, image: "book.jpg" },
    innerImgs: ["detalhe.jpg"], headings: ["Detalhe <ampliado>"],
    content: "Conteúdo **visível**.\n\n<script>PRIVATE_SCRIPT_TEXT</script>",
    date: "2020-01-01",
  };
  const siteUrl = "https://example.invalid";
  const [story] = await generateAmpStories([], [post], siteUrl, "autor.jpg", "Editora", "logo.jpg");
  const doc = parse(story.ampAssembleContent);
  assert.equal(doc.querySelector("amp-story").getAttribute("title"), title);
  assert.equal(doc.querySelectorAll("amp-story-page").length, 3);
  assert.equal(doc.querySelector(".art amp-img").getAttribute("src"), siteUrl + "/posts/book.jpg");
  assert.equal(doc.querySelector("visual"), null);
  assert.doesNotMatch(story.ampAssembleContent, /PRIVATE_SCRIPT_TEXT/);
  const params = {
    siteUrl, postsDatas: [post], pagesDatas: [], categories: [],
    logos: { cardLogo: "logo.jpg", favicon: "icon.png" }, brandName: "Editora",
    brandEmail: "test@example.invalid", i18n: "pt", siteDescription: "Exemplo",
  };
  const dir = fixture(t);
  await writeAtom(params, dir);
  for (const xml of [await generateRSS(params), fs.readFileSync(path.join(dir, "atom-feed.xml"), "utf8")]) {
    assert.match(xml, /visível/);
    assert.doesNotMatch(xml, /PRIVATE_SCRIPT_TEXT/);
  }
});

test("JSON-LD preserves editorial text inside the script element", () => {
  const schema = { name: "A < B & C", description: "texto </script> final" };
  assert.equal(serializeJsonLd(schema).includes("<"), false);
  assert.deepEqual(JSON.parse(serializeJsonLd(schema)), schema);
});

test("article markup preserves the captions and headers that identify teaching materials", async () => {
  const { default: markdownToHtml } = await import("../src/lib/markdownToHtml.mjs");
  const { parse } = require("node-html-parser");
  const article = parse(await markdownToHtml([
    '<figure><img src="/blog/posts/cartao.png" alt="Contorno do cartão"><figcaption>Medidas em mm</figcaption></figure>',
    '<table><caption>Custo por tiragem</caption><thead><tr><th scope="col">Peças</th></tr></thead><tbody><tr><th scope="row">200</th></tr></tbody></table>',
  ].join("\n\n")));
  assert.equal(article.querySelector("figure figcaption").text, "Medidas em mm");
  assert.equal(article.querySelector("figure img").getAttribute("alt"), "Contorno do cartão");
  assert.equal(article.querySelector("table caption").text, "Custo por tiragem");
  assert.deepEqual(article.querySelectorAll("table th").map(th => th.getAttribute("scope")), ["col", "row"]);
});

test("CMYK legacy workflows require explicit intent and scope credentials to individual steps", () => {
  const workflows = path.join(root, ".github/workflows");
  const sources = fs.readdirSync(workflows).filter(n => n.startsWith("watch-")).map(n =>
    fs.readFileSync(path.join(workflows, n), "utf8")
  );
  assert.equal(sources.length, 4);
  for (const text of sources) {
    const workflow = yaml.load(text);
    assert.deepEqual(workflow.permissions, { contents: "read" });
    assert.doesNotMatch(text, /core\/\.env|write-all|npm install|git push https:\/\/\$/);
    const job = Object.values(workflow.jobs)[0];
    assert.match(job.if, /github\.repository == 'milton-bolonha\/ai-blog'/);
    assert.match(job.if, /github\.ref == 'refs\/heads\/cmyk'/);
    assert.equal(workflow.on.label, undefined);
    if (workflow.on.push) assert.deepEqual(workflow.on.push.branches, ["cmyk"]);
    if (workflow.on.push?.paths.includes("content/settings/autoPost.json")) {
      assert.doesNotMatch(text, /autogpt|chatgpt|secrets\./);
    }
    const steps = job.steps;
    for (const step of steps) {
      if (step.uses) assert.match(step.uses, /@[a-f0-9]{40}$/);
      if (step.uses?.startsWith("actions/checkout")) {
        assert.equal(step.with["persist-credentials"], false);
        assert.equal(step.with.token, undefined);
      }
      const names = Object.keys(step.env || {});
      if (step.run?.includes("npm run autogpt") || step.run?.includes("npm run chatgpt")) {
        assert.match(job.if, /vars\.CMYK_LEGACY_AI == 'true'/);
        assert.match(step.if, /request\.outputs\.ready == 'true'/);
        if (step.run.includes("autogpt")) {
          assert.match(text, /\.newPost == true/);
          assert.match(text, /\.newPost == false/);
          assert.deepEqual(names, ["CHATGPT_API_KEY"]);
        } else {
          assert.ok(workflow.on.workflow_dispatch.inputs.prompt.required);
          assert.deepEqual(names.sort(), ["CHATGPT_API_KEY", "EDITORIAL_PROMPT"]);
        }
      } else if (names.includes("PUBLISH_TOKEN")) {
        assert.match(step.run, /^bash \.github\/scripts\/publish-editorial\.sh /);
        assert.match(step.if, /refs\/heads\/cmyk/);
        assert.deepEqual(step.env, { PUBLISH_TOKEN: "${{ secrets.CMYK_WRITE_TOKEN }}" });
      } else if (step.id === "request" && workflow.on.workflow_dispatch) {
        assert.deepEqual(names, ["PROMPT"]);
      } else {
        assert.deepEqual(names, []);
      }
    }
  }
});

test("legacy update generator confines credentials and honors the update switch", t => {
  const { writeMonthlyUpdateYML, writeUserUpdateYML } = require("../src/lib/build-lib/update");
  const dir = fixture(t);
  writeMonthlyUpdateYML(dir, { automaticUpdates: true });
  writeUserUpdateYML(dir, {});
  const common = yaml.load(fs.readFileSync(path.join(dir, "common-update-core-src.yml"), "utf8"));
  const steps = common.jobs.update.steps;
  assert.equal(common.permissions.contents, "read");
  assert.match(common.jobs.update.if, /default_branch/);
  assert.match(steps.find(step => step.id === "gate").run, /\.update == true/);
  for (const step of steps) {
    if (step.uses?.startsWith("actions/checkout")) {
      assert.equal(step.with["persist-credentials"], false);
      assert.doesNotMatch(step.with.token || "", /secrets\.PAT/);
    }
    if (step.name === "Build with the updated source") assert.equal(step.env, undefined);
  }
  assert.deepEqual(steps.at(-1).env, { PUBLISH_TOKEN: "${{ secrets.PAT }}" });
  writeMonthlyUpdateYML(dir, { automaticUpdates: false });
  assert.equal(fs.existsSync(path.join(dir, "update-core-src-first-monday.yml")), false);
});

test("image generation keeps the credential private with and without debug", () => {
  // Run in a child so the fake HTTP implementation and console capture are isolated.
  const source = `
    const fetchPath = require.resolve("cross-fetch");
    const marker = "TEST_ONLY_PROVIDER_KEY";
    require.cache[fetchPath] = { exports: async (_url, opts) => {
      if (opts.headers.Authorization !== "Bearer " + marker) throw Error("missing auth");
      return {ok: true, json: async () => ({data: [{url: "https://example.invalid/image"}]})};
    }};
    const generate = require("./blog/src/lib/prompt-digestion/lib/process-image");
    (async () => {
      for (const debug of [true, false]) {
        const urls = await generate("TEST_PRIVATE_PROMPT", [], marker, debug);
        if (urls.length !== 1) throw Error("unexpected result");
      }
    })();
  `;
  const result = spawnSync(process.execPath, ["-e", source], { cwd: root, encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  assert.doesNotMatch(result.stdout + result.stderr, /TEST_ONLY_PROVIDER_KEY|TEST_PRIVATE_PROMPT/);
});

test("blog sitemap and robots references remain under the configured path", async t => {
  const dir = fixture(t);
  const maps = require("../src/lib/prompt-digestion/lib/sitemaps");
  const robots = require("../src/lib/prompt-digestion/bin/robots");
  const site = "https://example.invalid/blog";
  const posts = [{ slug: "papel", date: "2020-01-01", frontmatter: { categories: ["Imposição"] }, innerImgs: ["papel?x=a&y=b"] }];
  maps.generateIndexSitemap(dir, site, "");
  maps.generatePostsSitemap(posts, site, "", dir);
  maps.generatePagesSitemap([{ slug: "contato", date: "2020-01-01" }], site, "", dir, posts);
  const pages = fs.readFileSync(path.join(dir, "page-sitemap.xml"), "utf8");
  for (const slug of ["contato", "trilha", "tutoriais", "fundamentos", "imposicao"]) assert.ok(pages.includes(site + "/" + slug + "/</loc>"));
  const index = fs.readFileSync(path.join(dir, "sitemaps.xml"), "utf8");
  const post = fs.readFileSync(path.join(dir, "post-sitemap.xml"), "utf8");
  assert.ok(index.includes('href="' + site + '/template.xsl"'));
  assert.ok(post.includes(site + "/papel/</loc>"));
  assert.ok(post.includes("/blog/posts/papel?x=a&amp;y=b</image:loc>"));
  assert.ok((await robots(posts, { allPages: [] }, site)).includes("Sitemap: " + site + "/sitemaps.xml"));
});

test("editorial scraper keeps browser defaults and closes every session after failures", async t => {
  const { default: puppeteer } = require("puppeteer");
  const scrape = require("../src/lib/prompt-digestion/lib/web-scraping");
  const outcomes = [new Error("temporary navigation failure"), "body", "https://article.invalid/", "article"];
  const calls = [];
  const closed = [];
  t.mock.method(puppeteer, "launch", async options => {
    assert.deepEqual(options, { headless: true });
    const result = outcomes.shift();
    return {
      newPage: async () => ({
        goto: async (url, navigation) => {
          calls.push([url, navigation.waitUntil]);
          if (result instanceof Error) throw result;
        },
        evaluate: async () => result,
      }),
      close: async () => closed.push(result),
    };
  });
  const errors = t.mock.method(console, "error", () => {});
  const direct = ["https://missing.invalid", "https://direct.invalid"];
  assert.deepEqual(await scrape(direct, false), { content: "body", scrapeLink: direct });
  assert.deepEqual(await scrape([{ linkUrl: "https://home.invalid" }], true), {
    content: "article", scrapeLink: ["https://article.invalid/"],
  });
  assert.deepEqual(calls.map(call => call[1]), ["networkidle0", "networkidle0", "domcontentloaded", "networkidle0"]);
  assert.equal(closed.length, 4);
  assert.deepEqual(errors.mock.calls.map(call => call.arguments), [["Falha na coleta de uma fonte editorial."]]);
});
