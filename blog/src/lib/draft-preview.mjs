import { createHash, timingSafeEqual } from "node:crypto";
import { readMDFiles } from "./read-editorial-files.mjs";
import markdownToHtml from "./markdownToHtml.mjs";
import { escapeMarkup } from "./prompt-digestion/lib/markup.js";

const basePath = "/blog/draft/";
const headers = {
  "Cache-Control": "private, no-store",
  "Netlify-CDN-Cache-Control": "no-store",
  "Vary": "Authorization",
  "Referrer-Policy": "no-referrer",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
  "X-Content-Type-Options": "nosniff",
  "Content-Security-Policy": "default-src 'none'; img-src https://res.cloudinary.com; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
};

function htmlPage(title, body) {
  return `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeMarkup(title)}</title><style>
body{font:1.05rem/1.6 system-ui,sans-serif;color:#17202a;margin:2rem auto;padding:0 1.25rem;max-width:48rem}
h1,h2,h3{line-height:1.2} img{max-width:100%;height:auto} pre,table{overflow:auto;display:block} a{color:#075a76} li{margin:.45rem 0}
</style><main>${body}</main></html>`;
}

function previewLink(post) {
  return basePath + post.relativePath.slice(0, -3).split("/").map(encodeURIComponent).join("/") + "/";
}

function status(post) {
  if (post.frontmatter.draft) return "Rascunho";
  if (post.draftMode) return "Restrito";
  return "Agendado";
}

async function article(post) {
  const { title = post.slug, author, image, categories } = post.frontmatter;
  const metadata = [status(post), author, post.frontmatter.date && new Date(post.date).toISOString().slice(0, 10)]
    .filter(Boolean).map(escapeMarkup).join(" · ");
  const cover = typeof image === "string" && image.startsWith("https://res.cloudinary.com/")
    ? `<img src="${escapeMarkup(image)}" alt="">` : "";
  const body = await markdownToHtml(post.content);
  return htmlPage(title, `<nav><a href="${basePath}">Todas as prévias</a></nav><article>
<header><p>${metadata}</p><h1>${escapeMarkup(title)}</h1>
${Array.isArray(categories) ? `<p>${categories.map(escapeMarkup).join(" · ")}</p>` : ""}</header>${cover}${body}</article>`);
}

function digest(value) {
  return createHash("sha256").update(value).digest();
}

export function createDraftPreview({ postsDirectory, password }) {
  const configured = typeof password === "string" && password.trim().length >= 16;
  const expected = configured ? digest("editor:" + password) : null;
  return async function preview(request) {
    const head = request.method === "HEAD";
    function respond(code, body, extraHeaders = {}) {
      return new Response(head ? null : body, { status: code, headers: { ...headers, ...extraHeaders } });
    }
    if (!head && request.method !== "GET") return respond(405, null, { Allow: "GET, HEAD" });
    if (!expected) return respond(503, "Prévia editorial indisponível.");
    const basic = /^Basic ([A-Za-z0-9+/]+=*)$/i.exec(request.headers.get("Authorization") || "");
    if (!basic || !timingSafeEqual(expected, digest(Buffer.from(basic[1], "base64")))) {
      return respond(401, "Acesso editorial necessário.", { "WWW-Authenticate": 'Basic realm="Editorial", charset="UTF-8"' });
    }

    let route = new URL(request.url).pathname;
    if (!route.endsWith("/")) route += "/";
    if (!route.startsWith(basePath)) return respond(404, null);
    try {
      const now = Date.now();
      const posts = Array.from(readMDFiles(postsDirectory, "post"))
        .filter(post => post.draftMode || new Date(post.date).getTime() > now);
      let html;
      if (route === basePath) {
        posts.sort((a, b) => String(a.frontmatter.title || a.slug).localeCompare(String(b.frontmatter.title || b.slug), "pt-BR"));
        const items = posts.map(post => `<li><a href="${escapeMarkup(previewLink(post))}">${escapeMarkup(post.frontmatter.title || post.slug)}</a> · ${status(post)}</li>`);
        html = htmlPage("Prévias editoriais", `<h1>Prévias editoriais</h1>${items.length ? "<ul>" + items.join("") + "</ul>" : "<p>Nenhuma prévia disponível.</p>"}`);
      } else {
        // Resolve against the editorial index, never use the request as a filesystem path.
        const post = posts.find(item => previewLink(item) === route);
        if (!post) return respond(404, null);
        if (!head) html = await article(post);
      }
      return respond(200, html, { "Content-Type": "text/html; charset=utf-8" });
    } catch {
      return respond(500, "Não foi possível ler a prévia editorial.");
    }
  };
}
