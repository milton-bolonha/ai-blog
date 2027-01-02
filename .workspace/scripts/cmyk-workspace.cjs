const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

const repo = path.resolve(__dirname, "../..");
const next = require.resolve("next/dist/bin/next");
const blogWorkspace = "blog";
function normalizeTarget(target) {
  return target === "core" ? blogWorkspace : target;
}
const workspaces = [blogWorkspace, "landing-page"];
const env = { ...process.env, NEXT_TELEMETRY_DISABLED: "1" };

// Copy only sources. Keep previous exports, third-party bundles, local credentials
// and unrelated public files out of the application Next is going to compile.
const landingPublic = "landing-page/public";
const publicInputs = fs.readdirSync(path.join(repo, landingPublic)).filter(name =>
  /^(?:3d-mark[\w-]*|bg-[\w-]+|box-\d+|obj-\d+|logo(?:-mobile)?|mark|favicon(?:-16x16)?)\.(?:png|jpg|ico|svg)$/.test(name) ||
  ["images", "img", "games", "locales", "__forms.html", "modules", "home.json"].includes(name));
const sources = [
  "package.json", ".workspace/scripts",
  "content/posts", "content/pages", "content/settings", "content/styles", "content/ai_authors", "content/measurement",
  "content/trilha-arte-final.json", "content/public/brandimages", "content/public/posts",
  "content/public/admin/index.html", "content/public/admin/ads-post.js", "content/public/template.xsl",
  ...["src", "package.json", "jsconfig.json", "next.config.js", "sync.js"].map(file => "blog/" + file),
  "landing-page/assets/type", "landing-page/src", "landing-page/package.json", "landing-page/content",
  "landing-page/next.config.js", "landing-page/tsconfig.json", "landing-page/postcss.config.js", "landing-page/tailwind.config.js",
  ...publicInputs.map(name => landingPublic + "/" + name),
];

function destinations(name) {
  return [name];
}

function sourceFiles(relative) {
  // Legacy game source trees and working copies are not public runtime assets.
  if (relative.startsWith("landing-page/public/games/") &&
      (relative === "landing-page/public/games/react" || /\/(?:backup[^/]*\.html|[^/]*\.md)$/i.test(relative))) return [];
  const stat = fs.lstatSync(path.join(repo, relative));
  if (stat.isSymbolicLink()) throw new Error("Atalho inesperado nas fontes: " + relative);
  if (stat.isFile()) return [relative];
  return fs.readdirSync(path.join(repo, relative)).flatMap(name => {
    if (name.startsWith(".") || name === "novo-estilo") return [];
    return sourceFiles(relative + "/" + name);
  });
}

function copyFile(target, relative) {
  for (const destination of destinations(relative)) {
    const file = path.join(target, destination);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.copyFileSync(path.join(repo, relative), file);
  }
}

function cleanWorkspace(mode) {
  if (!["cmyk", "cmyk-dev", "cmyk-blog", "cmyk-stories"].includes(mode)) throw new Error("Ambiente inválido");
  const build = path.join(repo, ".build");
  const base = path.join(build, mode);
  if (!fs.existsSync(build)) return base;
  if (fs.realpathSync(build) !== path.join(fs.realpathSync(repo), ".build")) throw new Error("Destino de build inválido");
  if (!fs.existsSync(base)) return base;

  const marker = path.join(base, ".cmyk-workspace");
  if (fs.realpathSync(base) !== path.join(fs.realpathSync(build), mode) ||
      !fs.lstatSync(base).isDirectory() || !fs.lstatSync(marker, { throwIfNoEntry: false })?.isFile() ||
      fs.readFileSync(marker, "utf8") !== mode) {
    throw new Error("Área de build não reconhecida: " + base);
  }
  const links = [];
  for (const workspace of [...workspaces, "core"]) {
    const folder = path.join(base, workspace);
    if (fs.lstatSync(folder, { throwIfNoEntry: false })?.isSymbolicLink()) {
      throw new Error("Pasta de trabalho inválida");
    }
    const link = path.join(folder, "node_modules");
    if (!fs.lstatSync(link, { throwIfNoEntry: false })?.isSymbolicLink()) continue;
    // readlink works even if a previous npm install removed the target.
    const target = path.resolve(folder, fs.readlinkSync(link));
    if (target !== path.join(repo, workspace, "node_modules")) {
      throw new Error("Destino de dependências inesperado");
    }
    links.push(link);
  }
  for (const link of links) fs.unlinkSync(link);
  fs.rmSync(base, { recursive: true, maxRetries: 3 });
  return base;
}

