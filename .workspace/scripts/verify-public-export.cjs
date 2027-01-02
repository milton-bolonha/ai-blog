const fs = require("node:fs");
const path = require("node:path");
const parseFrontmatter = require("../../blog/src/lib/parse-frontmatter.mjs").default;
const { verifySeoReferences } = require("./crm-seo.cjs");

const repository = path.resolve(__dirname, "../..");
const textExtensions = new Set([".html", ".htm", ".js", ".json", ".map", ".xml", ".txt", ".md", ".webmanifest"]);

function* files(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isSymbolicLink()) throw new Error("Link simbólico inesperado no conteúdo ou export.");
    if (entry.isDirectory()) yield* files(file);
    else if (entry.isFile()) yield file;
  }
}

function isEnvironmentFile(file) {
  return /^\.env(?:\.|$)/i.test(path.basename(file));
}

function isModuleNote(relative) {
  return /^modules\/.*\.(?:md|mdx)$/i.test(relative);
}

function removePrivateExportFiles(workspace) {
  const directory = path.join(workspace, "out");
  if (!fs.lstatSync(directory).isDirectory()) throw new Error("Diretório de exportação inválido.");
  for (const file of files(directory)) {
    const relative = path.relative(directory, file).split(path.sep).join("/");
    if (isEnvironmentFile(file) || isModuleNote(relative)) fs.unlinkSync(file);
  }
}

function loadPolicy(root = repository, now = Date.now()) {
  const documents = [];
  for (const directory of ["content/posts", "content/pages", "landing-page/content/posts"]) {
    const isLanding = directory.startsWith("landing-page/");
    // Match the editorial inputs used in this checkout, independently of generated caches.
    for (const file of files(path.join(root, directory))) {
      if (path.extname(file) !== ".md") continue;
      const { content, data } = parseFrontmatter(fs.readFileSync(file, "utf8"));
      const date = data.date && new Date(data.date).getTime();
      const future = date > now;
      const restricted = future || Boolean(data.draft) || (isLanding
        ? data.public !== true || data.published !== true
        : data.public === false || data.published === false);
      documents.push({ restricted, isLanding, slug: path.basename(file, ".md"), content });
    }
  }

  const blogSlugs = new Set();
  const landingSlugs = new Set();
  const fragments = new Set();
  const research = path.join(root, "content/settings/marketResearch.json");
  if (fs.existsSync(research)) {
    for (const item of JSON.parse(fs.readFileSync(research, "utf8")).segments ?? []) {
      const copy = (item.creative?.variants ?? []).flatMap(v => [v.headline, v.body]);
      for (const value of [item.question, item.offer, ...copy]) {
        if (typeof value === "string" && value.length >= 32) fragments.add(value);
      }
    }
  }
  const publicBodies = documents.filter(d => !d.restricted).map(d => d.content);
  for (const doc of documents.filter(d => d.restricted)) {
    (doc.isLanding ? landingSlugs : blogSlugs).add(doc.slug);
    // Use distinctive prose from separate paragraphs. This catches both serialized Markdown
    // and rendered articles while avoiding boilerplate that also occurs in public posts.
    const lines = doc.content.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
    for (const line of lines) {
      const phrase = line.slice(0, 120);
      if (phrase.length >= 32 && !publicBodies.some(body => body.includes(phrase))) fragments.add(phrase);
    }
  }
  return { blogSlugs, landingSlugs, fragments };
}

function isReservedRoute(route, policy, blogExport) {
  const parts = route.split("/").filter(Boolean).map(part => {
    try { return decodeURIComponent(part); } catch { return part; }
  });
  const blog = blogExport || parts[0] === "blog";
  if (parts[0] === "blog") parts.shift();
  if (parts[0] === "_next" && parts[1] === "data") parts.splice(0, 3);
  if (parts.length > 1 && parts.at(-1) === "index.html") parts.pop();
  if (parts.includes("draft")) return true;
  const name = parts.at(-1) || "";
  if (blog && parts[0] === "social" && /\.png$/i.test(name)) {
    const image = name.slice(0, -4);
    return policy.blogSlugs.has(image) || policy.blogSlugs.has(image.replace(/-vertical$/, ""));
  }
  const slug = name.replace(/\.(?:stories\.(?:amp\.html|json)|html|json)$/i, "");
  if (blog) return policy.blogSlugs.has(slug) && (parts.length === 1 || parts[0] === "amp");
  return policy.landingSlugs.has(slug) && (
    (parts.length === 2 && ["posts", "catalogo"].includes(parts[0])) ||
    (parts.length === 3 && parts[0] === "cities")
  );
}

