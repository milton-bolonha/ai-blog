const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const blog = path.resolve(__dirname, '../../landing-page/public/blog');
if (fs.existsSync(blog)) {
  execFileSync(process.execPath, [path.join(__dirname, 'verify-public-export.cjs'), blog, '--blog'], { stdio: 'inherit' });
}
