// Prévia de trabalho restrita ao computador. Não faz parte do servidor publicado.
const fs = require("node:fs");
const path = require("node:path");
const { createServer } = require("node:http");
const { randomBytes } = require("node:crypto");
const { build } = require("esbuild");
const { once } = require("node:events");

async function start(port = 0) {
  const { inteligencia } = await import("./privado.ts");
  const { readSignals } = await import("./sinais.ts");
  const token = randomBytes(32).toString("base64url");
  const { outputFiles } = await build({
    absWorkingDir: __dirname, entryPoints: ["local.tsx"], write: false, bundle: true,
    platform: "browser", outdir: "out", minify: true, jsx: "automatic",
    define: { "process.env.NODE_ENV": '"production"' },
    alias: { "react-dom": path.dirname(require.resolve("react-dom/package.json")),
      react: path.dirname(require.resolve("react/package.json")) }
  });
  const react = outputFiles.find(file => file.path.endsWith(".js")).contents;
  const styles = outputFiles.find(file => file.path.endsWith(".css")).text;
  const html = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Centro de Inteligência · CRM</title><link rel="stylesheet" href="/centro.css"></head>
  <body><header><b>CRM</b> Área da equipe <small>Local</small></header>
  <main><h1>Centro de Inteligência</h1><div id="centro"></div></main>
  <script defer src="/centro.js"></script></body></html>`;
  const css = `@font-face{font-family:Inter;src:url(/inter.woff2) format("woff2");font-weight:100 900}
    body{margin:0;background:#f5f6f8;color:#1b1d24;font:15px/1.5 Inter,system-ui,sans-serif}
    header{display:flex;align-items:center;gap:14px;padding:16px max(5%,(100% - 1120px)/2);background:#1b1d24;color:white;font-weight:650}
    header b{background:#ffce38;color:#1b1d24;font-size:14px;padding:5px 9px;border-radius:8px}
    header small{margin-left:auto;color:#f1f2f8}
    main{max-width:1120px;margin:0 auto;padding:clamp(15px,4vw,40px) 5%}
    h1{font-size:clamp(26px,4vw,36px);letter-spacing:-.04em;line-height:1.12;margin:0 0 24px}`;
  const font = fs.readFileSync(require.resolve("@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
    { paths: [path.resolve(__dirname, "../../blog")] }));
  const assets = new Map([
    ["/", ["text/html; charset=utf-8", html]], ["/centro.js", ["text/javascript; charset=utf-8", react]],
    ["/centro.css", ["text/css; charset=utf-8", css + styles]], ["/inter.woff2", ["font/woff2", font]]
  ]);
  const server = createServer(async (req, res) => {
    res.setHeader("Cache-Control", "private, no-store");
    res.setHeader("X-Robots-Tag", "noindex, nofollow");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Content-Security-Policy", "default-src 'none'; connect-src 'self'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self'; base-uri 'none'; frame-ancestors 'none'");
    const host = "127.0.0.1:" + server.address().port;
    if (req.headers.host !== host || req.method !== "GET" ||
        (req.headers.origin && req.headers.origin !== "http://" + host)) return res.writeHead(403).end();
    const asset = assets.get(['/dashboard', '/dashboard/ads'].includes(req.url) ? '/' : req.url);
    if (asset) return res.writeHead(200, { "Content-Type": asset[0] }).end(asset[1]);
    // Só as imagens públicas existentes na landing. Nenhum diretório é montado.
    if (/^\/box-\d+\.jpg$/.test(req.url)) {
      const file = path.join(__dirname, "../../landing-page/public", req.url.slice(1));
      if (fs.lstatSync(file, { throwIfNoEntry: false })?.isFile()) {
        return res.writeHead(200, { "Content-Type": "image/jpeg" }).end(fs.readFileSync(file));
      }
    }
    if (req.url !== "/api/inteligencia") return res.writeHead(404).end();
    if (req.headers.authorization !== "Bearer " + token) return res.writeHead(401).end();
    try {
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

if (require.main === module) start().then(({ link }) => {
  console.log("Centro de Inteligência · abra o link privado neste computador. Ctrl+C encerra o acesso.\n" + link);
  console.log("Ads → Ads · abrir o editor diretamente\n" + link.replace('/#', '/dashboard/ads#'));
}).catch(() => {
  console.error("Confira o Node, os cadastros da edição e as dependências instaladas na raiz.");
  process.exitCode = 1;
});
module.exports = { start };
