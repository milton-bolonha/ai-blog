"use strict";

// Job de escrita isolado. Não carregar dependências nem código do gerador.
const fs = require("node:fs");
const path = require("node:path");
const repository = "milton-bolonha/ai-blog";
const api = "https://api.github.com/graphql";
const oid = /^[a-f0-9]{40}$/;

function ensure(condition, message = "Artigo ou capa inválidos. Entrega interrompida.") {
  if (!condition) throw new Error(message);
}

// Valores emitidos em uma linha. Uma aspa aberta não pode englobar draft.
function scalar(value) {
  if (!value) return false;
  if (value.startsWith("'")) return /^'(?:[^']|'')*'$/.test(value);
  if (value.startsWith('"')) return /^"(?:[^"\\]|\\.)*"$/.test(value);
  return !/^[\s[\]{}!&*|>#%@`]|^[-?:](?:\s|$)|:\s/.test(value);
}

function checkArticle(bytes, slug, env) {
  const markdown = bytes.toString("utf8");
  ensure(Buffer.from(markdown).equals(bytes) && !/[<>\u2028\u2029]|(?!\n)\p{Cc}/u.test(markdown));
  const end = markdown.indexOf("\n---\n", 4);
  ensure(markdown.startsWith("---\n") && end > 4 && markdown.slice(end + 5).trim());

  // Somente o formato de linhas emitido por article.cjs. Chaves citadas,
  // mesclas, diretivas e campos repetidos não pertencem a esse formato.
  const fields = new Map();
  const allowed = new Set(["title", "description", "date", "author", "authorType", "categories",
    "tags", "layout", "image", "imageAlt", "featuredPost", "draft", "faq", "adsRequest", "adsMarket", "adsLanguage"]);
  let parent;
  for (const line of markdown.slice(4, end).split("\n")) {
    if (line.startsWith("  ")) {
      if (parent === "faq") ensure(scalar(/^  (?:- question|  answer): (.+)$/.exec(line)?.[1]));
      else ensure(["tags", "categories"].includes(parent) && scalar(/^  - (.+)$/.exec(line)?.[1]));
      continue;
    }
    const field = /^([a-zA-Z]+):(?: (.+))?$/.exec(line);
    ensure(field && allowed.has(field[1]) && !fields.has(field[1]));
    parent = field[1];
    ensure(["categories", "tags", "faq"].includes(parent) ? field[2] === undefined : scalar(field[2]));
    fields.set(parent, field[2]);
  }
  const id = fields.get("adsRequest") || "";
  const publish = fields.get("draft") === "false";
  ensure(fields.get("draft") === "true" || (publish && env.GITHUB_EVENT_NAME === "schedule" &&
    env.CMYK_ADS_AUTO_PUBLISH === "true" && /^agenda-\d{8}-\d{4}$/.test(id)));
  ensure(/^[a-zA-Z0-9-]{1,90}$/.test(id) && fields.get("layout") === "post");
  ensure(fields.size === allowed.size && fields.get("image") === "/blog/posts/capas/" + slug + ".jpg");
  const alt = fields.get("imageAlt");
  ensure(alt && alt.length <= 250 && /\p{L}{3}/u.test(alt) && !/^(null|true|false)$/i.test(alt));
  // js-yaml pode citar um código como NO (Noruega) para distingui-lo de um booleano.
  const market = fields.get("adsMarket")?.replace(/^'([A-Z]{2})'$/, "$1");
  const language = fields.get("adsLanguage");
  ensure(/^[A-Z]{2}$/.test(market) && /^(pt|es|en)-[A-Z]{2}$/.test(language) && language.endsWith("-" + market));
  return { market, language, publish };
}

// Examina os segmentos até o início da varredura, sem decodificar pixels no job de escrita.
function checkJpeg(bytes) {
  ensure(bytes.length >= 32 && bytes.readUInt16BE(0) === 0xffd8 && bytes.readUInt16BE(bytes.length - 2) === 0xffd9);
  let frame = false;
  for (let at = 2; at + 4 < bytes.length - 2;) {
    ensure(bytes[at] === 0xff);
    const marker = bytes[at + 1], length = bytes.readUInt16BE(at + 2);
    ensure(length >= 2 && at + length + 2 < bytes.length - 2);
    if (marker === 0xc0 || marker === 0xc2) {
      ensure(!frame && length === 17 && bytes[at + 4] === 8 && bytes.readUInt16BE(at + 5) === 630 &&
        bytes.readUInt16BE(at + 7) === 1200 && bytes[at + 9] === 3);
      frame = true;
    } else if (marker === 0xda) {
      ensure(frame && length >= 8);
      return;
    }
    at += length + 2;
  }
  ensure(false);
}

