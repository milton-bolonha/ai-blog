// Única fronteira com o projeto. A pré-checagem da agenda roda antes do npm ci.
const path = require("node:path");
const root = path.resolve(__dirname, "../../../..");
const content = path.join(root, "content");
const config = name => require(path.join(content, "settings", name + ".json"));

module.exports = {
  root, content,
  envFile: path.join(root, "blog", ".env.local"),
  region: require("../post-region.cjs"),
  get settings() { return config("adsPost"); },
  get business() { return config("business"); },
  get ai() { return config("ai"); },
  get slugify() { return require("../prompt-digestion/utils/slugify"); },
  readEditorialFiles: (directory, type) => require("../read-editorial-files.mjs").readMDFiles(directory, type),
  markdownToHtml: text => require("../markdownToHtml.mjs").renderEditorialHtml(text),
};
