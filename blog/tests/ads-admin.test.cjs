const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const vm = require("node:vm");
const yaml = require("js-yaml");
const decap = require("../src/lib/prompt-digestion/bin/decap");
const { syncPublicFiles } = require("../src/lib/prompt-digestion/lib/syncPublic");
const { siteUrl } = require("../../content/settings/business.json");

const root = path.resolve(__dirname, "../..");
const id = "b2f35d75-e32e-450a-bb24-481ebc703cc1";
const auth = "Bearer " + "a".repeat(32);
const url = siteUrl + "/.netlify/functions/ads-post?id=" + id;
const headers = { authorization: auth, "x-ads-post": "1", origin: siteUrl };

test("GitHub OAuth opcional exige destino explícito e separa o botão que depende do Identity", () => {
  const render = repo => yaml.load(decap("legado", siteUrl + "/blog", "cloud", "key", "/logo.svg", "", "", repo));
  const config = render("escola/edicao");
  assert.deepEqual(config.backend, { name: "github", branch: "cmyk", repo: "escola/edicao",
    site_domain: new URL(siteUrl).hostname });
  const settings = config.collections.find(c => c.name === "settings");
  assert.equal(settings.files.find(c => c.name === "adsPost").fields[0].widget, "hidden");
  for (const bad of ["escola", "org/projeto.git", "org/projeto\n  branch: master", "https://github.com/org/repo"]) {
    assert.throws(() => render(bad), /DECAP_GITHUB_REPO/);
  }
});

test("a cópia pública do Decap inclui Identity apenas no Gateway e mantém o widget de pautas", async t => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), "cmyk-admin-"));
  t.after(() => fs.rmSync(temp, { recursive: true, force: true }));
  const source = path.join(temp, "source");
  const target = path.join(temp, "public");
  const admin = path.join(source, "admin");
  fs.mkdirSync(admin, { recursive: true });
  const original = fs.readFileSync(path.join(root, "content/public/admin/index.html"), "utf8");
  fs.writeFileSync(path.join(admin, "index.html"), original);
  async function exportPage(repo) {
    fs.writeFileSync(path.join(admin, "config.yml"), decap("", siteUrl, "", "", "/logo.svg", "", "", repo));
    await syncPublicFiles(source, target);
    return fs.readFileSync(path.join(target, "admin/index.html"), "utf8");
  }
  const github = await exportPage("escola/edicao");
  assert.doesNotMatch(github, /identity\.netlify\.com/);
  assert.match(github, /ads-post\.js/);
  assert.match(original, /identity\.netlify\.com/);
  assert.equal(await exportPage(""), original);
});

test("Decap conserva os valores textuais no YAML e usa a biblioteca local sem credenciais públicas completas", () => {
  const render = (cloud, key) => yaml.load(decap("", siteUrl, cloud, key, "/logo #1.svg", 'versão "A"', "", ""));
  const config = render("cloud", "012345678901234");
  assert.deepEqual(config.media_library, { name: "cloudinary", config: { cloud_name: "cloud", api_key: "012345678901234" } });
  assert.equal(config.logo_url, "/logo #1.svg");
  for (const [cloud, key] of [["", ""], ["", "key"], ["cloud", undefined]]) {
    const local = render(cloud, key);
    assert.equal(local.media_library, undefined);
    assert.equal(local.media_folder, "content/public/posts");
    assert.equal(local.public_folder, "/blog/posts");
  }
});

