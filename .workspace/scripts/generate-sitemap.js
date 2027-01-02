const fs = require("node:fs");
const path = require("node:path");
const { siteUrl } = require("../../content/settings/business.json");
const workshopSlugs = require("../../blog/src/workshop/sitemap-slugs.cjs");
const { directory, indexableCityIds } = require("../../landing-page/src/lib/city-directory.cjs");

const landing = path.join(__dirname, "../../landing-page");
const excluded = new Set(["/404", "/500", "/index-antiga", "/contatos", "/posts/design-arte-finalista"]);
const workshops = new Set(workshopSlugs.map(slug => "/blog/" + slug + "/"));

function publishedBlogPaths(output) {
  const blog = path.join(output, "blog");
  if (!fs.existsSync(path.join(blog, "index.html"))) return [];
  const paths = new Set(["/blog"]);
  const origin = new URL(siteUrl).origin;
  for (const file of ["post-sitemap.xml", "page-sitemap.xml"]) {
    const sitemap = path.join(blog, file);
    if (!fs.existsSync(sitemap)) continue;
    for (const [, loc] of fs.readFileSync(sitemap, "utf8").matchAll(/<loc>([^<]+)<\/loc>/g)) {
      const url = URL.parse(loc.trim());
      if (url?.origin !== origin || url.search || url.hash) continue;
      if (/^\/blog\/workshop(?:\/|$)/.test(url.pathname)) {
        if (file !== "page-sitemap.xml" || !workshops.has(url.pathname) || loc.trim() !== origin + url.pathname) continue;
      } else {
        const match = /^\/blog\/([^/]+)\/?$/.exec(url.pathname);
        if (!match || ["404", "500", "draft", "admin"].includes(match[1])) continue;
      }
      const route = url.pathname.replace(/\/$/, "");
      if (fs.existsSync(path.join(output, route, "index.html"))) paths.add(route);
    }
  }
  return paths;
}

function getPublishedPaths(manifest, output) {
  // Next lists the concrete static paths (including SSG expansions) in the export.
  const routes = Object.keys(manifest).filter(route =>
    route.startsWith("/") && !route.startsWith("/_") && !route.includes("[") && !/^\/blog(?:\/|$)/.test(route)
  );
  const paths = new Set();
  const indexedCities = new Set([...indexableCityIds(directory.cities)].map(id => "/cities/" + id));
  for (const route of routes) {
    if (excluded.has(route) || route.startsWith("/games/") || /^\/(?:dashboard|login|_crm)(?:\/|$)/.test(route)) continue;
    if (route.startsWith("/cities/") && !indexedCities.has(route)) continue;
    const file = path.join(output, route, "index.html");
    if (fs.existsSync(file)) paths.add(route);
  }
  for (const route of publishedBlogPaths(output)) paths.add(route);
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
