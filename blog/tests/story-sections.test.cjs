const assert = require("node:assert/strict");
const test = require("node:test");
const { storyContent, storySections } = require("../src/lib/prompt-digestion/lib/storySections");

test("cada H2 útil gera uma página independente da quantidade de imagens", () => {
  const sections = storySections({
    frontmatter: { title: "Impressão de cartões", image: "capa.jpg" },
    headings: ["Impressão de cartões", "Cores", "Revisão", "Perguntas frequentes"],
    content: [
      "Introdução do guia.",
      "## **Cores**",
      "Confira as [tintas](/prova/) da capa.",
      "### Na impressão",
      "Confira o verso.",
      "## Revisão",
      "1. Compare a **prova** com o impresso.",
      "2. Avise o responsável.",
      "## Perguntas frequentes",
      "### Como aprovar a prova?",
      "Questão secundária.",
      "## Referências",
      "[Fonte](https://example.org)",
    ].join("\n\n"),
  });
  assert.deepEqual(sections, [
    { title: "Cores", text: "Confira as tintas da capa." },
    { title: "Revisão", text: "Compare a prova com o impresso." },
  ]);
});

test("imagem e legenda pertencem à seção correta, mesmo quando o título anterior não tem texto", () => {
  const sections = storySections({
    content: [
      "## Primeiro",
      "## Segundo",
      '<figure><img alt="Duas dobras" src="/dobras.png"><figcaption>Dobra na capa.</figcaption></figure>',
      "## Terceiro",
      "![Prova de impressão](prova.jpg)",
      "Observe a imagem de saída.",
      "## Quarto",
      "<table><tr><th>Peça</th><th>Cores</th></tr><tr><td>Capa</td><td>Quatro</td></tr></table>",
    ].join("\n\n"),
  });
  assert.deepEqual(sections, [
    { title: "Primeiro", text: "" },
    { title: "Segundo", text: "Dobra na capa.", image: "/dobras.png", alt: "Duas dobras" },
    { title: "Terceiro", text: "Observe a imagem de saída.", image: "prova.jpg", alt: "Prova de impressão" },
    { title: "Quarto", text: "Capa — Quatro" },
  ]);
});

test("descarta repetições, scripts, códigos e seções complementares sem reaproveitar a descrição", () => {
  const sections = storySections({
    frontmatter: { title: "Cadastro", description: "Visão geral." },
    content: [
      "## Cadastro",
      "Duplicado.",
      "## Projeto",
      "<script>PRIVADO</script>",
      "```sh\nnpm run teste\n```",
      "Execute `npm run teste` no terminal.",
      "Visão geral.",
      "Confira a capa.",
      "## PROJETO",
      "Duplicado.",
      "## FAQ",
      "Dúvidas.",
      "## Confirmação",
      "Confira a capa. **Valide** a dobra.",
    ].join("\n\n"),
  });
  assert.deepEqual(sections, [
    { title: "Projeto", text: "Confira a capa." },
    { title: "Confirmação", text: "Valide a dobra." },
  ]);
});

test("prioriza respostas e frases inteiras dentro dos limites de leitura", () => {
  const sections = storySections({
    content: [
      "## Exercício",
      "Como verificar a dobra?",
      "**Resposta esperada.** Abra a prova.",
      "## " + "Título ".repeat(15),
      "Palavra ".repeat(30) + "final. Confira as datas.",
      "## Texto longo",
      "Repetição ".repeat(40),
    ].join("\n\n"),
  });
  assert.equal(sections[0].text, "Abra a prova.");
  assert.equal(sections[1].text, "Confira as datas.");
  assert.match(sections[1].title, /Título…$/);
  assert.match(sections[2].text, /Repetição…$/);
  for (const { title, text } of sections) {
    assert.ok(title.length <= 80);
    assert.ok(text.length <= 145);
  }
});

test("aceita artigos antigos sem H2 e nunca inventa um conteúdo para seções vazias", () => {
  assert.deepEqual(storySections({ content: "" }), []);
  assert.deepEqual(storySections({ content: "Breve **resumo**." }), [{ title: "", text: "Breve resumo." }]);
  assert.deepEqual(storySections({ content: "Observação.", headings: ["Detalhe"] }),
    [{ title: "Detalhe", text: "Observação." }]);
  assert.deepEqual(storySections({ content: "### Conferência\n\nVerifique o papel." }),
    [{ title: "Conferência", text: "Verifique o papel." }]);
});

test("fechamento recupera uma orientação completa sem links, referências ou trechos já exibidos", () => {
  const result = storyContent({
    frontmatter: { description: "Confira a capa. Aprove a prova." },
    content: [
      "## Abra a prova",
      "Escolha a cor. Consulte a tiragem.",
      "Guarde os comprovantes. Confira a capa.",
      "Consulte a tiragem.",
      "Abra o [novo artigo](/blog/).",
      "Com essa informação, o pedido segue para a equipe.",
      "Texto sem pontuação",
      "## Fontes",
      "Material complementar.",
    ].join("\n\n"),
  });
  assert.deepEqual(result.sections, [{ title: "Abra a prova", text: "Escolha a cor. Consulte a tiragem." }]);
  assert.equal(result.conclusion, "Guarde os comprovantes.");
  assert.equal(storyContent({ content: "## Tamanho\n\nConfira o tamanho." }).conclusion, "");
});
