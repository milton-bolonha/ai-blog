const { withImpact } = require("./metrics.cjs");
const { normalize } = require("./sources-import.cjs");
const slugify = require("../prompt-digestion/utils/slugify");
const { check, line, EditorialError } = require("./settings.cjs");

const key = text => slugify(normalize(text)).replaceAll("-", " ");
const stop = new Set("as os ou no na nas nos um uma de da das do dos e em para antes que por como qual com ao se seu sua sem pelo pela el la las los una un en al para del por como que con and the on of in is for at to or how do you with".split(" "));
const words = text => new Set(key(text).split(" ").filter(w => w.length > 1 && !stop.has(w)));
const overlap = (a, b) => [...a].filter(w => b.has(w)).length;
const multilingual = /\b(printing|print|printers?|offset|packaging|die cuts?|bleed|binding|book covers?|bookbinding|stickers?|decals?|labels?|lamination|vector|flyers?|business cards?|color proof|colour proof|posters?|brochures?|impresion|impresos?|imprentas?|sangrado|tarjetas?|pegatinas?|etiquetas?|encuadernacion|folletos?|troquel|artes graficas|acabados?|carteles?)\b/;
const sector = /\b(arte final\w*|pre impressao|impressao|grafica[s]?|cmyk|offset|adesivos?|rotulos?|sangria|lombada|imposicao|laminacao|acabamento|encadernacao|verniz|papel|embalage\w*|preflight|pdf|capa dura|cartao de visita|vinco|folder|folhetos?|cartaz|banners?|panfletos?|brochura|tiragem|prova de cor|tipografia|fotolito)\b/;
const school = value => sector.test(value) || multilingual.test(value);
const unwanted = /\b(vagas?|contratando|curriculo|recrutamento|salario|oportunidade de emprego|cassino|apostas?|relogio de ponto|controle de ponto|ponto (no papel|eletronico|digital)|escala 5x2|jobs?|hiring|vacantes?|empleo|casino|betting|apuestas)\b/;
const vague = /^(dicas|saiba mais|tudo sobre|guia completo)$/;

function shareTopic(left, right) {
  const same = overlap(left, right);
  return same >= 1 && (same >= 2 || Math.min(left.size, right.size) === 1);
}

function related(a, b) {
  return shareTopic(words(a), words(b));
}

function topics(config, request, now) {
  const specified = request.theme || request.title;
  if (specified) return [specified.slice(0, 100)];
  const offset = Math.floor(now.getTime() / 86400000) % config.themes.length;
  return config.themes.slice(offset).concat(config.themes.slice(0, offset)).slice(0, config.maxThemes);
}

function matchesBrief(request, themes) {
  const explicit = request.theme || request.title;
  const subjects = (explicit ? [explicit] : themes).map(words);
  const excluded = request.excludedTerms.map(key);
  const required = request.requiredTerms.map(key);
  return text => {
    if (excluded.some(t => text.includes(t)) || required.some(t => !text.includes(t))) return false;
    if (!subjects.length) return true;
    const tokens = words(text);
    return subjects.some(subject => shareTopic(subject, tokens));
  };
}

function diverseAds(eligible, limit) {
  // Intercalar anunciantes antes de limitar, evitando que um lote monopolize a análise.
  const ordered = withImpact(eligible).sort((a, b) => (b.impact ?? 0) - (a.impact ?? 0));
  const byAuthor = Map.groupBy(ordered, r => key(r.autor));
  const ads = [];
  for (let i = 0; ads.length < eligible.length; i++) {
    for (const group of byAuthor.values()) {
      if (group[i]) ads.push(group[i]);
      if (ads.length === limit) return ads;
    }
  }
  return ads;
}

function filterRecords(records, request, themes = []) {
  const matches = matchesBrief(request, themes);
  const skipped = {}, eligible = [], context = [], seen = new Set();
  const count = reason => { skipped[reason] = (skipped[reason] || 0) + 1; };
  for (const row of records) {
    const text = key(row.titulo + " " + row.texto);
    if (!text) { count("semTexto"); continue; }
    if (unwanted.test(key(row.categoria) + " " + text)) { count("vagaOuOutroSetor"); continue; }
    if (!school(text)) { count("foraDaEscola"); continue; }
    if (!matches(text)) { count("foraDaPauta"); continue; }
    if (row.tipo !== "anuncio") { context.push(row); continue; }
    if (seen.has(text)) { count("criativoRepetido"); continue; }
    seen.add(text);
    eligible.push(row);
  }
  return { ads: diverseAds(eligible, 12), context: context.slice(0, 10), skipped };
}