test("Decap gera os campos editoriais e mantém os arquivos de configuração acessíveis", () => {
  const config = yaml.load(decap("ai-blog", siteUrl, "cloud", "key", "/logo.svg", "", "", ""));
  assert.deepEqual(config.backend, { name: "git-gateway", branch: "cmyk" });
  assert.equal(config.backend.branch, "cmyk");
  const collection = name => config.collections.find(c => c.name === name);
  const post = Object.fromEntries(collection("post").fields.map(field => [field.name, field]));
  assert.ok(post.tags && !post.tag && post.authorType);
  assert.equal(post.draft.default, true);
  for (const field of [post.adsRequest, post.adsMarket, post.adsLanguage]) {
    assert.equal(field.widget, "hidden");
    assert.equal(field.required, false);
    assert.equal(field.default, undefined);
  }
  assert.equal(post.faq.min, 1);
  assert.equal(post.date.format, "YYYY-MM-DDTHH:mm:ssZ");
  const settings = collection("settings").files;
  const google = settings.find(file => file.name === "integrations").fields.find(field => field.name === "googleIntegration");
  for (const [name, valid, invalid] of [["gaID", "G-A12B34C56D", "G-XXXXXXXXXX"], ["gtmID", "GTM-A12B34C", "GTM-X"]]) {
    const pattern = new RegExp(google.fields.find(field => field.name === name).pattern[0]);
    assert.ok(pattern.test(valid) && pattern.test("") && !pattern.test(invalid));
  }
  const companies = settings.find(file => file.name === "competitors");
  assert.equal(companies.file, "content/settings/competitors.json");
  assert.equal(companies.fields[0].widget, "list");
  for (const file of settings) assert.ok(fs.existsSync(path.join(root, file.file)), file.file);
  const ads = settings.find(s => s.name === "adsPost");
  assert.equal(ads.fields[0].widget, "adsPost");
  const fields = Object.fromEntries(ads.fields.map(field => [field.name, field]));
  assert.equal(fields.market.widget, "select");
  assert.equal(fields.market.default, "BR");
  assert.equal(fields.market.options.find(o => o.value === "BR").label, "Brasil (BR)");
  assert.equal(fields.market.options.find(o => o.value === "PT").label, "Portugal (PT)");
  assert.equal(fields.language.default, "pt-BR");
  assert.ok(new RegExp(fields.language.pattern[0]).test("es-MX"));
  assert.deepEqual(fields.frequency.options.map(o => o.value), ["daily", "weekly", "interval"]);
  assert.equal(fields.intervalDays.min, 1);
  assert.equal(fields.intervalDays.max, 365);
  assert.equal(fields.intervalStart.format, "YYYY-MM-DD");
  assert.equal(fields.intervalStart.time_format, false);
  assert.equal(fields.autoPublish.default, false);
  assert.match(fields.autoPublish.hint, /CMYK_ADS_AUTO_PUBLISH=true/);
  assert.equal(fields.maxDaily.max, 20);
  assert.equal(fields.maxMonthly.max, 200);
  assert.equal(fields.themes.max, 50);
  const queue = collection("adsPautas");
  assert.equal(queue.identifier_field, "requestId");
  for (const field of ["requestId", "mode", "title", "theme", "generateAt", "publishAt", "state", "requiredTerms", "excludedTerms", "sourcesDisabled"]) {
    assert.ok(queue.fields.some(f => f.name === field), field);
  }
  const sources = ads.fields.find(f => f.name === "sources");
  const values = require("../../content/settings/adsPost.json");
  assert.ok(Object.keys(values).every(key => key in fields));
  assert.deepEqual(sources.fields.map(f => f.name).sort(), Object.keys(values.sources).sort());
});

