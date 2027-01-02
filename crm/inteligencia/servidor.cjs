// Servidor da prévia local. A publicação usa as Functions da escola.
const fs = require("node:fs");
const path = require("node:path");
const { createServer } = require("node:http");
const { randomBytes } = require("node:crypto");
const { build } = require("esbuild");
const { once } = require("node:events");
const { socialIndex } = require("../../.workspace/scripts/social-index.cjs");
const dashboard = /^\/dashboard(?:\/(?:ads|inteligencia|redes(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)?))?\/?$/;
const root = path.resolve(__dirname, "../..");
const blog = [".build/cmyk-dev/blog/public", ".build/cmyk/landing-page/out/blog"]
  .map(folder => path.join(root, folder)).find(folder => fs.existsSync(path.join(folder, "amp")));

// Lista explícita de recursos públicos para o Canvas. Nunca servir o diretório do projeto.
function publicAsset(url) {
  if (url === "/_crm/marca.svg") return [path.join(root, "crm/public/marca.svg"), "image/svg+xml"];
  if (/^\/(?:box-\d+\.jpg|3d-mark-[\w-]+\.png|bg-fundo-white\.jpg)$/.test(url))
    return [path.join(root, "landing-page/public", url.slice(1)), url.endsWith("png") ? "image/png" : "image/jpeg"];
  if (!blog) return;
  if (/^\/blog\/amp\/[a-z0-9-]+\.stories\.json$/.test(url))
    return [path.join(blog, url.slice(6)), "application/json"];
  const image = url.match(/^\/blog\/(?:posts|brandimages)\/[a-zA-Z0-9_-]+\.(png|jpe?g|webp)$/);
  if (image) return [path.join(blog, url.slice(6)), "image/" + image[1].replace("jpg", "jpeg")];
}

const searchPath = "/api/inteligencia/anuncios";
async function searches(snapshot, { historyRoot = root, collector } = {}) {
  const { tsImport } = require("tsx/esm/api");
  const { adSearch } = await tsImport("./pesquisa.ts", __filename);
  const { localHistory } = require("./historico-local.cjs");
  const edition = snapshot();
  if (!edition) throw Error("Cadastro incompatível.");
  const history = localHistory(historyRoot, edition.site, edition.market);
  let window = 0, count = 0;
  history.reserve = async () => {
    if (Date.now() >= window) { window = Date.now() + 60000; count = 0; }
    return ++count <= 6;
  };
  return async (req, res, origin) => {
    const init = { method: req.method };
    if (req.method === "POST") {
      if (!/^application\/json$/i.test(req.headers["content-type"] || "") ||
          req.headers["content-encoding"]) return res.writeHead(415).end();
      if (Number(req.headers["content-length"]) > 1024) return res.writeHead(413).end();
      const body = [];
      let size = 0;
      for await (const chunk of req) {
        size += chunk.length;
        if (size > 1024) return res.writeHead(413).end();
        body.push(chunk);
      }
      init.body = Buffer.concat(body);
    }
    const response = await adSearch(new Request(origin + searchPath, init), edition, history, collector);
    res.writeHead(response.status, { "Content-Type": "application/json" }).end(await response.text());
  };
}

async function start(port = 0, options) {
  const { inteligencia, snapshot } = await import("./privado.ts?rev=" + fs.statSync(path.join(__dirname, "privado.ts")).mtimeMs);
  const { readSignals } = await import("./sinais.ts");
  const token = randomBytes(32).toString("base64url");
  const { outputFiles } = await build({
    absWorkingDir: __dirname, entryPoints: ["local.tsx"], write: false, bundle: true,
    platform: "browser", outdir: "out", minify: true, jsx: "automatic",
    define: { "process.env.NODE_ENV": '"production"', "import.meta.env.BASE_URL": '"/_crm/"' },
    loader: { ".woff2": "file" },
    alias: { "react-dom": path.dirname(require.resolve("react-dom/package.json")),
      react: path.dirname(require.resolve("react/package.json")) }
  });
  const react = outputFiles.find(file => file.path.endsWith(".js")).contents;
  const styles = outputFiles.find(file => file.path.endsWith(".css")).text;
  const html = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>CRM · Prévia local</title><link rel="stylesheet" href="/centro.css"></head>
  <body><div id="centro"></div>
  <script defer src="/centro.js"></script></body></html>`;
  const assets = new Map([
    ["/", ["text/html; charset=utf-8", html]], ["/centro.js", ["text/javascript; charset=utf-8", react]],
    ["/centro.css", ["text/css; charset=utf-8", styles]],
    ...outputFiles.filter(file => file.path.endsWith(".woff2")).map(file => ["/" + path.basename(file.path), ["font/woff2", file.contents]])
  ]);
  let search;
  const server = createServer(async (req, res) => {
    res.setHeader("Cache-Control", "private, no-store");
    res.setHeader("X-Robots-Tag", "noindex, nofollow");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Content-Security-Policy", "default-src 'none'; connect-src 'self'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data: blob:; base-uri 'none'; frame-ancestors 'none'");
    const host = "127.0.0.1:" + server.address().port;
    const posting = req.url === searchPath && req.method === "POST" && req.headers.origin === "http://" + host;
    if (req.headers.host !== host || (req.method !== "GET" && !posting) ||
        (req.headers.origin && req.headers.origin !== "http://" + host)) return res.writeHead(403).end();
    const asset = assets.get(dashboard.test(req.url) ? '/' : req.url);
    if (asset) return res.writeHead(200, { "Content-Type": asset[0] }).end(asset[1]);
    try {
      if (blog && req.url === "/blog/amp/indice-social.json") {
        return res.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify(socialIndex(path.join(blog, "amp"))));
      }
      const file = publicAsset(req.url);
      if (file && fs.lstatSync(file[0], { throwIfNoEntry: false })?.isFile()) {
        const contents = await fs.promises.readFile(file[0]);
        return res.writeHead(200, { "Content-Type": file[1] }).end(contents);
      }
      if (!["/api/inteligencia", "/api/preview", searchPath].includes(req.url)) return res.writeHead(404).end();
      if (req.headers.authorization !== "Bearer " + token) return res.writeHead(401).end();
      if (req.url === searchPath) {
        search ??= searches(snapshot, options).catch(error => { search = undefined; throw error; });
        return await (await search)(req, res, "http://" + host);
      }
      if (req.url === "/api/preview") return res.writeHead(204).end();
      const result = inteligencia(new Request("http://" + host + req.url), "agent");
      const data = await result.json();
      if (result.ok && /^[A-Z]{2}$/.test(data.market)) {
        const file = path.join(__dirname, "../../.build/radar", data.market, "sinais.json");
        try {
          const info = fs.lstatSync(file);
          if (info.isFile() && info.size <= 64000) {
            data.signals = readSignals(JSON.parse(fs.readFileSync(file, "utf8")), data.site, data.market,
              data.segments.map(segment => segment.name));
          }
        } catch { /* O Centro também funciona sem histórico local. */ }
      }
      res.writeHead(result.status, { "Content-Type": "application/json" }).end(JSON.stringify(data));
    } catch {
      res.writeHead(500).end();
    }
  });
  server.listen(port, "127.0.0.1");
  await once(server, "listening");
  return { server, link: "http://127.0.0.1:" + server.address().port + "/#" + token };
}

module.exports = { start, dashboard };
