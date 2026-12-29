const fs = require("node:fs");
const path = require("node:path");
const processDraft = require("./lib/process-draft");
const generate = require("./lib/generate-content");

async function processPrompts(folder, drafts, settings, autoSettings, authors, apiKey, automatic, debug) {
  if (automatic && drafts === null) {
    return generate(folder, { frontmatter: {}, content: "" }, settings, autoSettings, authors, apiKey, true, debug);
  }

  const requested = process.env.EDITORIAL_PROMPT || process.argv[2];
  if (!fs.existsSync(drafts)) {
    if (requested) throw new Error("Pauta inexistente.");
    console.log("Nenhuma pauta cadastrada.");
    return;
  }
  const files = fs.readdirSync(drafts, { withFileTypes: true })
    .filter(entry => entry.isFile() && entry.name.endsWith(".md"))
    .map(entry => entry.name);
  if (!requested && files.length > 1) {
    throw new Error("Indique uma pauta por vez em EDITORIAL_PROMPT.");
  }
  const name = requested || files[0];
  if (!name) return;
  if (!files.includes(name)) throw new Error("Pauta inexistente.");
  await processDraft(folder, path.join(drafts, name), settings, autoSettings, authors, apiKey, debug);
}

module.exports = processPrompts;
