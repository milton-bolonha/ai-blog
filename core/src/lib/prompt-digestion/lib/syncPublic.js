const fs = require("fs-extra");
const path = require("node:path");

const root = path.resolve(__dirname, "../../../../..");

async function syncPublicFiles(source = path.join(root, "content/public"), destination = path.join(root, "core/public")) {
  await fs.copy(source, destination);
  // AMP stories are regenerated from the public catalogue. A merge copy alone
  // preserves exports for items that have since been removed or made private.
  const amp = path.join(destination, "amp");
  if (!await fs.pathExists(amp)) return;
  for (const entry of await fs.readdir(amp, { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith(".stories.amp.html")) continue;
    if (!await fs.pathExists(path.join(source, "amp", entry.name))) {
      await fs.unlink(path.join(amp, entry.name));
    }
  }
}

module.exports = { syncPublicFiles };
