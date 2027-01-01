// Diagnóstico local. Não lê .env.local, não consulta fontes e não reserva IA.
const path = require("node:path");
const fs = require("node:fs");
const { settings, validateSettings, check, EditorialError, root, brief } = require("./settings.cjs");
const host = require("./host.cjs");
const { enabledSources } = require("./sources.cjs");
const { isAdSource } = require("./source-catalog.cjs");
const { categories, author, cover, filters, blogPath, coverPath } = require("./profile.cjs");
const { key } = require("./selection.cjs");
const { catalog } = require("./article.cjs");

function validateProfile(config) {
  const { business, ai } = host;
  check(business.brandName?.trim() && business.brandDescription?.trim() && Array.isArray(business.brandKeywords),
    "Complete brandName, brandDescription e brandKeywords no cadastro público.");
  check(ai.gptModel?.trim() && ai.body?.trim(), "Confira gptModel e body na configuração de IA.");
  check(author?.trim() && categories.length && categories.every(c => c.trim()), "Confira autor e categorias do perfil.");
  check([blogPath, coverPath].every(p => /^\/(?:[a-z0-9-]+\/)*$/.test(p)), "Confira os caminhos do blog e das capas.");
  check(config.themes.map(key).some(t => filters.inScope(t) && !filters.unwanted.test(t)),
    "Nenhum tema passa pelo filtro do projeto. Confira themes e filters.");
  check(enabledSources({ ...config, enabled: true }).some(isAdSource), "Selecione uma fonte de anúncios.");
  const images = [...cover.art, cover.general];
  for (const image of images) {
    const file = path.resolve(root, image.file);
    check(fs.statSync(file, { throwIfNoEntry: false })?.isFile() &&
      (image[config.language.slice(0, 2)] || image[cover.defaultLanguage])?.trim(),
      "Confira a ilustração local e sua descrição no perfil da capa.");
  }
  return { images: images.length, categories: categories.length };
}

function validateProject() {
  validateSettings(settings);
  brief(settings);
  const profile = validateProfile(settings);
  const entries = catalog(new Date());
  return { ...profile, entries: entries.length };
}

if (require.main === module) {
  try {
    const counts = validateProject();
    console.log("Ads Post · configuração local válida · " + counts.entries + " itens no acervo · " +
      counts.categories + " categorias · " + counts.images + " ilustrações");
    console.log("Credenciais, conexão, IA e publicação não foram testadas.");
  } catch (error) {
    console.error(error instanceof EditorialError ? error.message : "Confira o perfil, os arquivos do projeto e o acervo.");
    process.exitCode = 1;
  }
}
module.exports = { validateProject, validateProfile };
