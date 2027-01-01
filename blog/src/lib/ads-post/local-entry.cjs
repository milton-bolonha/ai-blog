const fs = require("node:fs");
const path = require("node:path");
const yaml = require("js-yaml");
const { check, EditorialError } = require("./settings.cjs");
const { blogPath, coverPath } = require("./profile.cjs");

// A entrada vem somente do resultado recém-validado em memória. Nunca importar um relatório.
function allowsEntry(options, env) {
  return !options.rascunho && !options.scheduled && !options.titles && !options.news && !options["sem-ia"] &&
    !env.GITHUB_ACTIONS && !env.ADS_DELIVER && !env.NETLIFY && !env.NODE_TEST_CONTEXT &&
    (!env.CI || env.CI === "false") && env.NODE_ENV !== "test";
}

function folder(root, parts) {
  let current = root;
  for (const part of parts) {
    check(/^[a-z0-9_-]+$/.test(part), "Caminho editorial inválido.");
    current = path.join(current, part);
    if (!fs.existsSync(current)) fs.mkdirSync(current);
    check(fs.lstatSync(current).isDirectory(), "Use diretórios editoriais locais, sem atalhos.");
  }
  return current;
}

function publicMarkdown(markdown, image) {
  const match = /^---\n([\s\S]+?)\n---\n\n([\s\S]+)$/.exec(markdown);
  check(match, "Artigo sem metadados.");
  const meta = yaml.load(match[1], { schema: yaml.JSON_SCHEMA });
  check(meta?.draft === true && meta.layout === "post" && meta.image === image &&
    typeof meta.date === "string" && Number.isFinite(Date.parse(meta.date)), "Artigo ou referência da capa inválida.");
  const allowed = ["title", "description", "date", "author", "authorType", "categories",
    "tags", "layout", "image", "imageAlt", "featuredPost", "faq"];
  const fields = Object.fromEntries(allowed.map(key => [key, meta[key]]));
  const head = yaml.dump({ ...fields, draft: false, reviewed: false }, { lineWidth: -1, noRefs: true });
  return "---\n" + head + "---\n\n" + match[2];
}

function enterArticle(base, { report, markdown, cover }) {
  const slug = report.winner.slug;
  check(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) && coverPath.startsWith(blogPath) &&
    cover.image === coverPath + slug + ".jpg" && Buffer.isBuffer(cover.buffer) &&
    cover.buffer.length > 0, "Destino ou capa inválida.");
  const body = publicMarkdown(markdown, cover.image);
  const post = path.join(folder(base, ["content", "posts"]), slug + ".md");
  const relative = coverPath.slice(blogPath.length).split("/").filter(Boolean);
  const image = path.join(folder(base, ["content", "public", ...relative]), slug + ".jpg");
  check(!fs.existsSync(post) && !fs.existsSync(image), "O artigo ou a capa já existe. A cópia privada foi preservada.");
  const created = [];
  try {
    // O post só aparece depois da gravação da imagem. Nunca substituir arquivos preexistentes.
    for (const [file, data] of [[image, cover.buffer], [post, body]]) {
      const descriptor = fs.openSync(file, "wx", 0o644);
      created.push(file);
      try { fs.writeFileSync(descriptor, data); } finally { fs.closeSync(descriptor); }
    }
  } catch {
    for (const file of created.reverse()) fs.rmSync(file, { force: true });
    throw new EditorialError("Falha na entrada local. Confira o conteúdo e a cópia privada.");
  }
  return path.relative(base, post);
}

module.exports = { allowsEntry, enterArticle };
