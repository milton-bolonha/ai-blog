const { clean } = require("../../blog/src/lib/ads-post/source-records.cjs");
const { check, queryText } = require("./marketing/common.cjs");

const message = "Confira os segmentos, modelos, fontes e datas em marketResearch.json.";
function field(value) {
  const text = clean(value, 300);
  check(text, message);
  return text;
}

function list(value) {
  check(Array.isArray(value), message);
  return [...new Set(value.map(field))];
}

function keyword(value) {
  const term = queryText(value);
  check(term, "Use uma palavra-chave pública, sem endereço ou contato, em marketResearch.json.");
  return term;
}

// Só registrar a ficha editorial. Nunca seguir URLs recebidas nas peças.
function evidence(source, checked) {
  const url = typeof source === "string" && URL.parse(source);
  const day = new Date(checked);
  check(url && url.protocol === "https:" && !url.username && !url.password && !url.search && !url.hash &&
    typeof checked === "string" && Number.isFinite(day.getTime()) && day.toISOString().slice(0, 10) === checked, message);
  return { source: url.href.replaceAll("(", "%28").replaceAll(")", "%29"), checked };
}

function profileOf(item, company, criteria) {
  const roles = list(item.roles);
  check(roles.length, message);
  const profile = {
    company: company.name, relationship: company.relationship, roles,
    segments: list(item.segments ?? []),
    ...evidence(item.source ?? company.website, item.checked),
  };
  if (item.offer) profile.offer = field(item.offer);
  if (item.keyword) profile.keyword = keyword(item.keyword);
  if (item.strength) profile.strength = field(item.strength);
  if (!item.model) return profile;

  profile.model = field(item.model);
  const features = item.features ?? {};
  check(Object.entries(features).every(([key, value]) => criteria.includes(key) && typeof value === "boolean"), message);
  profile.features = Object.fromEntries(criteria.map(key => [key, Object.hasOwn(features, key) ? features[key] : null]));
  if (item.seller) {
    const { name, source, checked } = item.seller;
    profile.seller = { name: field(name), ...evidence(source, checked) };
  }
  return profile;
}

// O mesmo nome pode oferecer vários modelos e ter vários papéis comerciais.
function marketResearch(config, { market, language }, directory) {
  if (!config || config.market !== market || config.language !== language) return null;
  const criteria = list(config.criteria ?? []);
  check(Array.isArray(config.segments) && Array.isArray(config.profiles), message);
  const active = new Map(directory.entries.map(company => [company.name, company]));
  const profiles = config.profiles.filter(item => active.has(item.company))
    .map(item => profileOf(item, active.get(item.company), criteria));
  const segments = config.segments.map(segment => {
    const name = field(segment.name);
    const companies = profiles.filter(profile => profile.segments.includes(name)).map(profile => profile.company);
    return {
      name, buyer: field(segment.buyer), question: field(segment.question), offer: field(segment.offer),
      keyword: keyword(segment.keyword), companies: [...new Set(companies)],
    };
  });
  const names = new Set(segments.map(item => item.name));
  check(names.size === segments.length && profiles.every(row => row.segments.every(name => names.has(name))), message);
  return { criteria, profiles, segments };
}

function marketMarkdown({ profiles, segments, criteria }, literal) {
  const source = row => "[" + row.checked + "](" + row.source + ")";
  const lines = [
    "## Empresas e oportunidades",
    "A classificação varia por oferta. Uma gráfica pode orientar o mesmo leitor e também precisar de capacitação. " +
      "Os possíveis compradores são hipóteses de pesquisa. Não indicam interesse declarado ou parceria.",
    ...profiles.map(item => "- " + literal(item.company) + " · " + item.relationship + " · " +
      [...item.roles, item.model || item.offer, item.strength].filter(Boolean).map(literal).join(" · ") +
      " · fonte " + source(item)),
    "",
    "| Segmento | Quem decide | Pergunta de diagnóstico | Proposta a testar | Empresas a estudar | Palavra-chave |",
    "|---|---|---|---|---|---|",
    ...segments.map(s => "| " + [s.name, s.buyer, s.question, s.offer, s.companies.join(", ") || "A pesquisar", s.keyword]
      .map(literal).join(" | ") + " |"),
  ];
  const models = profiles.filter(item => item.model);
  if (models.length) {
    const header = ["Marca e modelo", ...criteria.map(literal), "Diferencial documentado", "Revenda", "Fonte"];
    const status = value => value === null ? "A confirmar" : value ? "Sim" : "Não";
    lines.push("", "### Comparativo por modelo", "",
      "Use apenas especificações da versão indicada. Uma lacuna na fonte não confirma ausência de recurso.", "",
      "| " + header.join(" | ") + " |", "|" + "---|".repeat(header.length),
      ...models.map(m => "| " + [literal(m.company + " " + m.model), ...criteria.map(key => status(m.features[key])),
        literal(m.strength || "A confirmar"), m.seller ? literal(m.seller.name) + " " + source(m.seller) : "A confirmar",
        source(m)].join(" | ") + " |"));
  }
  return lines.join("\n");
}

module.exports = { marketResearch, marketMarkdown };
