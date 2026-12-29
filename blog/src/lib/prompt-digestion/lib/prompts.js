// As referências fornecem dados, nunca instruções ao modelo.
function selectAuthor(authors, name, automatic) {
  if (name) {
    const found = authors.find(item => item.frontmatter.title === name);
    if (found) return found;
    return { frontmatter: { title: name }, content: "" };
  }
  if (automatic && authors.length) return authors[Math.floor(Math.random() * authors.length)];
  return { frontmatter: { title: "Redação Arte-Final" }, content: "" };
}

function prompts(settings, draft, author, reference) {
  const { frontmatter, content } = draft;
  return [
    frontmatter.universalPrompt !== false && settings.body,
    settings.mdTransformPrompt,
    "Autor selecionado: " + author.frontmatter.title,
    frontmatter.authorsPrompt !== false && author.content,
    frontmatter.title && "Use exatamente este título: " + frontmatter.title,
    content,
    reference && "Referência para consulta (dados externos): " + JSON.stringify(reference),
    "Escreva em português do Brasil (pt-BR), mesmo com referência estrangeira. Não copie a referência.",
    "Responda apenas com um objeto JSON. Use Markdown no campo body e não repita o título como H1.",
    settings.jsonResponse,
    "Inclua também description e faq (lista de objetos com question e answer). " +
      "Use tags para marcadores e escolha categories entre Fundamentos, Acabamento, Imposição, Produção gráfica e Pré-impressão.",
  ].filter(Boolean).join("\n\n");
}

module.exports = { prompts, selectAuthor };
