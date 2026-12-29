const { test } = require("node:test");
const assert = require("node:assert/strict");
const { filterRecords, rank } = require("../src/lib/ads-post/selection.cjs");
const { EditorialError } = require("../src/lib/ads-post/settings.cjs");
const { examples, offline } = require("./fixtures/ads.cjs");

const request = { requiredTerms: [], excludedTerms: [] };
const records = examples().flatMap(lot => lot.registros.map(row => ({
  tipo: "anuncio", fonte: lot.fonte, titulo: "", texto: "", categoria: "", ...row,
})));
const themes = ["Adesivo de vitrine"];
const { ads } = filterRecords(records, request, themes);
const options = { request, ads, context: [], inventory: [], maxCandidates: 3 };
const [candidate] = offline.choose(options);

test("ads · a pauta explícita prevalece sobre os temas rotativos e a lista vazia permite todo o setor", () => {
  const cover = { ...records[0], titulo: "Capa dura para livros", texto: "Encadernação artesanal" };
  const batch = [cover, ...records];
  assert.equal(ads.length, 3);
  assert.deepEqual(filterRecords(batch, request, ["Sangria", ...themes]).ads, ads);
  assert.equal(filterRecords(batch, request, []).ads.length, 4);
  assert.deepEqual(filterRecords(batch, { ...request, theme: "Capa dura" }, themes).ads, [cover]);
  assert.deepEqual(filterRecords(batch, { ...request, title: "Como preparar uma capa dura?" }, themes).ads, [cover]);
});

test("ads · conserva a diversidade e os limites após descartar peças e temas irrelevantes", () => {
  const repeat = (count, fn) => Array.from({ length: count }, (_, i) => fn(i));
  const many = repeat(30, i => ({ ...records[0], texto: "Modelo " + i }));
  const context = repeat(14, i => ({ ...records[1], tipo: "consulta", texto: "Adesivo de vitrine " + i }));
  const result = filterRecords([...many, ...many, ...context, records[1]], request, themes);
  assert.equal(result.ads.length, 12);
  assert.equal(result.context.length, 10);
  assert.equal(result.skipped.criativoRepetido, 30);
  assert.equal(result.ads[1].autor, records[1].autor);
});

test("ads · sugestões inválidas não derrubam as boas nem expõem valores rejeitados", () => {
  for (const invalid of [null, { ...candidate, scores: [31] }, { ...candidate, evidence: [ads.length] },
    { ...candidate, offer: "https://exemplo.test/privado" }]) {
    const result = rank([invalid, candidate], options);
    assert.equal(result.winner.index, 1);
    assert.equal(result.choices.length, 1);
    assert.equal(result.invalidChoices.length, 1);
    assert.equal(result.invalidChoices[0].index, 0);
    assert.doesNotMatch(JSON.stringify(result), /privado/);
  }
  assert.equal(rank([null], options).winner, undefined);
  assert.throws(() => rank({}, options), EditorialError);
  assert.throws(() => rank(Array(4).fill(candidate), options), EditorialError);
  assert.throws(() => rank([candidate], { ...options, inventory: null }), TypeError);
});

test("ads · a primeira sugestão rejeitada não bloqueia a mesma ideia com evidências melhores", () => {
  const rejected = { ...candidate, evidence: [0, 0] };
  const result = rank([rejected, candidate], options);
  assert.equal(result.choices[0].reason, "Faltam sinais independentes");
  assert.equal(result.winner.index, 1);
});

test("ads · em títulos repetidos vence a melhor nota e, no empate, a primeira ocorrência", () => {
  const lower = { ...candidate, title: candidate.title.toUpperCase(), scores: [25, 25, 20, 15, 5, 5, 5, 4] };
  const result = rank([lower, candidate, candidate], options);
  assert.equal(result.winner.index, 1);
  assert.deepEqual(result.choices.map(c => c.reason), ["Título repetido", undefined, "Título repetido"]);
});
