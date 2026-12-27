// Só pares completos de texto simples chegam à página e aos dados estruturados.
function editorialFaq(entries) {
  const items = [];
  const seen = new Set();
  if (!Array.isArray(entries)) return items;
  for (const entry of entries) {
    if (typeof entry?.question !== "string" || typeof entry.answer !== "string") continue;
    const question = entry.question.trim();
    const answer = entry.answer.trim();
    const key = question.toLocaleLowerCase("pt-BR").replace(/\s+/g, " ");
    if (!question || !answer || seen.has(key)) continue;
    seen.add(key);
    items.push({ question, answer });
  }
  return items;
}

module.exports = { editorialFaq };