function duplicate(title, inventory) {
  const slug = slugify(title);
  const tokens = words(title);
  return inventory.find(p => {
    if (slug === p.slug || slug === slugify(p.title)) return true;
    const other = words(p.title);
    return overlap(tokens, other) / Math.max(tokens.size, other.size, 1) >= 0.8;
  });
}

function independent(ads, context) {
  const authors = new Set(ads.map(r => key(r.autor)).filter(Boolean));
  const demand = context.some(r => r.fonte === "searchConsole" && ads.some(a =>
    related(r.titulo + " " + r.texto, a.titulo + " " + a.texto)));
  return { valid: authors.size >= 2 || (authors.size >= 1 && demand), points: (authors.size >= 2 ? 5 : 0) + (demand ? 5 : 0) };
}

const scoreLimits = [30, 25, 20, 15, 5, 5, 5, 5];

function editorialReason(choice, { request, inventory, ads }, independentSignals) {
  const { title, scores, relevance, attraction, evidence } = choice;
  const existing = duplicate(title, inventory);
  if (existing) return "Atualizar " + existing.slug;
  const normalized = key(title);
  if (ads.some(row => key(row.titulo) === normalized)) return "Título igual ao anúncio";
  if (title.length < 12 || /[\[\]\x60]|^#|^---/.test(title) || vague.test(normalized) ||
      !school(normalized) || unwanted.test(normalized) || !evidence.length ||
      (request.theme && !related(request.theme, title))) return "Título fora da pauta";
  if (!independentSignals) return "Faltam sinais independentes";
  if (scores.fit < 20 || scores.match < 15 || relevance < 75) return relevance < 55 ? "Descartar" : "Revisar aderência";
  if (!request.title && attraction < 14) return "Revisar título";
}

function evaluateCandidate(item, index, options) {
  check(item && typeof item === "object" && !Array.isArray(item), "Sugestão de título inválida.");
  const { request, ads, context } = options;
  const title = request.title || line(item.title, 140);
  const { evidence: refs, scores } = item;
  check(Array.isArray(refs) && refs.length <= ads.length && refs.every(i => Number.isInteger(i) && ads[i]),
    "A seleção citou um anúncio inexistente.");
  check(Array.isArray(scores) && scores.length === scoreLimits.length &&
    scores.every((n, i) => Number.isInteger(n) && n >= 0 && n <= scoreLimits[i]), "Notas editoriais inválidas.");

  const evidence = [...new Set(refs)].filter(i => related(title, ads[i].titulo + " " + ads[i].texto));
  const aligned = evidence.map(i => ads[i]);
  const signals = independent(aligned, context);
  const [fit, match, novelty, useful, ...appeal] = scores;
  const relevance = fit + match + novelty + useful + signals.points;
  const attraction = appeal.reduce((a, b) => a + b, 0);
  const measured = aligned.filter(ad => ad.impact !== undefined);
  const impact = measured.length ? Math.round(measured.reduce((sum, ad) => sum + ad.impact, 0) / aligned.length) : null;
  const score = Math.round((0.5 * relevance + 1.75 * attraction + 0.15 * (impact || 0)) * 10) / 10;
  const choice = {
    index, title, slug: slugify(title), score, impact, measured: measured.length, evidence, relevance, attraction, novelty,
    scores: { fit, match, novelty, useful, evidence: signals.points, appeal },
    offer: line(item.offer, 260), interest: line(item.interest, 260), format: line(item.format, 60),
    explanation: line(item.explanation, 380), promise: line(item.promise, 300),
  };
  return { ...choice, reason: editorialReason(choice, options, signals.valid) };
}

function compareChoices(a, b) {
  return b.score - a.score || b.attraction - a.attraction || b.relevance - a.relevance ||
    b.novelty - a.novelty || a.index - b.index;
}

function rank(raw, options) {
  check(Array.isArray(raw) && raw.length <= options.maxCandidates, "Quantidade de títulos inválida.");
  const choices = [], invalidChoices = [];
  for (const [index, item] of raw.entries()) {
    try {
      choices.push(evaluateCandidate(item, index, options));
    } catch (error) {
      if (!(error instanceof EditorialError)) throw error;
      invalidChoices.push({ index, reason: error.message });
    }
  }

  // A melhor versão válida tem preferência, mesmo que a IA a envie por último.
  const ranked = choices.filter(choice => !choice.reason).sort(compareChoices);
  const used = new Set();
  for (const choice of ranked) {
    const normalized = key(choice.title);
    if (used.has(normalized)) choice.reason = "Título repetido";
    used.add(normalized);
  }
  return { choices, invalidChoices, winner: ranked[0] };
}

module.exports = { topics, filterRecords, independent, duplicate, rank, related, key };
