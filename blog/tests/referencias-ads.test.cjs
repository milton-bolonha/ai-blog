const test = require("node:test");
const assert = require("node:assert/strict");
const { readReferences } = require("../../crm/inteligencia/referencias.ts");
const site = "https://example.test";
const row = {
  fonte: "meta", id: "12345", title: "Impressão de cartões", advertiser: "Exemplo",
  selected: true, url: "https://example.invalid/?token=nao-exibir", secret: "campo-privado"
};
const file = {
  site, market: "BR", mode: "pesquisa", source: "meta", started: "2027-01-01T12:00:00Z",
  matches: [row], other: [{ ...row, title: "Outro serviço", id: "11111", selected: false }],
  request: { theme: "cartões" }, adsWithText: 2
};
const read = fields => readReferences({ ...file, ...fields }, site, "BR");

test("Anúncios pesquisados · mostra somente os campos de leitura e reconstrói links conhecidos", () => {
  const result = read({});
  assert.equal(result.matches.length, 1);
  assert.equal(result.other.length, 1);
  assert.equal(result.matches[0].href, "https://www.facebook.com/ads/library/?id=12345");
  assert.equal(result.term, "cartões");
  assert.doesNotMatch(JSON.stringify(result), /nao-exibir|campo-privado/);
});

test("Anúncios pesquisados · aceita arquivo antigo sinalizado, coleção vazia e arquivo público", () => {
  const id = "e28fdd21-49a1-4a49-bfee-6ac8c5e8092a";
  const result = read({ site: undefined, source: "publico", matches: [{ ...row, id }] });
  assert.equal(result.legacy, true);
  assert.equal(result.matches[0].href, "https://www.adsrepository.com/ads/" + id);
  assert.equal(result.other[0].href, undefined);
  assert.equal(read({ matches: [], other: [], adsWithText: 0 }).matches.length, 0);
});

test("Anúncios pesquisados · rejeita outro site ou país, notícias e campos não confiáveis", () => {
  for (const overrides of [
    { site: site + ".invalid" }, { market: "MX" }, { mode: "noticias" },
    { started: "ontem" }, { source: "portais" }, { matches: {} }, { adsWithText: 0 },
    { matches: Array(200).fill(row), adsWithText: 201 }
  ]) assert.equal(read(overrides), null);
  const result = read({
    matches: [{ ...row, title: "<script>teste</script>" }],
    other: [{ ...row, text: "Bearer segredo", advertiser: "token=teste", id: "12345#token" }]
  });
  assert.equal(result.ignored, 1);
  assert.equal(result.other[0].href, undefined);
  assert.doesNotMatch(JSON.stringify(result), /segredo|token|script/);
});
