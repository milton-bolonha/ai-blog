const fs = require("node:fs");
const path = require("node:path");
const { createEditorialFeed } = require("./feed");

function generateAtom(params) {
  return createEditorialFeed(params).atom1();
}

function writeAtom(params, publicSourceFolder) {
  fs.writeFileSync(path.join(publicSourceFolder, "atom-feed.xml"), generateAtom(params));
}

module.exports = writeAtom;
