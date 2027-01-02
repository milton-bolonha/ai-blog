// Importações estáticas para a Function. A CLI editorial também tem fontes pagas e redatores.
const { publicAds } = require("../../blog/src/lib/ads-post/public-ads.cjs");
const { enabledSources, isAdSource } = require("../../blog/src/lib/ads-post/source-catalog.cjs");
const { uniqueRecords } = require("../../blog/src/lib/ads-post/source-records.cjs");
const { validRegion } = require("../../blog/src/lib/post-region.cjs");
const { filters } = require("../../blog/src/lib/ads-post/profile.cjs");
const slugify = require("../../blog/src/lib/prompt-digestion/utils/slugify.js");

// A pesquisa da equipe não descarta peças fora da pauta editorial da escola.
const words = text => new Set(slugify(text).split("-").filter(w => w.length > 1 && !filters.stop.has(w)));

async function query(term, settings, get, now) {
  const { market, language } = settings;
  if (!validRegion(language, market)) throw Error("unsupported");
  const enabled = enabledSources(settings).filter(isAdSource);
  if (!settings.enabled || !settings.manualEnabled || !enabled.length) throw Error("disabled");
  const terms = [...words(term)];
  if (!terms.length) throw Error("unsupported");
  const { records } = await publicAds({ get, enabled, term, target: { market, language }, limit: 20, now });
  const matches = [], other = [];
  for (const { fonte, id, network, autor, titulo, texto } of uniqueRecords(records)) {
    const tokens = words(titulo + " " + texto);
    const bucket = terms.every(word => tokens.has(word)) ? matches : other;
    bucket.push({ fonte, id, network, advertiser: autor, title: titulo, text: texto });
  }
  return { matches, other };
}

module.exports = { query };
