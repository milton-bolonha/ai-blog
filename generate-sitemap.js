const fs = require("node:fs");
const path = require("node:path");
const { siteUrl } = require("./landing-page/content/settings/general.json");

const landing = path.join(__dirname, "landing-page");
const excluded = new Set(["/404", "/500", "/index-antiga"]);

function getPublishedPaths(manifest, output) {
  // Next lists the concrete static paths (including SSG expansions) in the export.
  const routes = Object.keys(manifest).filter(route =>
    route.startsWith("/") && !route.startsWith("/_") && !route.includes("[")
  );
  const paths = new Set();
  for (const route of routes) {
    if (excluded.has(route)) continue;
    const file = path.join(output, route, "index.html");
    if (fs.existsSync(file)) paths.add(route);
  }
  if (fs.existsSync(path.join(output, "blog", "index.html"))) paths.add("/blog");
  return [...paths].sort();
}

function writeSitemap() {
  const output = path.join(landing, "out");
  const read = name => JSON.parse(fs.readFileSync(path.join(landing, ".next", name), "utf8"));
  const routes = getPublishedPaths({
    ...read("server/pages-manifest.json"),
    ...read("prerender-manifest.json").routes,
  }, output);
  if (!routes.includes("/")) throw new Error("Export sem página inicial.");
  const entries = routes.map(route => {
    const url = new URL(route.endsWith("/") ? route : route + "/", siteUrl).href;
    return `  <url><loc>${url.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</loc></url>`;
  });
  fs.writeFileSync(path.join(output, "sitemap.xml"),
    ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', ...entries, '</urlset>', ''].join('\n'));
}
if (require.main === module) writeSitemap();
module.exports = { getPublishedPaths };