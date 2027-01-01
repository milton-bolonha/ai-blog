const fs = require("node:fs");
const path = require("node:path");
const { buildReadingTrail, LEVELS } = require("../../blog/src/lib/reading-trail.cjs");
const business = require("../../content/settings/business.json");
const { pricingSection } = require("../../landing-page/content/home/pricing.json");
const { directory, indexableCityIds } = require("../../landing-page/src/lib/city-directory.cjs");
const { isPublicArticle } = require("./public-article.cjs");
const base = path.resolve(__dirname, "../../landing-page/out");
const clean = text => text.replace(/[<>\[\]\\\r\n]/g, " ").replace(/\s+/g, " ").trim();
const sentences = items => items.map(item => item.trim().replace(/\.+$/, "") + ".").join(" ");

// O cache do build contém somente publicações. Proteja também o gerador quando
// receber uma lista parcial, como na revisão de um novo artigo fora da trilha.
function readings(posts, link, now) {
  const visible = posts.filter(post => isPublicArticle(post, now));
  const trail = buildReadingTrail(visible);
  const assigned = new Set(trail.map(item => item.slug));
  const additional = visible.filter(post => !assigned.has(post.slug)).map(post => ({
    title: post.frontmatter.title, slug: post.slug, description: post.frontmatter.description,
  }));
  function section(title, entries) {
    if (!entries.length) return [];
    return ["", "## " + title, "", ...entries.map(item => {
      const tutorial = item.tutorial ? "Tutorial. " : "";
      return link(item.title, "/blog/" + encodeURIComponent(item.slug) + "/", tutorial + (item.description || ""));
    })];
  }
  return [
    ...LEVELS.flatMap(level => section(level.title, trail.filter(post => post.level === level.slug))),
    ...section("Outras leituras", additional),
  ];
}

