const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

// Never replace a developer's existing installation implicitly. The CRM has
// its own lockfile, so resolving Vite or React from a parent would be wrong.
function ensureBuildDeps(base, tools, reinstall) {
  const modules = path.join(base, "node_modules");
  const npm = process.env.npm_execpath;
  if (!fs.existsSync(modules) && npm) {
    console.log("Instalando dependências de " + path.basename(base) + " pelo lockfile.");
    execFileSync(process.execPath, [npm, "ci"], { cwd: base, stdio: "inherit" });
  }
  const lock = JSON.parse(fs.readFileSync(path.join(base, "package-lock.json"), "utf8"));
  for (const name of tools) {
    const manifest = path.join(modules, name, "package.json");
    const installed = fs.existsSync(manifest) && JSON.parse(fs.readFileSync(manifest, "utf8")).version;
    if (!installed || installed !== lock.packages["node_modules/" + name]?.version) {
      throw new Error("Dependência ausente ou desatualizada em " + path.basename(base) +
        " (" + name + "). Execute " + reinstall + " e repita npm run build.");
    }
  }
}

const root = path.resolve(__dirname, "../..");
ensureBuildDeps(root, ["next", "react", "typescript"], "npm ci");
const packages = require("../../package-lock.json").packages;
for (const name of require("../../package.json").workspaces) {
  const folder = path.join(root, name);
  const link = path.join(root, "node_modules", name);
  if (!fs.existsSync(link) || fs.realpathSync(link) !== fs.realpathSync(folder)) {
    throw new Error("Vínculo do workspace " + name + " inválido. Execute npm ci na raiz e repita o build.");
  }
  // The blog and landing require different major versions of date-fns.
  const expected = packages[name + "/node_modules/date-fns"] ?? packages["node_modules/date-fns"];
  const manifest = require.resolve("date-fns/package.json", { paths: [folder] });
  if (require(manifest).version !== expected.version) {
    throw new Error("Dependência date-fns incorreta em " + name + ". Execute npm ci na raiz.");
  }
}
ensureBuildDeps(path.join(root, "crm"), ["vite", "react", "typescript", "mongodb"], "npm run setup:crm");
