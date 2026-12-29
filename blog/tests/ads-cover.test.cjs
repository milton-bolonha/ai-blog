const { test } = require("node:test");
const assert = require("node:assert/strict");
const sharp = require("sharp");
const { createCover } = require("../src/lib/ads-post/cover.cjs");
const { postImagePath } = require("../src/lib/post-image.cjs");

const post = {
  title: "Como escolher o adesivo da vitrine?",
  slug: "adesivo-de-vitrine", category: "Pré-impressão", tags: ["Arte-final"],
  market: "BR", language: "pt-BR",
};

test("A capa editorial é local, reproduzível, sem rastreadores e pronta para o blog", async t => {
  t.mock.method(globalThis, "fetch", () => assert.fail("A capa não consulta imagens externas"));
  const { buffer, alt, image } = await createCover(post);
  const { format, width, height, exif } = await sharp(buffer).metadata();
  assert.deepEqual([format, width, height, exif], ["jpeg", 1200, 630, undefined]);
  assert.ok(buffer.length < 500000);
  assert.equal(image, "/blog/posts/capas/adesivo-de-vitrine.jpg");
  assert.equal(postImagePath(image), image);
  assert.match(alt, /estilete/);
  assert.deepEqual((await createCover(post)).buffer, buffer);
  assert.notDeepEqual((await createCover({ ...post, slug: "adesivo-para-loja" })).buffer, buffer);
});

test("Tema e idioma determinam a ilustração e a descrição sem reproduzir textos da fonte", async () => {
  const examples = [
    ["es-MX", "Encuadernación de libros", /Libro de tapa dura/],
    ["en-GB", "How to set up bleed", /Magnifier/],
    ["pt-BR", "Como exportar o PDF", /Diagramação/],
    ["pt-BR", "Prova de cor em CMYK", /Conta-fios/],
    ["pt-BR", "Escolha do papel", /pilha de papel/],
    ["pt-BR", '<a href="https://example.org/">Arte-final</a>', /Mesa digitalizadora/],
  ];
  for (const [language, title, alt] of examples) {
    const cover = await createCover({ ...post, language, market: language.slice(3), title, category: "Fundamentos" });
    assert.match(cover.alt, alt);
    assert.doesNotMatch(cover.alt, /[<>]|https?:/);
    assert.ok(cover.alt.length < 125);
  }
});

test("A capa não permite caminho ou URL no lugar do slug", async () => {
  for (const slug of ["", "../exemplo", "https://example.org/", "x.jpg", "x".repeat(141)]) {
    await assert.rejects(createCover({ ...post, slug }), /Slug inválido/);
  }
});
