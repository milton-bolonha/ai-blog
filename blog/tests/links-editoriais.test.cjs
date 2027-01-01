const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { parse } = require("node-html-parser");
const { renderEditorialHtml } = require("../src/lib/markdownToHtml.mjs");
const { readMDFiles } = require("../src/lib/read-editorial-files.mjs");
const { publicArticles } = require("../../.workspace/scripts/multicanal.cjs");

const posts = publicArticles(readMDFiles(path.join(__dirname, "../../content/posts"), "post"), undefined, Date.now());
const bySlug = new Map(posts.map(post => [post.slug, post.content]));

function checkLinks(slug, routes) {
  assert.ok(bySlug.has(slug), "Confira a publicação de " + slug);
  const article = parse(renderEditorialHtml(bySlug.get(slug)));
  const links = new Set(article.querySelectorAll("a[href]").filter(a => a.text.trim()).map(a => a.getAttribute("href")));
  for (const route of routes) {
    assert.ok(links.has(route), slug + " precisa orientar o leitor até " + route);
    if (route.startsWith("/blog/") && !route.startsWith("/blog/workshop/")) {
      assert.ok(bySlug.has(route.split("/")[2]), "Destino indisponível " + route);
    }
  }
}

// Verifique o percurso editorial no próprio texto. Uma sugestão lateral pode mudar a cada visita.
test("Do miolo ao workshop de capa dura, a ligação explica onde praticar", () => {
  checkLinks("medidas-da-capa-aberta-de-livro", ["/blog/capa-dura-virada-e-canaleta/", "/apps/livro/"]);
  checkLinks("capa-dura-virada-e-canaleta", ["/blog/calcular-lombada-de-livro/", "/blog/workshop/capa-dura/"]);
  checkLinks("calcular-lombada-de-livro", ["/apps/livro/", "/blog/medidas-da-capa-aberta-de-livro/"]);
});

test("Tiragem, fechamento e acabamento encaminham à prática específica do pedido", () => {
  checkLinks("offset-ou-digital-tiragem", ["/blog/ordem-de-producao-grafica/", "/apps/op/"]);
  checkLinks("pdf-x-para-impressao", ["/blog/workshop/exportar-pdf-x/", "/apps/preflight/"]);
  checkLinks("sangria-corte-margem-de-seguranca", ["/apps/modelagem/", "/catalogo/kit-completo/"]);
  checkLinks("imposicao-quantas-pecas-cabem-na-folha", ["/apps/imposicao/", "/catalogo/kit-premium/"]);
  checkLinks("faca-de-corte-e-vinco-embalagem", ["/blog/rotulo-adesivo-faca-de-corte/"]);
  checkLinks("formato-a4-e-fracao-f4", ["/blog/impressora-a3-epson-l8180-canon-ix6810/"]);
});
