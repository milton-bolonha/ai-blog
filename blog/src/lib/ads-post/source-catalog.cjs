// O CMS e o gerador compartilham os mesmos identificadores e tipos de evidência.
const catalog = {
  meta: ["Meta Ad Library", "anuncio"],
  google: ["Google Ads Transparency Center", "anuncio"],
  linkedin: ["LinkedIn Ad Library", "anuncio"],
  tiktok: ["TikTok Commercial Content", "anuncio"],
  tiktokTop: ["TikTok Top Ads", "inspiracao"],
  youtube: ["YouTube com promoção declarada", "promocao"],
  youtubeGeral: ["YouTube geral", "video"],
  portais: ["Portais e entidades gráficas", "conteudo"],
  searchConsole: ["Search Console", "consulta"],
  keywordPlanner: ["Planejador de palavras-chave", "palavra-chave"],
};

const sources = Object.freeze(Object.keys(catalog));
const sourceLabels = Object.freeze(Object.fromEntries(sources.map(name => [name, catalog[name][0]])));
const sourceType = name => catalog[name]?.[1];
const isAdSource = name => sourceType(name) === "anuncio";
const isVideoSource = name => ["promocao", "video"].includes(sourceType(name));

module.exports = { sources, sourceLabels, sourceType, isAdSource, isVideoSource };
