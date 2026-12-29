const fs = require("node:fs");
const parseFrontmatter = require("../../parse-frontmatter.mjs").default;
const generate = require("./generate-content");

async function processDraft(folder, filePath, settings, autoSettings, authors, apiKey, debug) {
  const { data, content } = parseFrontmatter(fs.readFileSync(filePath, "utf8"));
  return generate(folder, { frontmatter: data, content }, settings, autoSettings, authors, apiKey, false, debug);
}

module.exports = processDraft;
