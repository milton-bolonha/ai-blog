const fs = require("fs-extra");
const path = require("node:path");
const yaml = require("js-yaml");
const { adsCoverFile } = require("../../post-image.cjs");

const root = path.resolve(__dirname, "../../../../..");
const adsFolder = path.join("posts", "capas");
const generated = [
  ["amp", /\.stories\.(?:amp\.html|json)$/],
  ["social", /^[\p{L}\p{N}_-]+\.png$/u],
  [adsFolder, /^[a-z0-9]+(?:-[a-z0-9]+)*\.jpg$/],
];

async function generatedFiles(dir, pattern) {
  try {
    if (!(await fs.lstat(dir)).isDirectory()) throw new Error("Diretório de exportação inválido.");
    const entries = await fs.readdir(dir, { withFileTypes: true });
    return entries.filter(item => item.isFile() && pattern.test(item.name)).map(item => item.name);
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }
}

async function prepareDecapAdmin(source, destination) {
  const config = path.join(source, "admin/config.yml");
  if (!(await fs.pathExists(config))) return;
  const { backend } = yaml.load(await fs.readFile(config, "utf8"));
  if (backend?.name !== "github") return;
  // Apenas a cópia servida ao editor muda. O modelo continua disponível para o Gateway.
  const page = path.join(destination, "admin/index.html");
  const html = await fs.readFile(page, "utf8");
  const widget = '<script src="https://identity.netlify.com/v1/netlify-identity-widget.js"></script>';
  await fs.writeFile(page, html.replace(widget, ""));
}

async function syncPublicFiles(source = path.join(root, "content/public"), destination = path.join(root, "blog/public"), published = []) {
  // O cache postsDatas já exclui rascunhos e artigos futuros. Os JPEGs ficam
  // versionados com o Markdown e só podem aparecer junto de um artigo público.
  const covers = new Set(published.map(post => adsCoverFile(post.frontmatter?.image)).filter(Boolean));
  const ads = path.join(source, adsFolder);
  // Uma cópia incremental sozinha mantém histórias e capas de posts retirados.
  // Restrinja a limpeza aos artefatos gerados, sem seguir links ou subpastas.
  const obsolete = [];
  for (const [folder, pattern] of generated) {
    const target = path.join(destination, folder);
    const current = folder === adsFolder ? covers : new Set(await generatedFiles(path.join(source, folder), pattern));
    for (const name of await generatedFiles(target, pattern)) {
      if (!current.has(name)) obsolete.push(path.join(target, name));
    }
  }
  await fs.copy(source, destination, {
    filter: file => path.dirname(file) !== ads || covers.has(path.basename(file)),
  });
  await prepareDecapAdmin(source, destination);
  for (const file of obsolete) await fs.unlink(file);
}

module.exports = { syncPublicFiles };
