const fs = require("node:fs");
const path = require("node:path");
const { buildReadingTrail, LEVELS } = require("../../blog/src/lib/reading-trail.cjs");
const business = require("../../content/settings/business.json");
const { pricingSection } = require("../../landing-page/content/home/pricing.json");
const base = path.resolve(__dirname, "../../landing-page/out");
const clean = text => text.replace(/[\[\]\r\n]/g, " ").trim();
function link(label, route, context = "") {
  const url = new URL(route, business.siteUrl);
  const file = path.join(base, url.pathname, "index.html");
  if (url.origin !== business.siteUrl || !fs.existsSync(file)) throw Error("Confira o destino de llms.txt " + route);
  return "- [" + clean(label) + "](" + url.href + ")" + (context ? " — " + clean(context) : "");
}
function overview(posts) {
  const trail = buildReadingTrail(posts);
  const plans = pricingSection.plans.filter(plan => !plan.business);
  return [
    "# " + business.brandName, "",
    "> Manual impresso de arte-final, kits e exercícios para preparar trabalhos de impressão digital e offset. Uma iniciativa do Instituto Organizacionista.", "",
    "## Como escolher e pedir", "",
    link("Arte-Final para Designers", "/catalogo/arte-final-para-designers/", "Conheça o manual e consulte o valor do exemplar avulso."),
    ...plans.map(plan => link(plan.name + " · " + plan.ctaLabel, "/catalogo/" + plan.slug + "/", plan.items.join(". ") + ".")),
    link("Comparar os kits", "/#planos", "Consulte os valores e o conteúdo atualizado antes de escolher."),
    link("Solicitar um exemplar", "/contato/?produto=arte-final-para-designers", "Confira o produto, edite a mensagem e escolha o canal de contato. A escola confirma os detalhes, o frete e o pagamento. A solicitação não conclui a compra."),
    link("Treinamento empresarial", "/servicos/", "Solicite uma proposta para a equipe."),
    link("Catálogo de livros, kits e materiais", "/catalogo/"), "",
    "## Prática de produção gráfica", "",
    link("Lombada e capa aberta", "/apps/livro/", "Estime a largura e confirme a especificação com a gráfica."),
    link("Ordem de produção", "/apps/op/", "Pratique o preenchimento de uma OP demonstrativa."),
    link("Modelagem do contêiner", "/apps/modelagem/", "Confira corte, sangria e margem de segurança."),
    link("Imposição", "/apps/imposicao/", "Compare a distribuição de peças na folha."),
    link("Preflight", "/apps/preflight/", "Diagnóstico simulado para aprender a interpretar avisos."), "",
    "## Guias de estudo", "",
    link("Blog de arte-final", "/blog/"), link("Trilha de leitura", "/blog/trilha/"), link("Tutoriais", "/blog/tutoriais/"),
    link("Workshop de fechamento de PDF para impressão", "/blog/workshop/", "Pratique com exercícios. Conclua as atividades e as questões para gerar o certificado de participação no navegador."),
    link("Capa dura, do gabarito ao livro pronto", "/blog/workshop/capa-dura/", "Em oito aulas, calcule as viradas, confira as charneiras, prepare o PDF e monte o boneco do livro. Complete os exercícios e as questões para gerar o certificado de participação."),
    ...LEVELS.flatMap(level => ["", "## " + level.title, "", ...trail.filter(item => item.level === level.slug)
      .map(item => link(item.title, "/blog/" + item.slug + "/", item.tutorial ? "Tutorial" : ""))]),
    "", "## Escola e atendimento", "",
    link("Sobre a escola", "/sobre/"), link("Contato", "/contato/"), link("Privacidade", "/blog/privacy-policy/"), "",
  ].join("\n");
}
if (require.main === module) {
  const markdown = overview(require("../../content/cache/postsDatas.json"));
  fs.writeFileSync(path.join(base, "llms.txt"), markdown);
}
module.exports = { overview };
