// Respostas determinísticas, exclusivas dos testes. Nenhum comando de produção importa este arquivo.
const { key } = require("../../src/lib/ads-post/selection.cjs");

function examples() {
  return [
    { fonte: "meta", tema: "Adesivo de vitrine", registros: [
      { id: "demo-1", autor: "Gráfica Exemplo A", titulo: "Adesivo de vitrine para aplicar por dentro",
        texto: "Impressão de adesivo transparente para leitura pelo lado de fora. Confira a arte na prova." },
      { id: "demo-2", autor: "Gráfica Exemplo B",
        texto: "Vai colar o adesivo de vitrine pelo lado interno? Confira o sentido da impressão espelhada antes de enviar a arte." },
      { id: "demo-3", titulo: "Vaga de impressor para gráfica", autor: "Exemplo de vaga", categoria: "Vaga" },
    ] },
    { fonte: "google", tema: "Adesivo de vitrine", registros: [
      { id: "demo-4", autor: "Gráfica Exemplo C", titulo: "Como conferir a prova de um adesivo transparente",
        texto: "Confira a leitura do adesivo de vitrine antes da impressão na gráfica." },
      { id: "demo-5", titulo: "Controle de ponto eletrônico para sua equipe", autor: "Exemplo de outro setor" },
    ] },
  ];
}

function simulate({ request, ads, maxCandidates }) {
  const evidence = ads.map((_, i) => i);
  const sample = ads.some(r => key(r.titulo + " " + r.texto).includes("vitrine"));
  const theme = request.theme || ads[0].tema || "impressão gráfica";
  const titles = request.title ? [request.title] : sample ? [
    "Adesivo de vitrine por dentro ou por fora? Como preparar a arte",
    "Adesivo transparente na vitrine: o que conferir na prova?",
    "Dicas para escolher adesivos",
  ] : [
    "Como conferir " + theme + " antes de enviar a arte à gráfica?",
    "O que perguntar à gráfica sobre " + theme + "?",
  ];
  return titles.slice(0, maxCandidates).map((title, i) => ({
    title, evidence, scores: [[30,25,20,15,5,5,5,4], [28,24,19,15,4,5,5,3], [21,16,6,8,2,1,2,1]][i],
    offer: sample ? "Impressão de adesivo para vitrine." : "Peça gráfica em análise.",
    interest: sample ? "Como evitar texto invertido no vidro da loja?" : "Como revisar o pedido gráfico?",
    format: i === 0 ? "tutorial" : "checklist",
    explanation: sample ? ["Ajuda a evitar que quem está na rua leia a arte invertida.",
      "Orienta a conferência da prova.", "Tema amplo, sem decisão específica."][i] : "Exemplo de avaliação local para testar o formato.",
    promise: sample ? "Definir o lado de aplicação e conferir a leitura com uma prova." : "Conferir o pedido antes da produção.",
  }));
}

function exampleArticle({ winner }) {
  const showcase = /vitrine|adesivo/.test(key(winner.title));
  const sample = {
    description: "Confira como indicar o lado de aplicação de um adesivo de vitrine e teste o sentido de leitura com uma prova antes de autorizar a impressão.",
    category: "Pré-impressão", tags: ["adesivo", "vitrine", "prova"],
    intro: "Primeiro marque onde fica o cliente que deve ler a mensagem. Depois indique em qual face do vidro o adesivo será colado. A gráfica precisa das duas informações para orientar o fechamento do arquivo.",
    sections: [
      { heading: "Desenhe o vidro de perfil", paragraphs: [
        "Trace uma linha vertical no papel. Escreva rua à esquerda e loja à direita. Marque o adesivo do lado em que ele será aplicado e desenhe uma seta de onde o cliente olha para a vitrine.",
        "Numa loja que quer proteger o adesivo da chuva, a aplicação pode ficar no lado interno e a leitura, do lado da rua. Anote as duas escolhas na ordem de produção.",
      ] },
      { heading: "Faça uma prova que revele a inversão", paragraphs: [
        "Use uma palavra assimétrica, como FEIRA, e uma seta que aponte para a entrada. Posicione uma prova temporária no vidro e observe do lado do cliente. Confira tanto a palavra quanto o destino da seta.",
        "Se houver uma camada de branco, peça uma amostra do material montado. Uma impressão em papel não mostra o efeito da luz atravessando o vidro.",
      ] },
      { heading: "Combine quem vai espelhar a arte", paragraphs: [
        "Antes de inverter o arquivo no editor, pergunte se a gráfica já faz essa transformação na saída. Duas inversões podem desfazer o efeito desejado.",
        "Ao liberar a impressão, registre o material aprovado, o lado de aplicação, o lado de leitura e a versão da prova. Guarde uma foto feita da rua junto ao pedido.",
      ] },
    ],
    faq: [{ question: "Todo adesivo colado por dentro precisa de um PDF espelhado?",
      answer: "Confirme com a gráfica como ela prepara o material e quem faz a inversão. O teste decisivo é ler a prova do lado previsto depois de posicioná-la no vidro." }],
  };
  if (showcase) return sample;
  return {
    description: "Veja como organizar o pedido gráfico, anotar os pontos a confirmar e comparar a prova com a versão correta do arquivo antes de imprimir.",
    category: "Produção gráfica", tags: ["produção gráfica", "conferência"],
    intro: "Esta simulação mostra a estrutura de um artigo. Para testar a conferência, separe o pedido, a versão do arquivo e o modelo de prova combinado com a gráfica.",
    sections: [
      { heading: "Identifique o pedido", paragraphs: ["Anote o formato, a quantidade e o acabamento acordado. Compare esses dados com a ficha que acompanha o arquivo."] },
      { heading: "Compare a prova", paragraphs: ["Confira se a versão recebida tem as últimas correções. Peça à gráfica uma explicação para cada diferença observada."] },
      { heading: "Registre a decisão", paragraphs: ["Anote quem aprovou a peça e guarde a referência da prova junto com o arquivo final para localizar o material depois."] },
    ],
    faq: [{ question: "Como identificar a versão aprovada?", answer: "Registre o nome do arquivo e a data da aprovação na ordem de produção." }],
  };
}

module.exports = { examples, offline: { choose: simulate, write: exampleArticle } };
