---
title: "Trapping entre duas tintas: como investigar um filete branco na impressão"
description: "Use duas formas vizinhas e um ensaio em papel para distinguir falha de registro, espaço desenhado e sobreposição excessiva antes de alterar a arte."
date: '2026-12-17T00:00:00-03:00'
author: Redação Arte-Final
authorType: Organization
categories: ["Pré-impressão"]
tags: ["trapping","registro","separações de cor"]
layout: post
image: "/box-4.jpg"
featuredPost: false
draft: false
faq:
  - question: "A faixa entre duas tintas apareceu só depois do RIP. Devo aumentar o trapping?"
    answer: "Primeiro peça uma amostra da saída processada e descubra onde a compensação é aplicada. Um ajuste manual somado ao do RIP pode duplicar o efeito e fechar detalhes finos."
---

Um rótulo tem uma faixa laranja encostada em um fundo azul. Na amostra impressa apareceu um fio branco entre elas. Antes de mandar o designer engrossar a faixa, descubra se o branco já está no desenho ou se surgiu porque as duas tintas chegaram ao papel em posições ligeiramente diferentes. Cada hipótese leva a uma correção diferente.

## Reproduza a diferença com duas transparências

Desenhe um retângulo laranja numa folha transparente e um azul em outra. Sobre uma folha branca, alinhe as bordas dos retângulos até parecerem uma única superfície. Deslize uma das folhas só o bastante para abrir uma fresta. Agora, antes de repetir o movimento, avance um retângulo um pouco sobre o outro. A pequena invasão mantém o papel coberto mesmo com algum deslocamento.

Essa faixa estreita de sobreposição intencional é o princípio do **trapping**. Na gráfica, a direção e a largura da compensação dependem das tintas, do desenho e das condições de registro. A transparência de bancada serve para entender a geometria. A aparência real da borda precisa ser avaliada com as tintas e o processo do trabalho. [Como a Adobe descreve o trapping entre tintas](https://helpx.adobe.com/br/indesign/desktop/print/color-output-and-separations/about-ink-trapping.html)

## Procure a causa antes de modificar a borda

- **Há um intervalo no arquivo de origem.** Examine as formas e seus contornos na junção. Se elas já terminam separadas, corrija a geometria e gere um novo PDF.
- **As formas encostam, mas a fresta muda de posição entre as folhas.** Marque as amostras e peça à produção que confira o registro. Um ajuste da máquina pode ser necessário. Aumentar indefinidamente o trapping também pode criar uma borda escura perceptível.
- **A faixa só aparece depois do processamento.** Pergunte se a compensação é aplicada no documento ou [no processamento do RIP](/blog/o-que-e-rip-na-impressao/). Solicite ao operador uma amostra da saída processada. Aplicar compensação manual sem saber o que o RIP fará pode duplicar o efeito. [Onde aplicar as predefinições de trapping](https://helpx.adobe.com/br/indesign/desktop/print/color-output-and-separations/trap-a-document-or-a-book.html)

Guarde duas amostras identificadas, com a junção marcada fora da área impressa. Na folha aprovada, examine tanto o limite da faixa quanto as letras finas próximas: uma compensação tolerável no fundo pode fechar um detalhe pequeno. Se **uma letra branca inteira desaparecer**, investigue também a configuração de [sobreimpressão e reserva](/blog/sobreimpressao-e-reserva/). Esse sintoma aponta para outra decisão no arquivo.
