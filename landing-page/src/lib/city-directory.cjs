// Um mesmo cadastro para a geração estática, o formulário e o sitemap.
const directory = require("../../content/cities.json");
const { pricingSection } = require("../../content/home/pricing.json");
const products = new Set(["arte-final-para-designers", ...pricingSection.plans.map(plan => plan.slug)]);
const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const plain = (text, max) => typeof text === "string" && text.trim() && text.length <= max && !/[<>\r\n]/.test(text);
const normalized = text => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]/g, "");

function identifiers(entries) {
  if (!Array.isArray(entries) || !entries.length) throw new Error("Preencha as cidades e os serviços da escola.");
  const ids = new Set();
  for (const entry of entries) {
    if (!plain(entry.id, 80) || !slug.test(entry.id) || ids.has(entry.id) || !plain(entry.name, 100)) {
      throw new Error("Confira nomes e identificadores únicos em cities.json.");
    }
    ids.add(entry.id);
  }
  return ids;
}

function validateDirectory({ cities, services }) {
  if (identifiers(cities).has("outra")) throw new Error("O identificador outra é reservado.");
  const ids = identifiers(services);
  for (const service of services) {
    if (!products.has(service.product) || !plain(service.description, 360)) {
      throw new Error("Confira o produto e a descrição do serviço " + service.id);
    }
  }
  for (const { id, serviceIds, localDetails } of cities) {
    if (serviceIds != null && (!Array.isArray(serviceIds) || serviceIds.some(value => !ids.has(value)))) {
      throw new Error("Confira os serviços selecionados para " + id);
    }
    if (localDetails && (typeof localDetails !== "string" || localDetails.length > 2000 || /[<>]/.test(localDetails))) {
      throw new Error("Use texto simples com até 2.000 caracteres nas informações de " + id);
    }
  }
}

function indexableCityIds(cities) {
  // Iguala textos que apenas substituem o nome da cidade.
  const keys = cities.map(city => normalized(city.localDetails || "").replaceAll(normalized(city.name), ""));
  const unique = new Set(), repeated = new Set();
  for (const key of keys) {
    if (unique.has(key)) repeated.add(key);
    unique.add(key);
  }
  return new Set(cities.filter((city, i) =>
    city.indexable === true && keys[i] && !repeated.has(keys[i])
  ).map(city => city.id));
}

validateDirectory(directory);
module.exports = { directory, validateDirectory, indexableCityIds };
