const fs = require("node:fs");
const path = require("node:path");

// Apenas títulos e slugs das histórias que chegaram à pasta pública deste build.
function socialIndex(folder) {
  const articles = [];
  for (const file of fs.readdirSync(folder, { withFileTypes: true })) {
    if (!file.isFile() || !file.name.endsWith(".stories.json")) continue;
    const story = JSON.parse(fs.readFileSync(path.join(folder, file.name), "utf8"));
    const title = story.pages?.[0]?.title;
    if (story.slug + ".stories.json" !== file.name || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(story.slug) ||
        typeof title !== "string" || !title.trim()) {
      throw new Error("Revise a história " + file.name);
    }
    articles.push({ slug: story.slug, title });
  }
  return articles.sort((a, b) => a.title.localeCompare(b.title, "pt-BR"));
}
module.exports = { socialIndex };
