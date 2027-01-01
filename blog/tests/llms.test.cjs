const test = require("node:test");
const assert = require("node:assert/strict");
const { overview } = require("../../.workspace/scripts/generate-llms.cjs");
const { directory, indexableCityIds } = require("../../landing-page/src/lib/city-directory.cjs");
const { business } = require("../src/lib/ads-post/host.cjs");
const { levels } = require("../../content/trilha-arte-final.json");
const { pricingSection } = require("../../landing-page/content/home/pricing.json");

const options = { exists: () => true, now: Date.UTC(2030, 0, 1) };
const article = (slug, fields) => ({
  slug, date: "2029-03-21", content: "Corpo reservado à página.",
  frontmatter: { title: "Teste de leitura", layout: "post", draft: false, description: "Demonstração de cores.", ...fields },
});

test("llms cobre a trilha e o restante do acervo, sem antecipar agendados nem incluir campos privados", () => {
  const member = levels.flatMap(level => level.posts).find(entry => entry.tutorial);
  const result = overview([
    article(member.slug),
    article("fora-da-trilha", { title: "Outro [artigo](https://exemplo.invalid/)", editorNote: "restrito" }),
    article("oculto", { categories: ["Hide"] }),
    article("privado", { public: false }),
    article("inedito", { published: false }),
    article("rascunho", { draft: true }),
    { ...article("agendado"), date: "2031-01-01" },
  ], options);
  assert.ok(result.startsWith("# " + business.brandName + "\n"));
  assert.match(result, /Tutorial\. Demonstração de cores\./);
  assert.match(result, /## Outras leituras[\s\S]+\/blog\/fora-da-trilha\//);
  assert.equal(result.split("/blog/" + member.slug + "/").length, 2);
  assert.doesNotMatch(result, /restrito|Corpo reservado|\/(?:oculto|privado|inedito|rascunho|agendado)\//);
  for (const [, url] of result.matchAll(/\]\(([^)\s]+)\)/g)) assert.equal(new URL(url).origin, business.siteUrl);
});

test("llms oferece apenas consultas públicas e serviços efetivamente disponíveis", () => {
  const region = { services: directory.services, cities: [
    { id: "ativa", name: "Ativa", serviceIds: ["consultoria"], indexable: true, localDetails: "Orientação sobre arquivos locais." },
    { id: "generica", name: "Genérica", serviceIds: ["consultoria"], indexable: false },
  ] };
  const text = overview([], { ...options, region });
  assert.match(text, /\/cities\/\?servico=consultoria/);
  assert.match(text, /\/cities\/ativa\//);
  assert.doesNotMatch(text, /\/cities\/generica\/|servico=livro/);
  assert.match(text, /consultar_catalogo/);
  assert.match(text, /localizar_leitura/);
  assert.match(text, /newsletter ou um roteiro curto/);
  assert.match(text, /cite o título, a escola e o link original/);
  assert.doesNotMatch(text, /\.build|AGENTS\.md|npm run|\/(?:admin|login|dashboard)\b|GOOGLE_ACCESS_TOKEN|lead_id|contatos\.csv|vendas\.csv|marketResearch\.json|competitors\.json|Centro de Inteligência|\bCRM\b|Ads Post/i);
  const current = overview([], options);
  const published = indexableCityIds(directory.cities);
  for (const city of directory.cities) {
    assert.equal(current.includes("/cities/" + city.id + "/"), published.has(city.id));
  }
  assert.throws(() => overview([], { exists: () => false }), /destino de llms/);
});

test("llms explica o uso de cada kit com os preços e itens da edição e orienta a entrega", () => {
  const text = overview([], options);
  for (const plan of pricingSection.plans.filter(plan => !plan.business)) {
    const line = text.split("\n").find(row => row.includes("/catalogo/" + plan.slug + "/"));
    assert.ok(line, plan.slug);
    for (const value of [plan.name, plan.ctaLabel, plan.tagline, ...plan.items]) {
      assert.ok(line.includes(value), value);
    }
  }
  assert.match(text, /CEP.+frete.+prazo/);
  assert.match(text, /A solicitação não conclui a compra/);
});

test("llms indica os quatro formatos reais e o download mesmo sem compartilhamento nativo", async () => {
  const { formats } = await import("../src/lib/social-cards.mjs");
  const text = overview([], options).split("## Como compartilhar uma leitura")[1];
  assert.ok(text.includes("Imagens para redes"));
  for (const format of formats) assert.ok(text.includes(format.label), format.label);
  assert.match(text, /Baixar imagem PNG.+Baixar todas em ZIP.+Copiar legenda e link/);
  assert.match(text, /Quando o aparelho permitir.+confirme o envio/);
});
