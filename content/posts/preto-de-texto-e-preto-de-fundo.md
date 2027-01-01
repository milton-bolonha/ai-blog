---
title: "Preto de texto e preto de fundo na impressão"
description: "Confira se uma legenda preta sai em uma tinta e como avaliar o preto composto de uma capa usando as separações do PDF."
date: '2026-12-17T00:00:00-03:00'
author: Redação Arte-Final
authorType: Organization
categories: [Pré-impressão]
tags: [preto, separações, cobertura de tinta]
layout: post
image: "/3d-mark-2-d.png"
featuredPost: false
draft: false
faq:
  - question: "Posso usar a amostra Registro nos preços em preto do cardápio?"
    answer: "A amostra Registro imprime em todas as separações. Para preços especificados em preto único, use apenas K e confira se os números aparecem só nessa separação."
---

Uma legenda preta de corpo pequeno sobre papel branco pode sair só na tinta preta, o K da quadricromia. Assim, a borda de cada letra depende de uma única impressão. Já uma capa com um grande campo escuro pode pedir um preto composto, em que outras tintas reforçam o fundo. Vale tratar a legenda e a capa como duas decisões distintas, mesmo quando ambas aparecem igualmente escuras no monitor.

Imagine um cardápio com os preços em preto fino. Se os algarismos forem compostos por quatro tintas, um pequeno desencaixe entre elas pode desenhar uma borda colorida. Para a gráfica que pediu texto em preto puro, prepare os preços com C 0%, M 0%, Y 0% e K 100%. No InDesign, a amostra padrão de preto a 100% tem um comportamento próprio de sobreimpressão que merece conferência quando há cor por baixo. [Comportamento do preto no InDesign](https://helpx.adobe.com/br/indesign/desktop/print/color-output-and-separations/change-the-black-overprint-setting.html)

## Faça o teste da legenda em duas passadas

1. No PDF de produção, abra a visualização das separações e encontre um preço sobre a área branca. Deixe visível apenas o canal K. O desenho inteiro dos algarismos deve continuar ali.
2. Inverta o teste. Mostre ciano, magenta e amarelo e desligue K. Se ainda houver traços dos números, a composição do texto inclui outras tintas. Localize a amostra usada no original e confira também a conversão aplicada ao exportar.

Essa leitura funciona bem sobre papel branco. Se o preço estiver sobre uma fotografia, o ciano da própria foto pode continuar ali mesmo com o texto todo em K. Nesse caso, use o inspetor de objetos para identificar a cor do texto e verifique o encontro dos dois elementos na [simulação de sobreimpressão](/blog/sobreimpressao-e-reserva/). [Recursos de inspeção do Acrobat Pro](https://helpx.adobe.com/pt/acrobat/using/previewing-output-acrobat-pro.html)

## Some as tintas do fundo antes de aprovar a capa

Suponha que a gráfica tenha enviado duas alternativas de fundo para prova. Uma leva 100% de K e 40% de ciano, somando 140%. A outra acrescenta 25% de magenta e chega a 165%. A soma informa a cobertura nominal naquele ponto. Ela sozinha não diz qual amostra ficará mais neutra ou mais agradável no papel escolhido. Os percentuais deste exercício servem para comparar as alternativas. Peça a composição e o limite de cobertura próprios do trabalho. [Orientação da Adobe para áreas de preto composto](https://helpx.adobe.com/br/indesign/desktop/print/color-output-and-separations/about-overprinting.html)

A amostra chamada **Registro** coloca marcas em todas as separações. Reserve-a às marcas de produção que a exijam. Para liberar o cardápio, anote as duas escolhas de forma que outra pessoa possa repeti-las: “preços em K único” e “fundo da capa conforme a amostra aprovada”. É possível conferir cada uma no arquivo entregue.
