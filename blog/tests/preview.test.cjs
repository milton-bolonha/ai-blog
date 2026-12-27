const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { spawn } = require("node:child_process");
const { once } = require("node:events");

test("preview serve páginas e HEAD sob a montagem certa, com 404 para arquivos ausentes", async t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "static-preview-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, "pagina"));
  fs.writeFileSync(path.join(root, "pagina/index.html"), "Detalhe");
  fs.writeFileSync(path.join(root, "index.html"), "Home");
  fs.writeFileSync(path.join(root, "amostra.css"), "body{}");
  for (const basePath of ["", "/blog"]) {
    const child = spawn(process.execPath, [path.join(__dirname, "../../.workspace/scripts/serve-export.cjs"), root, basePath], {
      env: { ...process.env, PORT: "0" }, stdio: ["ignore", "pipe", "inherit"],
    });
    const exit = once(child, "exit");
    try {
      const output = await Promise.race([once(child.stdout, "data"), exit]);
      const local = String(output[0]).match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];
      assert.ok(local);
      const base = local + basePath;
      assert.equal(await (await fetch(base + "/")).text(), "Home");
      assert.equal(await (await fetch(base + "/pagina/?ref=teste")).text(), "Detalhe");
      const head = await fetch(base + "/amostra.css", { method: "HEAD" });
      assert.equal(head.status, 200);
      assert.equal(head.headers.get("Content-Length"), "6");
      assert.match(head.headers.get("Content-Type"), /text\/css/);
      assert.equal(await head.text(), "");
      assert.equal((await fetch(base + "/ausente", { method: "HEAD" })).status, 404);
      assert.equal((await fetch(base + "/amostra.css", { method: "POST" })).status, 405);
      if (basePath) assert.equal((await fetch(local + "/amostra.css")).status, 404);
    } finally {
      child.kill();
      await exit;
    }
  }
});
