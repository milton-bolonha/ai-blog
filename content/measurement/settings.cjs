// Só os identificadores públicos validados chegam aos dois frontends.
function measurementSettings(integration = {}, env = {}) {
  const valid = (id, pattern) => typeof id === "string" && pattern.test(id) && !/-X+$/.test(id);
  const ga = [integration.gaID, env.NEXT_PUBLIC_GA_ID].find(id => valid(id, /^G-[A-Z0-9]{6,16}$/));
  const gtm = [integration.gtmID, env.NEXT_PUBLIC_GTM_ID].find(id => valid(id, /^GTM-[A-Z0-9]{4,16}$/));
  return { PUBLIC_MEASUREMENT_ID: gtm || ga || "" };
}

module.exports = { measurementSettings };