test("um clique sem título envia um só pedido e retoma o acompanhamento após recarregar", async () => {
  const widgets = {};
  const memory = new Map();
  const requests = [];
  const script = fs.readFileSync(path.join(root, "content/public/admin/ads-post.js"), "utf8");
  vm.runInNewContext(script, {
    window: {
      CMS: { registerWidget: (name, widget) => { widgets[name] = widget; } },
      netlifyIdentity: { currentUser: () => ({ jwt: async () => auth.slice(7) }) },
      createClass: component => component,
      h: (tag, props, ...children) => ({ tag, props, children }),
    },
    crypto: { randomUUID: () => id },
    sessionStorage: { getItem: key => memory.get(key), setItem: (k, v) => memory.set(k, v), removeItem: k => memory.delete(k) },
    AbortController, encodeURIComponent, setTimeout: () => 1, clearTimeout: () => {},
    fetch: async (url, options) => {
      requests.push([url, options.method]);
      return Response.json(options.method === "POST" ? { state: "queued" } : { state: "draft", slug: "prova" });
    },
  });
  const instance = () => {
    const widget = { ...widgets.adsPost, setState(data) { Object.assign(this.state, data); } };
    widget.state = widget.getInitialState();
    widget.check = widget.check.bind(widget);
    return widget;
  };
  const first = instance();
  await Promise.all([first.check(), first.check()]);
  assert.equal(first.state.busy, true);
  first.componentWillUnmount();
  const second = instance();
  second.componentDidMount();
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(requests.map(([, method]) => method), ["POST", "GET"]);
  assert.equal(requests[0][0], "/.netlify/functions/ads-post?id=" + id);
  assert.equal(requests[1][0], requests[0][0]);
  assert.equal(second.state.slug, "prova");
  assert.equal(second.state.busy, false);
  assert.equal(memory.size, 0);
});

test("a Function exige origem, autorização verificada e role editorial, sem despachar antes disso", async t => {
  const { default: handle } = await import("../../netlify/functions/ads-post.mjs");
  const fetch = t.mock.method(global, "fetch", async () => Response.json({ id: "user", user_metadata: { roles: ["admin"] } }));
  const post = (overrides = {}, endpoint = url) => handle(new Request(endpoint, { method: "POST", headers: { ...headers, ...overrides } }));
  assert.equal((await post({ origin: "https://example.invalid" })).status, 403);
  assert.equal((await post({ authorization: "" })).status, 401);
  assert.equal((await post({}, url + "&ref=other")).status, 400);
  assert.equal((await post({ "x-ads-post": "" })).status, 403);
  assert.equal(fetch.mock.calls.length, 0);
  assert.equal((await post()).status, 403);
  assert.equal(fetch.mock.calls.length, 1);
  assert.equal(fetch.mock.calls[0].arguments[0], siteUrl + "/.netlify/identity/user");
});

test("a Function correlaciona o pedido com o job de rascunho e impede reenvio conhecido", async t => {
  const { default: handle } = await import("../../netlify/functions/ads-post.mjs");
  const previous = process.env.ADS_GITHUB_TOKEN;
  t.after(() => {
    if (previous === undefined) delete process.env.ADS_GITHUB_TOKEN;
    else process.env.ADS_GITHUB_TOKEN = previous;
  });
  process.env.ADS_GITHUB_TOKEN = "simulated";
  let run;
  let submitted = 0;
  let jobName = "Rascunho · adesivo-vitrine";
  t.mock.method(global, "fetch", async (destination, opts) => {
    if (destination.startsWith(siteUrl + "/")) {
      assert.equal(opts.headers.authorization, auth);
      return Response.json({ id: "user", app_metadata: { roles: ["editor"] } });
    }
    assert.equal(opts.headers.authorization, "Bearer simulated");
    if (destination.endsWith("/dispatches")) {
      submitted++;
      assert.deepEqual(JSON.parse(opts.body), { ref: "master", inputs: { request_id: id } });
      run = { id: 12, display_title: "Ads Post · " + id, status: "completed", conclusion: "success" };
      return Response.json({ workflow_run_id: 12 });
    }
    if (destination.endsWith("/runs/12/jobs")) return Response.json({ jobs: [{ name: jobName, conclusion: "success" }] });
    return Response.json({ workflow_runs: run ? [run] : [] });
  });
  const post = () => handle(new Request(url, { method: "POST", headers }));
  const first = await post();
  assert.equal(first.status, 202);
  assert.equal(first.headers.get("cache-control"), "no-store");
  assert.equal((await (await post()).json()).slug, "adesivo-vitrine");
  assert.equal(submitted, 1);
  jobName = "Rascunho · ../../outra-pagina";
  assert.equal((await (await handle(new Request(url, { headers }))).json()).state, "empty");
});
