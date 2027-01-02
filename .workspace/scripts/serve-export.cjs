const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const { pipeline } = require("node:stream/promises");

const types = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json",
  ".xml": "application/xml", ".txt": "text/plain; charset=utf-8", ".svg": "image/svg+xml",
  ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp",
  ".avif": "image/avif", ".gif": "image/gif", ".ico": "image/x-icon", ".woff": "font/woff",
  ".woff2": "font/woff2", ".pdf": "application/pdf", ".glb": "model/gltf-binary",
  ".gltf": "model/gltf+json", ".wasm": "application/wasm", ".mp4": "video/mp4",
  ".mp3": "audio/mpeg", ".webmanifest": "application/manifest+json",
};

async function resolveFile(root, pathname) {
  if (/^\/dashboard\/(?:ads|inteligencia|redes(?:\/[a-z0-9-]+)?)\/?$/.test(pathname)) pathname = "/dashboard/";
  const parts = pathname.split("/").filter(Boolean);
  if (parts.some(part => part.startsWith(".") || /[\\:\x00]/.test(part))) return null;
  let file = path.join(root, ...parts);
  if ((await fs.promises.stat(file)).isDirectory()) file = path.join(file, "index.html");
  file = await fs.promises.realpath(file);
  const relative = path.relative(root, file);
  if (relative.split(path.sep)[0] === ".." || path.isAbsolute(relative)) return null;
  const stat = await fs.promises.stat(file);
  return stat.isFile() ? { file, size: stat.size } : null;
}

function createExportServer(directory, basePath = "") {
  const root = fs.realpathSync(directory);
  return http.createServer(async (req, res) => {
    if (req.method !== "GET" && req.method !== "HEAD") {
      res.writeHead(405, { Allow: "GET, HEAD" }).end();
      return;
    }
    try {
      const pathname = decodeURIComponent(req.url.split("?")[0]);
      if (!pathname.startsWith("/") || (basePath && pathname !== basePath && !pathname.startsWith(basePath + "/"))) {
        res.writeHead(404).end();
        return;
      }
      const asset = await resolveFile(root, pathname.slice(basePath.length));
      if (!asset) {
        res.writeHead(404).end();
        return;
      }
      res.writeHead(200, {
        "Content-Type": types[path.extname(asset.file).toLowerCase()] || "application/octet-stream",
        "Content-Length": asset.size,
        "X-Content-Type-Options": "nosniff",
      });
      if (req.method === "HEAD") res.end();
      else await pipeline(fs.createReadStream(asset.file), res);
    } catch {
      if (!res.headersSent) res.writeHead(404).end();
      else res.destroy();
    }
  });
}

if (require.main === module) {
  const output = path.resolve(process.argv[2] || "out");
  const basePath = process.argv[3] || "";
  const port = Number(process.env.PORT || (basePath ? 3001 : 3000));
  const { loadPolicy, verifyPublicExport } = require("./verify-public-export.cjs");
  verifyPublicExport(output, loadPolicy(), basePath === "/blog");
  const server = createExportServer(output, basePath);
  server.listen(port, "127.0.0.1", () => {
    console.log("Preview em http://127.0.0.1:" + server.address().port + basePath + "/");
  });
}

module.exports = { createExportServer };
