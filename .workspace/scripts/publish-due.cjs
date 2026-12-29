// Monitor exclusivo do deploy CMYK. A rotina de geração de pautas nunca recebe o hook.
const { createHash } = require("node:crypto");
const { appendFileSync } = require("node:fs");
const { join } = require("node:path");
const { setTimeout: wait } = require("node:timers/promises");
const { parse } = require("node-html-parser");
const { readMDFiles } = require("../../blog/src/lib/read-editorial-files.mjs");

const windowMs = 72 * 60 * 60 * 1000;
const normalized = value => value?.replace(/\s+/g, " ").trim();

function duePosts(posts, now) {
  const due = [];
  for (const { slug, frontmatter: meta, date, draftMode } of posts) {
    const age = now - Date.parse(date);
    if (draftMode || meta.draft !== false || meta.public === false || meta.published === false ||
        !Number.isFinite(age) || age < 0 || age > windowMs) continue;
    if (!/^[\p{L}\p{N}_-]+$/u.test(slug) || !normalized(meta.title)) throw new Error("Artigo inválido.");
    due.push({ slug, title: normalized(meta.title), date });
  }
  return due.sort((a, b) => a.slug.localeCompare(b.slug));
}

async function needsBuild(posts, origin, fetchImpl, verifyPages) {
  const get = async path => {
    const response = await fetchImpl(origin + path, { redirect: "error", cache: "no-store", signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error("Site indisponível.");
    return response.text();
  };
  const sitemap = await get("/blog/post-sitemap.xml");
  if (!/<urlset[\s>]/.test(sitemap) || !sitemap.includes("</urlset>")) throw new Error("Mapa inválido.");
  const urls = new Set([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1].trim()));
  for (const post of posts) {
    const path = "/blog/" + encodeURIComponent(post.slug) + "/";
    if (!urls.has(origin + path)) return true;
    if (!verifyPages) continue;
    const page = parse(await get(path));
    if (page.querySelector('link[rel="canonical"]')?.getAttribute("href") !== origin + path ||
        normalized(page.querySelector("main h1")?.text) !== post.title) return true;
  }
  return false;
}

async function checkDue({ config, siteUrl, posts, now = Date.now(), fetchImpl = fetch, hook, expected, sleep = wait }) {
  if (config.enabled !== true || config.publishEnabled !== true) return "desligado";
  const due = duePosts(posts, now);
  if (!due.length) return "sem-pendencias";
  const origin = new URL(siteUrl);
  if (origin.origin !== siteUrl || origin.protocol !== "https:") throw new Error("Origem inválida.");
  const fingerprint = createHash("sha256").update(JSON.stringify([siteUrl, due])).digest("hex");
  if (expected && expected !== fingerprint) throw new Error("O lote mudou durante a conferência.");
  const pending = await needsBuild(due, siteUrl, fetchImpl, true);
  if (!pending) return "confirmado";
  if (!expected) return fingerprint;

  if (!/^https:\/\/api\.netlify\.com\/build_hooks\/[a-zA-Z0-9_-]+$/.test(hook)) {
    throw new Error("Confira o Build Hook.");
  }
  const response = await fetchImpl(hook + "?trigger_branch=cmyk", {
    method: "POST", redirect: "error", body: "{}", signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error("Build recusado.");
  for (let i = 0; i < 5; i++) {
    await sleep(60000);
    if (!await needsBuild(due, siteUrl, fetchImpl, true)) return "confirmado";
  }
  throw new Error("Confira a publicação na Netlify.");
}

async function main() {
  const env = process.env;
  if (env.GITHUB_ACTIONS !== "true" || env.GITHUB_REF !== "refs/heads/master" ||
      env.CMYK_PUBLISH_DUE !== "true" || !["schedule", "workflow_dispatch"].includes(env.GITHUB_EVENT_NAME)) return;
  const result = await checkDue({
    config: require("../../content/settings/adsPost.json"),
    siteUrl: require("../../content/settings/business.json").siteUrl,
    posts: readMDFiles(join(__dirname, "../../content/posts"), "post"),
    expected: env.EXPECTED_DUE, hook: env.CMYK_BUILD_HOOK,
  });
  if (/^[a-f0-9]{64}$/.test(result)) appendFileSync(env.GITHUB_OUTPUT, "batch=" + result + "\n");
  else console.log("Publicação CMYK · " + result);
}

if (require.main === module) main().catch(() => {
  console.error("Não foi possível confirmar os artigos. Confira o deploy antes de tentar novamente.");
  process.exitCode = 1;
});

module.exports = { checkDue };