// Derive URLs only inside this disposable copy. CMS settings remain the source.
function renderSiteFiles(base) {
  const load = name => JSON.parse(fs.readFileSync(path.join(repo, name), "utf8"));
  const { siteUrl } = load("content/settings/business.json");
  if (siteUrl !== new URL(siteUrl).origin || !siteUrl.startsWith("https://")) {
    throw new Error("Use a origem HTTPS sem barra em content/settings/business.json.");
  }
  for (const file of ["content/settings/general.json", "landing-page/content/settings/general.json", "landing-page/content/settings/seo.json"]) {
    const settings = load(file);
    settings.siteUrl = file.startsWith("content/") ? siteUrl + "/blog" : siteUrl;
    if (settings.organization) settings.organization.url = siteUrl;
    fs.writeFileSync(path.join(base, file), JSON.stringify(settings, null, 2));
  }
  fs.writeFileSync(path.join(base, "landing-page/public/robots.txt"),
    "User-agent: *\nAllow: /\nDisallow: /blog/admin/\nDisallow: /blog/draft/\nSitemap: " + siteUrl + "/sitemap.xml\nSitemap: " + siteUrl + "/blog/sitemaps.xml\n");
}
// Somente a cópia de desenvolvimento recebe a prévia. O build usa o CRM autenticado.
function installLocalDashboard() {
  const base = path.join(repo, ".build", "cmyk-dev");
  const pages = path.join(base, "landing-page", "src", "pages");
  if (fs.realpathSync(pages) !== path.join(fs.realpathSync(repo), path.relative(repo, pages)) ||
      fs.readFileSync(path.join(base, ".cmyk-workspace"), "utf8") !== "cmyk-dev") {
    throw new Error("Área de desenvolvimento não reconhecida.");
  }
  const folder = path.join(pages, "dashboard");
  const page = path.join(folder, "[[...parts]].tsx");
  fs.mkdirSync(folder, { recursive: true });
  if (!fs.lstatSync(folder).isDirectory() || fs.lstatSync(page, { throwIfNoEntry: false })?.isSymbolicLink()) {
    throw new Error("Destino do painel local inválido.");
  }
  fs.copyFileSync(path.join(repo, "crm/inteligencia/atalho.tsx"), page);
}

function prepare(mode) {
  const base = cleanWorkspace(mode);
  fs.mkdirSync(base, { recursive: true });
  fs.writeFileSync(path.join(base, ".cmyk-workspace"), mode);
  for (const source of sources) {
    for (const file of sourceFiles(source)) copyFile(base, file);
  }
  for (const workspace of workspaces) {
    // Preserve the dependencies that npm did not hoist to the repository root.
    const modules = path.join(repo, workspace, "node_modules");
    if (fs.existsSync(modules)) fs.symlinkSync(modules, path.join(base, workspace, "node_modules"), "junction");
  }
  fs.mkdirSync(path.join(base, "landing-page/public/helpers"), { recursive: true });
  renderSiteFiles(base);
  const { publishFonts } = require("./portal-fonts.cjs");
  publishFonts(path.join(base, "landing-page/public"));
  if (mode === "cmyk-dev") {
    publishFonts(path.join(base, "content/public"));
    installLocalDashboard();
  }
  return base;
}

function run(cwd, script, ...args) {
  const vars = script === next ? { ...env, ...require("./portal-fonts.cjs").fontEnvironment(path.basename(cwd)) } : env;
  execFileSync(process.execPath, [script, ...args], { cwd, env: vars, stdio: "inherit" });
}

function generateBlog(base) {
  const blog = path.join(base, blogWorkspace);
  run(blog, "sync.js");
  run(base, ".workspace/scripts/generate-editorial-cards.cjs");
  run(blog, "src/lib/prompt-digestion/triggers/build.js");
}

module.exports = {
  repo, next, env, blogWorkspace, workspaces, normalizeTarget,
  cleanWorkspace, prepare, installLocalDashboard, renderSiteFiles, run, generateBlog, sources, destinations, copyFile,
};
