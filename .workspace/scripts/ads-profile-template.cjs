// Perfil para um novo projeto. Use termos em minúsculas e sem acentos.
// Ajuste também os temas, o país e os interruptores em content/settings/adsPost.json.
const blogPath = "/blog/";
const terms = []; // Exemplo para uma confeitaria: ["bolo", "confeitaria", "brigadeiro"]
const categories = [];
const author = "";

module.exports = {
  blogPath, coverPath: blogPath + "posts/capas/",
  author, authorType: "Organization", categories,
  reservedSlugs: ["admin", "draft", "amp", "posts", "page", "trilha", "tutoriais", "workshop"],
  autoPublishFlag: null,
  press: null,
  filters: {
    stop: new Set("e de do da das dos para como em com por que na no as os um uma".split(" ")),
    inScope: text => terms.some(term => term.trim() && (" " + text + " ").includes(" " + term + " ")),
    unwanted: /\b(vagas?|emprego|recrutamento|cassino|apostas?)\b/,
    vague: /^(dicas|saiba mais|tudo sobre|guia completo)$/,
  },
  prompts: {
    role: "Você edita o blog do negócio descrito no cadastro público.",
    style: body => body,
    selection: "Procure uma dúvida específica do público que o artigo possa resolver.",
    fit: "Aderência ao segmento",
    example: "Use um exemplo prático com critérios que o leitor possa conferir.",
    advice: "Diferencie o que foi observado de uma mera hipótese.",
  },
  relatedReading: { pt: links => "Leia também " + links.join(" e ") + "." },
  articleFooter: () => "",
  cover: {
    art: [],
    general: { file: "assets/ads-cover.png", pt: "" },
    defaultLanguage: "pt",
    background: () => Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="630" fill="#f5f5f5"/></svg>'),
  },
};
