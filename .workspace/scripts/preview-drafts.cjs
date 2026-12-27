const http = require("node:http");
const path = require("node:path");
const { createDraftPreview } = require("../../blog/src/lib/draft-preview.mjs");

const root = path.resolve(__dirname, "../..");
require("dotenv").config({ path: path.join(root, "blog", ".env") });
const password = process.env.DRAFT_PREVIEW_PASSWORD;
if (!password || password.trim().length < 16) {
  throw new Error("Defina DRAFT_PREVIEW_PASSWORD com pelo menos 16 caracteres no ambiente ou em blog/.env.");
}

const preview = createDraftPreview({ postsDirectory: path.join(root, "content", "posts"), password });
const port = Number(process.env.PORT ?? 3002);
const server = http.createServer(async (req, res) => {
  try {
    const authority = "127.0.0.1:" + server.address().port;
    if (req.headers.host !== authority || !req.url.startsWith("/") || req.url.startsWith("//")) {
      res.writeHead(400, { "Cache-Control": "no-store" }).end();
      return;
    }
    const request = new Request("http://" + authority + req.url, { method: req.method, headers: req.headers });
    const response = await preview(request);
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(await response.text());
  } catch {
    res.writeHead(400, { "Cache-Control": "no-store" }).end();
  }
});
server.listen(port, "127.0.0.1", () => {
  console.log("Prévia editorial em http://127.0.0.1:" + server.address().port + "/blog/draft/");
});
