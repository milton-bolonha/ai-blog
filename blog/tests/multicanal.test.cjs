const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const yaml = require("js-yaml");
const { parse } = require("node-html-parser");
const { generate } = require("../../.workspace/scripts/multicanal.cjs");

const slug = "calcular-lombada-de-livro";
const siteUrl = "https://escola.example";
const now = Date.parse("2030-10-14T00:00:00Z");
const body = "Uma folha do miolo de um livro tem duas páginas.\n\n## Confira os papéis\n\nCompare a espessura em duas amostras.\n";
const meta = {
  title: "Como medir a lombada de um livro?",
  description: "Compare papel e paginação antes da montagem.",
  date: "2030-10-13T20:00:00-03:00",
  layout: "post", draft: false,
  categories: ["Acabamento"], tags: ["capa dura", "livro"],
  faq: [{ question: "Qual papel usar?", answer: "Veja a ficha técnica do papel escolhido." }],
};

function setup(t) {
  const project = fs.mkdtempSync(path.join(os.tmpdir(), "multicanal-"));
  t.after(() => fs.rmSync(project, { recursive: true, force: true }));
  const out = path.join(project, ".build/multicanal");
  const settings = path.join(project, "content/settings");
  fs.mkdirSync(settings, { recursive: true });
  const business = values => fs.writeFileSync(path.join(settings, "business.json"), JSON.stringify({
    siteUrl, brandName: "Escola de testes", ...values,
  }));
  business();
  function write(id, values = {}, collection = "posts") {
    const directory = path.join(project, "content", collection);
    fs.mkdirSync(directory, { recursive: true });
    fs.writeFileSync(path.join(directory, id + ".md"), "---\n" + yaml.dump({ ...meta, ...values }) + "---\n" + body);
  }
  const read = name => fs.readFileSync(path.join(out, slug, name), "utf8");
  const run = id => generate({ project, now, slug: id });
  return { out, write, read, run, business };
}

test("multicanal · newsletter e seis redes, sem rede ou IA, com campanha por artigo", t => {
  const { out, write, read, run } = setup(t);
  t.mock.method(globalThis, "fetch", () => assert.fail("chamada de rede indevida"));
  write(slug);
  const { articles } = run(slug);
  assert.deepEqual(articles, [{ slug, title: meta.title, url: siteUrl + "/blog/" + slug + "/" }]);
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(out, "rodada.json"))).articles, articles);
  const channel = JSON.parse(read("canais.json"));
  const html = parse(read("newsletter.html"));
  const plain = read("newsletter.txt");
  assert.equal(html.querySelector("title").text, meta.title);
  assert.equal(channel.newsletter.subject, meta.title);
  assert.equal(channel.newsletter.preheader, meta.description);
  assert.equal(html.querySelector("h1").text, meta.title);
  assert.equal(html.querySelector("a").text, "Ler o artigo completo →");
  assert.match(plain, /Compare a espessura em duas amostras/);
  assert.match(plain, /Veja a ficha técnica/);
  assert.match(plain, /\/apps\/livro\//);
  const links = html.querySelectorAll("a").map(link => new URL(link.getAttribute("href").replaceAll("&amp;", "&")));
  assert.deepEqual(links.map(link => link.searchParams.get("utm_content")), ["article", "practice", "story"]);
  for (const link of links) {
    assert.equal(link.origin, siteUrl);
    assert.equal(link.searchParams.get("utm_source"), "newsletter");
    assert.equal(link.searchParams.get("utm_medium"), "email");
    assert.equal(link.searchParams.get("utm_campaign"), slug);
    assert.ok(plain.includes(link.href));
  }
  assert.equal(links[2].pathname, "/blog/amp/" + slug + ".stories.amp.html");
  assert.equal(channel.pinterest.image, siteUrl + "/blog/social/" + slug + "-vertical.png");
  assert.ok(channel.instagram.carousel.includes(meta.title));
  assert.match(channel.instagram.caption, /#capadura/);
  assert.ok(channel.shorts.narration.length >= 3);
  const copy = read("canais.md");
  for (const network of ["instagram", "linkedin", "facebook", "whatsapp", "pinterest", "youtube"]) {
    assert.ok(copy.includes("utm_source=" + network + "&utm_medium=social&utm_campaign=" + slug));
  }
  run(slug);
  assert.equal(read("canais.md"), copy, "uma nova geração não duplica uma campanha");
});

test("multicanal · exclui rascunhos, agendados, ocultos e páginas, inclusive por slug", t => {
  const { run, write, out } = setup(t);
  write("agendado", { date: "2030-10-13T21:00:01-03:00" });
  write("rascunho", { draft: true });
  write("oculto", { categories: ["Hide"] });
  write("privado", { public: false });
  write("inativo", { published: false });
  write("outra-pagina", { layout: "page" });
  write("pagina", {}, "pages");
  write("sem-indicacao", { draft: undefined });
  write(slug, { date: "2030-10-13T21:00:00-03:00" });
  assert.deepEqual(run().articles.map(item => item.slug), [slug]);
  assert.deepEqual(fs.readdirSync(out).sort(), [slug, "rodada.json"]);
  assert.throws(() => run("rascunho"), /público não encontrado/);
  assert.throws(() => run("agendado"), /público não encontrado/);
});

test("multicanal · rejeita slug e origem indevidos, texto editorial não vira HTML executável", t => {
  const { run, write, read, business } = setup(t);
  write(slug, { title: "<script>alert(1)</script> & teste", tags: ["<script>"], adsLanguage: "es-ES", adsMarket: "ES",
    faq: [{ question: "Exemplo", answer: '<img src="x" onerror="alert(1)">' }] });
  for (const id of ["../privado", "x.md", "pasta/slug", "a\\b", ".env", "CON"]) assert.throws(() => run(id), /slug/);
  for (const origin of ["javascript:x", "https://site.example/teste", "http://site.example", "https://a@site.example"]) {
    business({ siteUrl: origin });
    assert.throws(() => run(slug), /origem HTTPS/);
  }
  business({ brandName: "<svg onload=x>" });
  run(slug);
  const html = read("newsletter.html");
  assert.equal(parse(html).querySelectorAll("svg,script,img,iframe,form").length, 0);
  assert.match(html, /&lt;script&gt;alert/);
  assert.match(html, /lang="es-ES"/);
  assert.match(html, /Leer el artículo completo/);
});