function files(folder, slug) {
  try {
    ensure(typeof folder === "string" && folder && fs.lstatSync(folder).isDirectory());
    const names = fs.readdirSync(folder);
    ensure(names.length === 2);
    const read = (name, limit) => {
      ensure(names.includes(name));
      const file = path.join(folder, name);
      const stat = fs.lstatSync(file);
      ensure(stat.isFile() && stat.nlink === 1 && stat.size > 0 && stat.size <= limit);
      const bytes = fs.readFileSync(file);
      ensure(bytes.length === stat.size);
      return bytes;
    };
    return { article: read(slug + ".md", 90000), image: read(slug + ".jpg", 500 * 1024) };
  } catch {
    throw new Error("A entrega exige somente o artigo .md e a capa .jpg com o mesmo nome, dentro dos limites.");
  }
}

const inspect = `query InspectAdsPost($settings: String!, $post: String!, $cover: String!) {
  repository(owner: "milton-bolonha", name: "ai-blog") {
    ref(qualifiedName: "refs/heads/cmyk") { name target { oid } }
    settings: object(expression: $settings) { ... on Blob { isTruncated text } }
    post: object(expression: $post) { oid }
    cover: object(expression: $cover) { oid }
  }
}`;
const create = `mutation DeliverAdsPost($input: CreateCommitOnBranchInput!) {
  createCommitOnBranch(input: $input) { commit { oid } ref { name target { oid } } }
}`;

function authorize(snapshot, head, article) {
  ensure(snapshot?.ref?.name === "cmyk" && snapshot.ref.target?.oid === head,
    "A cmyk mudou durante a geração. Revise a pauta antes de repetir.");
  ensure(snapshot.post === null && snapshot.cover === null,
    "Artigo ou capa já existem, ou a consulta não confirmou a ausência. Nenhum arquivo substituído.");
  const settings = snapshot.settings;
  ensure(settings?.isTruncated === false && typeof settings.text === "string" && settings.text.length <= 90000);
  let config;
  try {
    config = JSON.parse(settings.text);
  } catch {
    throw new Error("Configuração editorial inválida na cmyk.");
  }
  ensure(config?.enabled === true && config.market === article.market && config.language === article.language,
    "Confira a ativação, o país e o idioma em Ads Post na cmyk.");
  ensure(!article.publish || (config.scheduleEnabled === true && config.autoPublish === true),
    "A publicação automática da agenda está desativada.");
}

async function deliver(env, request = fetch) {
  const { ADS_HEAD: head, ADS_SLUG: slug, ADS_FILES: folder, CMYK_WRITE_TOKEN: token } = env;
  ensure(env.GITHUB_ACTIONS === "true" && env.GITHUB_REPOSITORY === repository &&
    env.GITHUB_REF === "refs/heads/master" && ["workflow_dispatch", "schedule"].includes(env.GITHUB_EVENT_NAME),
    "Origem não autorizada para entrega.");
  ensure(typeof token === "string" && /^\S+$/.test(token), "Configure CMYK_WRITE_TOKEN no job de entrega.");
  ensure(typeof head === "string" && oid.test(head));
  ensure(typeof slug === "string" && slug.length <= 140 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug));
  const { article, image } = files(folder, slug);
  const meta = checkArticle(article, slug, env);
  checkJpeg(image);

  const send = async (query, variables) => {
    try {
      const response = await request(api, {
        method: "POST", redirect: "error", signal: AbortSignal.timeout(15000),
        headers: { Accept: "application/vnd.github+json", Authorization: "Bearer " + token,
          "Content-Type": "application/json" },
        body: JSON.stringify({ query, variables }),
      });
      if (response.status === 200) {
        const result = await response.json();
        if (result.data && (!("errors" in result) || (Array.isArray(result.errors) && !result.errors.length))) return result.data;
      }
    } catch {
      // Nunca expor erro bruto, cabeçalhos, resposta ou Markdown nos logs.
    }
    throw new Error(query === inspect ? "Falha ao consultar a branch cmyk." :
      "Criação não confirmada. Confira o artigo, a capa e as permissões na cmyk antes de repetir.");
  };

  const post = "content/posts/" + slug + ".md", cover = "content/public/posts/capas/" + slug + ".jpg";
  const snapshot = await send(inspect, {
    settings: head + ":content/settings/adsPost.json", post: head + ":" + post, cover: head + ":" + cover,
  });
  authorize(snapshot.repository, head, meta);
  // O GitHub recusa a operação inteira se a branch avançar entre a leitura e a escrita.
  const result = await send(create, { input: {
    branch: { repositoryNameWithOwner: repository, branchName: "cmyk" },
    expectedHeadOid: head,
    message: { headline: meta.publish ? "Publicar artigo e capa do Ads Post" : "Criar rascunho e capa do Ads Post" },
    fileChanges: { additions: [
      { path: post, contents: article.toString("base64") },
      { path: cover, contents: image.toString("base64") },
    ] },
  } });
  const written = result.createCommitOnBranch;
  const sha = written?.commit?.oid;
  ensure(typeof sha === "string" && oid.test(sha) && sha !== head && written.ref?.name === "cmyk" &&
    written.ref.target?.oid === sha, "Criação não confirmada. Confira a cmyk antes de repetir.");
}

if (require.main === module) {
  deliver(process.env).catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}

module.exports = { deliver };
