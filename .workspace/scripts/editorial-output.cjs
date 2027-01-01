const fs = require("node:fs");
const path = require("node:path");
const { randomUUID } = require("node:crypto");

function child(parent, name) {
  if (typeof name !== "string" || !/^[.\p{L}\p{N}_-]+$/u.test(name) || name.endsWith(".")) {
    throw new Error("Nome de saída inválido.");
  }
  return path.join(parent, name);
}

function directory(parent, name) {
  const folder = child(parent, name);
  const entry = fs.lstatSync(folder, { throwIfNoEntry: false });
  if (!entry) fs.mkdirSync(folder, { mode: 0o700 });
  else if (!entry.isDirectory() || entry.isSymbolicLink()) throw new Error("Diretório de saída inválido.");
  return folder;
}

function save(folder, filename, value) {
  const file = child(folder, filename);
  const entry = fs.lstatSync(file, { throwIfNoEntry: false });
  if (entry && !entry.isFile()) throw new Error("Arquivo de saída inválido.");
  const body = Buffer.isBuffer(value) ? value :
    (typeof value === "string" ? value : JSON.stringify(value, null, 2)).trimEnd() + "\n";
  const temporary = file + "." + randomUUID() + ".tmp";
  fs.writeFileSync(temporary, body, { flag: "wx", mode: 0o600 });
  try { fs.renameSync(temporary, file); }
  catch (error) { fs.unlinkSync(temporary); throw error; }
}

module.exports = { directory, save };
