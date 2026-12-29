const path = require("node:path");
const { readMDFiles } = require("../../read-editorial-files.mjs");

// Cada registro conserva seu instante e seu ano. O relógio de publicação é publish-due.yml.
function futurePosts(contentFolder, now = Date.now()) {
  const entries = [];
  for (const post of readMDFiles(path.join(contentFolder, "posts"), "post")) {
    const date = new Date(post.date);
    if (!post.draftMode && date.getTime() > now) entries.push(date.toISOString());
  }
  return entries.sort();
}

module.exports = { futurePosts };
