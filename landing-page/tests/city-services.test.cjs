const assert = require("node:assert/strict");
const test = require("node:test");
const yaml = require("js-yaml");
const decap = require("../../blog/src/lib/prompt-digestion/bin/decap");
const { directory, validateDirectory, indexableCityIds } = require("../src/lib/city-directory.cjs");
if (!process.features.typescript) require("tsx/cjs");
const {
  cities, cityServices, cityByNameOrId, cityPath, inquiryFor, inquiryFromQuery, otherLocation,
} = require("../src/lib/city-services.ts");
const { contactProducts } = require("../src/lib/contacts.ts");

test("Decap edita a configuração consumida pelos destinos e oferece os produtos reais do formulário", () => {
  const config = yaml.load(decap("site", "https://example.org", "cloud", "key", "/logo.svg"));
  const files = config.collections.find(c => c.name === "settings").files;
  const entry = files.find(f => f.name === "cities");
  assert.equal(entry.file, "landing-page/content/cities.json");
  const field = (parent, name) => parent.fields.find(f => f.name === name);
  const destination = field(entry, "cities");
  assert.equal(field(destination, "indexable").default, false);
  assert.equal(field(destination, "localDetails").required, false);
  assert.deepEqual(field(destination, "serviceIds").options.map(o => o.value), directory.services.map(s => s.id));
  assert.deepEqual(field(field(entry, "services"), "product").options.map(o => o.value), contactProducts.map(p => p.slug));
  const google = field(files.find(f => f.name === "integrations"), "googleIntegration");
  assert.equal(field(google, "gtmID").required, false);
  assert.equal(field(google, "gaID").required, false);
});

test("cada combinação preserva cidade, serviço, assunto e mensagem no contato", () => {
  const ids = new Set();
  for (const city of cities) {
    assert.equal(cityByNameOrId(city.name), city);
    assert.equal(cityByNameOrId(city.id), city);
    assert.equal(cityPath(city), "/cities/" + city.id + "/");
    assert.ok(cityServices(city).length);
    for (const service of cityServices(city)) {
      const inquiry = inquiryFor(city, service);
      const url = new URL(inquiry.url, "https://example.org");
      assert.equal(url.pathname, "/contato/");
      assert.deepEqual(inquiryFromQuery(Object.fromEntries(url.searchParams)), inquiry);
      assert.ok(inquiry.message.includes(city.name) && inquiry.message.includes(service.name));
      assert.ok(inquiry.subject.includes(city.name) && inquiry.subject.includes(service.name));
      assert.ok(!ids.has(inquiry.id));
      ids.add(inquiry.id);
    }
  }
});

test("restrição por destino, erros de cadastro, parâmetros forjados e troca de produto", () => {
  const service = directory.services[0];
  const city = { id: "teste", name: "Teste", serviceIds: [service.id] };
  assert.deepEqual(cityServices(city), [service]);
  assert.deepEqual(cityServices({ ...city, serviceIds: [] }), directory.services);
  assert.throws(() => validateDirectory({ ...directory, cities: [city, city] }), /identificadores/);
  for (const patch of [{ id: "../rota" }, { id: "outra" }, { serviceIds: ["invalido"] }]) {
    assert.throws(() => validateDirectory({ ...directory, cities: [{ ...city, ...patch }] }));
  }
  const params = { cidade: cities[0].id, servico: service.id, produto: service.product };
  for (const patch of [{ cidade: "texto livre" }, { cidade: [params.cidade] }, { servico: "<b>" }, { produto: "outra-oferta" }]) {
    assert.equal(inquiryFromQuery({ ...params, ...patch }), undefined);
  }
  assert.equal(otherLocation("São José dos Campos, SP"), "São José dos Campos, SP");
  for (const value of ["https://site.test", "Bairro\r\nCópia", "Rua 123", ["Recife"], "<script>"]) {
    assert.equal(otherLocation(value), "");
  }
});

test("indexação exige aprovação e dados próprios em vez de texto repetido ou troca de cidade", () => {
  const sample = [
    { id: "a", name: "Aldeia", localDetails: "Condições de participação em Aldeia", indexable: true },
    { id: "b", name: "Outra", localDetails: "Condições de participação em Outra.", indexable: true },
    { id: "c", name: "Vila", localDetails: "Consulte o horário.", indexable: false },
    { id: "d", name: "Serra", localDetails: "   ", indexable: true },
    { id: "e", name: "Campo", localDetails: "Inscrição para o encontro da turma da manhã.", indexable: true },
  ];
  assert.deepEqual([...indexableCityIds(sample)], ["e"]);
});
