const fs = require("node:fs");
const path = require("node:path");

// Older deployments linked these files under /helpers. The current blog owns their contents.
const aliases = [
  "ads.txt", "atom-feed.xml", "feed-sitemap.xml", "human.txt", "page-sitemap.xml",
  "post-sitemap.xml", "robots.txt", "rss-feed.xml", "security.txt", "sitemaps.xml", "template.xsl",
];

function refreshBlogAliases(output) {
  const helpers = path.join(output, "helpers");
  if (!fs.existsSync(helpers)) return;
  const root = fs.realpathSync(output);
  if (fs.realpathSync(helpers) !== path.join(root, "helpers")) throw new Error("Diretório de aliases inválido.");
  const blog = path.join(root, "blog");
  if (fs.existsSync(blog) && fs.realpathSync(blog) !== blog) throw new Error("Diretório de blog inválido.");
  for (const name of aliases) {
    const source = path.join(blog, name);
    const alias = path.join(helpers, name);
    if (fs.lstatSync(alias, { throwIfNoEntry: false })?.isSymbolicLink()) throw new Error("Alias inválido.");
    const entry = fs.lstatSync(source, { throwIfNoEntry: false });
    if (entry && !entry.isFile()) throw new Error("A origem do alias deve ser um arquivo.");
    if (entry) fs.copyFileSync(source, alias);
    else fs.rmSync(alias, { force: true });
  }
}

if (require.main === module) refreshBlogAliases(path.resolve(__dirname, "../../landing-page/out"));
module.exports = { refreshBlogAliases };
