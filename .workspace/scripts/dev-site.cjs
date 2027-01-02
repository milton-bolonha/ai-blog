const path = require("node:path");
const fs = require("node:fs");
const { spawn } = require("node:child_process");
const { watch } = require("chokidar");
const {
  normalizeTarget, repo, prepare, renderSiteFiles, next, env, generateBlog, sources, copyFile, destinations,
  workspaces, blogWorkspace,
} = require("./cmyk-workspace.cjs");

const scope = normalizeTarget(process.argv[2]);
if (scope && ![blogWorkspace, "landing"].includes(scope)) throw new Error("Aplicativo inválido.");
// Check both workspaces before prepare() replaces a previous development copy.
for (const workspace of workspaces) {
  const lock = path.join(repo, ".build", "cmyk-dev", workspace, ".next", "dev", "lock");
  if (!fs.existsSync(lock)) continue;
  const { pid, port } = JSON.parse(fs.readFileSync(lock, "utf8"));
  if (!Number.isSafeInteger(pid) || pid <= 0) throw new Error("Verifique o servidor de desenvolvimento.");
  try {
    process.kill(pid, 0); // Query process existence without sending a signal.
  } catch (error) {
    if (error.code === "ESRCH") continue;
    throw error;
  }
  console.error("Já existe uma prévia ativa na porta " + port + ". Para reiniciar, encerre a sessão anterior.");
  process.exit(1);
}
const base = prepare("cmyk-dev");
const children = [];
if (scope !== "landing") generateBlog(base);

function start(workspace, port) {
  const child = spawn(process.execPath, [next, "dev", "--webpack", "-p", port], {
    cwd: path.join(base, workspace), stdio: "inherit",
    env: { ...env, ...require("./portal-fonts.cjs").fontEnvironment(workspace, true) },
  });
  children.push(child);
  child.once("exit", code => stop(code ?? 1));
}

let timer;
const watcher = watch(sources, {
  cwd: repo, ignoreInitial: true, followSymlinks: false,
  ignored: /(?:^|[\\/])(?:novo-estilo|\.(?!workspace(?:[\\/]|$))[^\\/]+)(?:[\\/]|$)/,
  awaitWriteFinish: { stabilityThreshold: 180, pollInterval: 60 },
});
watcher.on("all", (event, file) => {
  if (!["add", "change", "unlink"].includes(event)) return;
  const name = file.split(path.sep).join("/");
  if (!sources.some(src => src === name || name.startsWith(src + "/")) || name.split("/").includes("..")) return;
  if (event === "unlink") {
    for (const dst of destinations(name)) fs.rmSync(path.join(base, dst), { force: true });
  } else if (fs.lstatSync(path.join(repo, file)).isFile()) copyFile(base, name);
  if (name.includes("content/settings/")) renderSiteFiles(base);
  if (scope !== "landing" && name.startsWith("content/")) {
    clearTimeout(timer);
    timer = setTimeout(() => {
      try { generateBlog(base); } catch { console.error("Revise a alteração editorial para atualizar a prévia."); }
    }, 250);
  }
});

let stopping = false;
function stop(code) {
  if (stopping) return;
  stopping = true;
  clearTimeout(timer);
  watcher.close();
  for (const child of children) if (child.exitCode === null) child.kill();
  process.exitCode = code;
}
process.on("SIGINT", () => stop(0));
process.on("SIGTERM", () => stop(0));
if (scope !== blogWorkspace) {
  start("landing-page", "3000");
  console.log("CRM · Prévia local      http://localhost:3000/dashboard/");
  console.log("Centro de Inteligência  http://localhost:3000/dashboard/inteligencia/");
  console.log("Anúncios                http://localhost:3000/dashboard/ads/");
  console.log("Imagens para redes      http://localhost:3000/dashboard/redes/");
}
if (scope !== "landing") start(blogWorkspace, "3001");
