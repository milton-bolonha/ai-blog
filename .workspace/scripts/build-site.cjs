const path = require("node:path");
const { normalizeTarget, prepare, generateBlog, next, run, blogWorkspace } = require("./cmyk-workspace.cjs");
const { removePrivateExportFiles } = require("./verify-public-export.cjs");

const target = normalizeTarget(process.argv[2]) || "site";
if (![blogWorkspace, "landing", "site", "sync", "stories"].includes(target)) throw new Error("Workspace desconhecido.");
const base = prepare(["stories", "sync"].includes(target) ? "cmyk-stories" : target === blogWorkspace ? "cmyk-blog" : "cmyk");
const blog = path.join(base, blogWorkspace);
const landing = path.join(base, "landing-page");

function exportNext(cwd) {
  run(cwd, next, "build", "--webpack");
  removePrivateExportFiles(cwd);
}

generateBlog(base);
if (!["sync","stories"].includes(target)) {
  exportNext(blog);
  run(base, ".workspace/scripts/stage-blog.cjs");
  if (target !== blogWorkspace) {
    run(base, ".workspace/scripts/check-blog-input.cjs");
    exportNext(landing);
    run(base, ".workspace/scripts/generate-sitemap.js");
    run(base, ".workspace/scripts/refresh-blog-aliases.cjs");
    run(base, ".workspace/scripts/generate-llms.cjs");
    run(landing, "../.workspace/scripts/verify-public-export.cjs", "out");
  }
}