function overview(posts, { exists = fs.existsSync, region = directory, now = Date.now() } = {}) {
  function link(label, route, context = "") {
    const url = new URL(route, business.siteUrl);
    const file = path.join(base, url.pathname, "index.html");
    if (url.origin !== business.siteUrl || !exists(file)) throw Error("Confira o destino de llms.txt " + route);
    return "- [" + clean(label) + "](" + url.href + ")" + (context ? " — " + clean(context) : "");
  }
  const plans = pricingSection.plans.filter(plan => !plan.business);
  const indexed = indexableCityIds(region.cities);
  const active = region.services.filter(service =>
    region.cities.some(city => !city.serviceIds?.length || city.serviceIds.includes(service.id)));
  return [
    "# " + business.brandName, "",
    "> Manual impresso de arte-final, kits e exercícios para preparar trabalhos de impressão digital e offset. Uma iniciativa do Instituto Organizacionista.", "",
    "## Como escolher e pedir", "",
    link("Arte-Final para Designers", "/catalogo/arte-final-para-designers/", "Conheça o manual e consulte o valor do exemplar avulso."),
    ...plans.map(plan => link(plan.name + " · " + plan.ctaLabel, "/catalogo/" + plan.slug + "/",
      sentences([plan.tagline, ...plan.items].filter(Boolean)))),
    link("Moldes digitais", "/catalogo/moldes-digitais/", "Consulte quais montagens de cartão, flyer e imposição acompanham cada kit."),
    link("Protocolos de produção gráfica", "/catalogo/protocolos-de-producao/", "Veja como acompanhar a produção com o material do Kit Premium."),
    link("Comparar os kits", "/#planos", "Escolha a ficha do kit e siga para o contato com o produto selecionado. Informe o CEP para consultar o frete e o prazo de entrega antes de confirmar o pedido."),
    link("Solicitar um exemplar", "/contato/?produto=arte-final-para-designers", "Confira o produto, edite a mensagem e escolha o canal de contato. A escola confirma os detalhes, o frete e o pagamento. A solicitação não conclui a compra."),
    link("Catálogo de livros, kits e materiais", "/catalogo/", "Compare as fichas. Em navegadores compatíveis, a consulta WebMCP consultar_catalogo aceita a categoria livro, kits, apps ou materiais."), "",
    "## Serviços e atendimento por cidade", "",
    link("Treinamento empresarial", "/servicos/", "Conheça os serviços oferecidos pela escola."),
    link("Plano para equipes", "/catalogo/empresarial/", "Informe quantas pessoas participarão e qual etapa da produção precisa de orientação."),
    link("Consultar sua cidade ou região", "/cities/", "Escolha o destino e o serviço. Se a localidade não estiver na lista, use Outra cidade ou região. Confirme disponibilidade, formato, prazo e valor com a escola."),
    ...active.map(service => link(service.name, "/cities/?servico=" + encodeURIComponent(service.id), service.description)),
    ...region.cities.filter(city => indexed.has(city.id)).map(city =>
      link("Atendimento em " + city.name, "/cities/" + city.id + "/")), "",
    "## Prática de produção gráfica", "",
    link("Lombada e capa aberta", "/apps/livro/", "Estime a largura e confirme a especificação com a gráfica."),
    link("Ordem de produção", "/apps/op/", "Pratique o preenchimento de uma OP demonstrativa."),
    link("Modelagem do contêiner", "/apps/modelagem/", "Confira corte, sangria e margem de segurança."),
    link("Imposição", "/apps/imposicao/", "Compare a distribuição de peças na folha."),
    link("Preflight", "/apps/preflight/", "Diagnóstico simulado para aprender a interpretar avisos."), "",
    "## Guias de estudo", "",
    link("Blog de arte-final", "/blog/", "Explore os Stories e os artigos. Ao compartilhar uma leitura, indique o título, a escola e o endereço do artigo original."),
    link("Trilha de leitura", "/blog/trilha/", "Estude em sequência, do básico ao avançado. A consulta WebMCP localizar_leitura aceita assunto e nivel e retorna até cinco leituras."),
    link("Tutoriais", "/blog/tutoriais/", "Escolha o nível e pratique. Nesta página, localizar_leitura pesquisa apenas tutoriais."),
    link("Workshop de fechamento de PDF para impressão", "/blog/workshop/", "Pratique com exercícios. Conclua as atividades e as questões para gerar o certificado de participação no navegador."),
    link("Capa dura, do gabarito ao livro pronto", "/blog/workshop/capa-dura/", "Em oito aulas, calcule as viradas, confira as charneiras, prepare o PDF e monte o boneco do livro. Complete os exercícios e as questões para gerar o certificado de participação."),
    ...readings(posts, link, now),
    "", "## Como compartilhar uma leitura", "",
    "No artigo, abra Imagens para redes. No leitor de Stories do blog, use o ícone de compartilhamento no cabeçalho. Escolha Carrossel para uma sequência de passos, Quadrado para o feed, Story para telas verticais ou Resumo para reunir os tópicos em uma arte.", "",
    "Use Baixar imagem PNG para a tela atual. Nas sequências, Baixar todas em ZIP reúne as imagens numeradas e a legenda. Use Copiar legenda e link para dar crédito à escola e levar o leitor ao artigo original. Quando o aparelho permitir, escolha Compartilhar imagem ou Compartilhar todas, selecione o aplicativo e confirme o envio.", "",
    "Para preparar uma newsletter ou um roteiro curto, abra o artigo escolhido. Explique a dúvida que ele resolve, resuma uma orientação com suas palavras e proponha uma conferência prática. Preserve as condições do exemplo e cite o título, a escola e o link original. Se houver uma ferramenta ou aula pertinente, indique onde praticar.", "",
    "Se a dúvida for sobre compra, consulte a ficha atual do produto. Confirme preço, conteúdo do kit e forma de atendimento antes de recomendar uma opção.",
    "", "## Escola e atendimento", "",
    link("Sobre a escola", "/sobre/"), link("Contato", "/contato/"), link("Privacidade", "/blog/privacy-policy/"), "",
  ].join("\n");
}
if (require.main === module) {
  const markdown = overview(require("../../content/cache/postsDatas.json"));
  fs.writeFileSync(path.join(base, "llms.txt"), markdown);
}
module.exports = { overview };
