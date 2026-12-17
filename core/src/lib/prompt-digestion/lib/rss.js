const fs = require("node:fs");
const path = require("node:path");
const { createEditorialFeed } = require("./feed");

function generateRSS(params) {
  return createEditorialFeed(params).rss2();
}

function writeRSS(params, publicSourceFolder) {
  fs.writeFileSync(path.join(publicSourceFolder, "rss-feed.xml"), generateRSS(params));
}

module.exports = { generateRSS, writeRSS };
