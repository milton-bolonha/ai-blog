// Stage and validate the new export before replacing the copy distributed by the landing.
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const root = path.resolve(__dirname, "../..");
const source = path.join(root, 'blog', 'out');
const landing = path.join(root, 'landing-page');
const target = path.join(landing, 'public', 'blog');
if (!fs.existsSync(path.join(source, 'index.html'))) throw new Error('Export do blog incompleto.');
const staging = fs.mkdtempSync(path.join(landing, '.blog-stage-'));
const fresh = path.join(staging, 'new');
const previous = path.join(staging, 'previous');
let restorePending = false;
try {
  fs.cpSync(source, fresh, { recursive: true });
  execFileSync(process.execPath, [path.join(__dirname, 'verify-public-export.cjs'), fresh, '--blog'], { stdio: 'inherit' });
  if (fs.existsSync(target)) {
    fs.renameSync(target, previous);
    restorePending = true;
  }
  fs.renameSync(fresh, target);
  restorePending = false;
} finally {
  if (restorePending) fs.renameSync(previous, target);
  if (path.dirname(staging) !== landing || !path.basename(staging).startsWith('.blog-stage-')) {
    throw new Error('Diretório temporário inválido.');
  }
  fs.rmSync(staging, { recursive: true, force: true });
}