function verifyPublicExport(directory, policy, blogExport = false) {
  const absolute = path.resolve(directory);
  if (!fs.existsSync(path.join(absolute, "index.html"))) throw new Error("Export sem index.html.");
  const needles = new Set(policy.fragments);
  for (const fragment of policy.fragments) needles.add(JSON.stringify(fragment).slice(1, -1));
  let inspected = 0;
  for (const file of files(absolute)) {
    if (isEnvironmentFile(file)) throw new Error("Export contém arquivo de ambiente.");
    const relative = path.relative(absolute, file).split(path.sep).join("/");
    const parts = relative.split("/");
    const leaf = path.basename(file);
    if (/^(?:marketResearch|competitors|campanha|imagens|rodada|relatorio|sinais)\.json$/i.test(leaf) ||
        /^(?:blog\/)?(?:multicanal|inteligencia|radar|crm\/inteligencia)(?:\/|$)/i.test(relative) ||
        /-(?:feed|square|story|summary)\.zip$/i.test(leaf)) {
      throw new Error("Export contém material de campanha ou pesquisa comercial privada.");
    }
    if (isModuleNote(relative) || /\.log$/i.test(leaf) ||
        parts.some(part => [".agents", ".workspace", ".build"].includes(part.toLowerCase())) ||
        /^(?:blog\/)?(?:docs|planejamento|core)(?:\/|$)/i.test(relative) ||
        /^(?:agents\.md|skill\.md|guidance\.md|io-super-prompt\.md|boiler\.md|update(?:-[\w-]+)?\.md|io-guidance\.cjs)$/i.test(leaf)) {
      throw new Error("Export contém instruções internas do projeto.");
    }
    if (parts.includes("draft") || ["allPostsDraftMode.json", "scheduledPosts.json", "prompts.json", "postsDatas.json", "allPostsData.json"].includes(leaf)) {
      throw new Error("Export contém artefato de prévia editorial.");
    }
    // Check the path even for raster posters. Read only text formats below.
    if (isReservedRoute(relative, policy, blogExport)) {
      throw new Error("Export contém rota reservada para conteúdo editorial não público.");
    }
    const extension = path.extname(file).toLowerCase();
    if (!textExtensions.has(extension)) continue;
    const source = fs.readFileSync(file, "utf8");
    verifySeoReferences(relative, source, blogExport);
    if (leaf === "llms.txt") {
      for (const [, href] of source.matchAll(/\]\(([^)\s]+)\)/g)) {
        if (isReservedRoute(new URL(href, "https://example.invalid").pathname, policy, blogExport)) {
          throw new Error("llms.txt contém URL editorial reservada.");
        }
      }
    }
    if (extension === ".xml") {
      // RSS/Atom and sitemap entries can disclose a reserved title/URL without its body.
      const locations = source.matchAll(/<(?:image:loc|loc|id|link)>(https?:[^<]+)<\/(?:image:loc|loc|id|link)>|<link\b[^>]*\bhref=["'](https?:[^"']+)["']/gi);
      for (const match of locations) {
        const pathname = new URL(match[1] || match[2]).pathname;
        if (isReservedRoute(pathname, policy, blogExport)) {
          throw new Error("Feed ou sitemap contém URL editorial reservada.");
        }
      }
    }
    for (const fragment of needles) {
      if (source.includes(fragment)) {
        throw new Error("Texto editorial reservado foi encontrado no export.");
      }
    }
    inspected++;
  }
  return inspected;
}

if (require.main === module) {
  try {
    if (!process.argv[2]) throw new Error("Informe o diretório de exportação.");
    const count = verifyPublicExport(process.argv[2], loadPolicy(), process.argv.includes("--blog"));
    console.log("Export público verificado em " + count + " arquivos de texto.");
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

module.exports = { loadPolicy, removePrivateExportFiles, verifyPublicExport };
