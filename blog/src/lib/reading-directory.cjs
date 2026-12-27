const { siteUrl } = require("./blog-settings.cjs");
const { slugify } = require("./utils.js");

const subjectPattern = "^[A-Za-zÀ-ÖØ-öø-ÿ0-9][A-Za-zÀ-ÖØ-öø-ÿ0-9 -]*$";
const validSubject = new RegExp(subjectPattern);
const subjectLimit = 60;

function createReadingTool(articles, levels, tutorials) {
  const levelIds = levels.map(level => level.slug);
  const properties = {
    nivel: {
      type: "string", enum: levelIds,
      description: "Nível de leitura. Omita para consultar todos os níveis.",
    },
    assunto: {
      type: "string", minLength: 1, maxLength: subjectLimit, pattern: subjectPattern,
      description: "Palavras-chave do tema, como sangria, cor ou imposição. Não informe dados pessoais.",
    },
  };
  return {
    name: "localizar_leitura",
    description: tutorials
      ? "Localiza até cinco tutoriais sobre arte-final e fechamento de arquivos, na ordem de aprendizado."
      : "Localiza até cinco artigos sobre pré-impressão e produção gráfica, na ordem da trilha de leitura.",
    inputSchema: { type: "object", properties, additionalProperties: false },
    execute(input) {
      if (!input || typeof input !== "object" || Array.isArray(input) ||
          ![Object.prototype, null].includes(Object.getPrototypeOf(input)) ||
          Object.keys(input).some(key => !Object.hasOwn(properties, key))) {
        throw new TypeError("Informe somente nível e assunto.");
      }
      if (Object.hasOwn(input, "nivel") && !levelIds.includes(input.nivel)) {
        throw new TypeError("Escolha um nível disponível nesta página.");
      }
      let terms = [];
      if (Object.hasOwn(input, "assunto")) {
        const { assunto } = input;
        if (typeof assunto !== "string" || assunto.length > subjectLimit || !validSubject.test(assunto)) {
          throw new TypeError("Use palavras-chave curtas para pesquisar.");
        }
        terms = slugify(assunto).split("-");
      }

      const leituras = [];
      for (const { title, level, slug } of articles) {
        if (input.nivel && level !== input.nivel) continue;
        if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) continue;
        if (terms.length) {
          const keywords = (slugify(title) + "-" + slug).split("-");
          if (!terms.every(term => keywords.includes(term))) continue;
        }
        leituras.push({ titulo: title, nivel: level, url: siteUrl + "/" + slug + "/" });
        if (leituras.length === 5) break;
      }
      return { leituras };
    },
  };
}

// The view and its tool share the same public entries and tutorial order.
function readingDirectory(entries, levels, tutorials) {
  const articles = tutorials
    ? entries.filter(post => post.tutorial).map((post, index) => ({ ...post, position: index + 1 }))
    : entries;
  const activeLevels = levels.filter(level => articles.some(post => post.level === level.slug));
  const tool = activeLevels.length ? createReadingTool(articles, activeLevels, tutorials) : null;
  return { articles, activeLevels, tool };
}

module.exports = { readingDirectory };
