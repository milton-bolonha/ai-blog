const fs = require("fs-extra");
const path = require("node:path");

const root = path.resolve(__dirname, "../../../../..");
const generated = [
  ["amp", /\.stories\.(?:amp\.html|json)$/],
  ["social", /^[\p{L}\p{N}_-]+\.png$/u],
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

async function syncPublicFiles(source = path.join(root, "content/public"), destination = path.join(root, "blog/public")) {
  // Uma cópia incremental sozinha mantém histórias e capas de posts retirados.
  // Restrinja a limpeza aos artefatos gerados, sem seguir links ou subpastas.
  const obsolete = [];
  for (const [folder, pattern] of generated) {
    const target = path.join(destination, folder);
    const current = new Set(await generatedFiles(path.join(source, folder), pattern));
    for (const name of await generatedFiles(target, pattern)) {
      if (!current.has(name)) obsolete.push(path.join(target, name));
    }
  }
  await fs.copy(source, destination);
  for (const file of obsolete) await fs.unlink(file);
}

module.exports = { syncPublicFiles };
