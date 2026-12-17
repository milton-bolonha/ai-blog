const { execFileSync } = require("node:child_process");
const path = require("node:path");
const { removeExportEnvironmentFiles } = require("./verify-public-export.cjs");

const root = path.resolve(__dirname, "..");
const core = path.join(root, "core");
const landing = path.join(root, "landing-page");

function run(cwd, script, ...args) {
  execFileSync(process.execPath, [script, ...args], { cwd, stdio: "inherit" });
}

function exportNext(cwd) {
  run(cwd, require.resolve("next/dist/bin/next", { paths: [cwd] }), "build", "--webpack");
  removeExportEnvironmentFiles(cwd);
}

function buildCore() {
  run(core, "sync.js");
  run(core, "src/lib/prompt-digestion/triggers/build.js");
  exportNext(core);
}

function buildLanding() {
  run(landing, "../scripts/check-blog-input.cjs");
  exportNext(landing);
  run(landing, "../scripts/refresh-blog-aliases.cjs");
  run(landing, "../generate-sitemap.js");
  run(landing, "../scripts/verify-public-export.cjs", "out");
}

switch (process.argv[2]) {
  case "core": buildCore(); break;
  case "landing": buildLanding(); break;
  case undefined:
    buildCore();
    run(root, "scripts/stage-blog.cjs");
    buildLanding();
    break;
  default: throw new Error("Workspace desconhecido.");
}
