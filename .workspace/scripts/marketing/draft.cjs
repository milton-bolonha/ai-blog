const path = require("node:path");
const fs = require("node:fs");
const { randomUUID } = require("node:crypto");
const { check, settings } = require("./common.cjs");
const { directory, save } = require("../editorial-output.cjs");
const { writeArticle } = require("../../../blog/src/lib/ads-post/index.cjs");
const host = require("../../../blog/src/lib/ads-post/host.cjs");
const { online } = require("../../../blog/src/lib/ads-post/writers.cjs");
const { validateSettings } = require("../../../blog/src/lib/ads-post/settings.cjs");
const { validateProfile } = require("../../../blog/src/lib/ads-post/check.cjs");
const { enabledSources } = require("../../../blog/src/lib/ads-post/source-catalog.cjs");
const { ledger } = require("../../../blog/src/lib/ads-post/usage.cjs");
const { localEnvironment } = require("../../../blog/src/lib/ads-post/cli.cjs");
const { duplicate } = require("../../../blog/src/lib/ads-post/selection.cjs");

async function createDraft({ id, seo, inventory, folder, now, notify, engine, usage = ledger(), onReady }) {
  validateSettings(settings);
  validateProfile(settings);
  check(settings.manualEnabled && enabledSources(settings).includes("searchConsole"),
    "Ative a geração manual e Search Console nas fontes editoriais.");
  const idea = seo?.ideas.find(item => item.id === id && item.action === "criar");
  check(idea && !duplicate(idea.title, inventory), "Pauta indisponível ou já coberta. Confira os IDs com ação criar.");
  const { market, language } = settings;
  const { brandName, brandKeywords, brandDescription } = host.business;
  const { title, format } = idea;
  const slug = host.slugify(title);
  const destination = directory(folder, "rascunhos");
  const output = path.join(destination, slug);
  check(!fs.existsSync(output), "Já há um rascunho local desta pauta. Revise a pasta rascunhos.");
  const writer = engine || online(localEnvironment(), fetch, host.ai, settings);
  const winner = { title, slug, format, interest: idea.query,
    promise: "Resolver a dúvida com um exemplo verificável e critérios para conferir o resultado." };
  const report = { request: {}, winner, market, language, publish: false, calls: { writing: 0, analysis: 0 } };
  fs.mkdirSync(output, { mode: 0o700 });
  try {
    usage.reserve(randomUUID(), settings, now, true);
    const result = await writeArticle({ engine: writer, notify, now, inventory, report,
      business: { brandName, brandDescription, brandKeywords, market, language } });
    fs.writeFileSync(path.join(output, slug + ".jpg"), result.cover.buffer, { flag: "wx", mode: 0o600 });
    save(output, slug + ".md", result.markdown);
    save(output, "origem.json", { source: "Search Console", id, idea, createdAt: now.toISOString() });
    onReady?.(result);
    return output;
  } catch (error) {
    if (!fs.readdirSync(output).length) fs.rmdirSync(output);
    throw error;
  }
}

module.exports = { createDraft };
