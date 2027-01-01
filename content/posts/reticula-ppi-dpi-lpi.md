---
title: "PPI, DPI e LPI: como ler as três medidas de uma retícula"
description: "Distinga os pixels da foto, os pontos do dispositivo e as linhas da retícula. Calcule o espaçamento de uma trama AM e confira uma amostra com lupa."
date: '2026-12-17T00:00:00-03:00'
author: Redação Arte-Final
authorType: Organization
categories: [Pré-impressão]
tags: [retícula, lineatura, lpi, dpi, ppi]
layout: post
image: "/3d-mark-2.png"
featuredPost: false
draft: false
faq:
  - question: "Como medir uma retícula de 150 lpi usando uma lupa graduada?"
    answer: "Escolha uma região com uma tinta e meça perpendicularmente do centro da primeira linha ao da vigésima primeira. Esses 20 intervalos ocupam cerca de 3,39 mm."
---

A foto indica 300 ppi no layout, a gráfica especificou uma retícula de 150 lpi e a ficha da gravadora de chapas informa 2.400 dpi. Os três números podem descrever corretamente a mesma página. Antes de redimensionar a imagem, identifique o que cada medida está contando em uma polegada.

- **PPI, pixels por polegada**, relaciona as amostras da imagem digital com o tamanho que ela ocupa no impresso. Mudar a escala da foto no layout altera esse valor efetivo. [Como conferir a resolução da imagem no tamanho final](/blog/resolucao-efetiva-da-imagem/)
- **DPI, pontos por polegada**, descreve a resolução do dispositivo de saída. No exemplo da [gravadora de chapas CTP](/blog/ctp-chapas-e-revisao-na-offset/), indica a densidade das posições que o equipamento pode endereçar ao formar a imagem.
- **LPI, linhas por polegada**, descreve a frequência da trama de meio-tom. Na retícula periódica de uma separação, conta-se quantas linhas de células se repetem por polegada, na direção perpendicular a elas. [Resolução de saída e frequência de retícula na documentação da Adobe](https://helpx.adobe.com/br/photoshop/desktop/crop-resize-transform/resize-adjust-resolution/printer-resolution.html)

## O que muda entre um cinza claro e outro mais escuro?

Na retícula convencional de amplitude modulada, conhecida como **AM**, os centros dos pontos seguem uma grade regular. Para representar mais tinta, a área coberta em cada célula aumenta. Pegue duas áreas de uma mesma tinta, uma a 20% e outra a 50%, impressas com a mesma trama AM. Com uma lupa, procure a repetição. A distância entre os centros deve ser semelhante nas duas áreas, embora o ponto seja maior na segunda. Retículas estocásticas organizam os pontos de outra maneira. Confirme o tipo de trama antes de aplicar esse teste. [Guia da Heidelberg sobre valor tonal e reticulagem, p. 13](https://www.heidelberg.com/global/media/en/global_media/products___prinect/products___prinect_topics/pdf_1/color_quality.pdf#page=13)

## Quanto espaço ocupa uma repetição?

Em **150 lpi**, divida 25,4 mm por 150. O resultado é cerca de **0,169 mm** entre linhas da trama. Vinte intervalos ocupam aproximadamente **3,39 mm**. Para conferir com uma lupa graduada, escolha uma área de uma só tinta e meça do centro da primeira linha ao centro da vigésima primeira, acompanhando a direção perpendicular às linhas. Medir vários intervalos ajuda a enxergar a diferença que passaria despercebida em um só.

Se pedirem uma “imagem a 150” para esse trabalho, pergunte se a instrução trata dos pixels efetivos da foto ou da lineatura de saída. A resposta orienta quem precisa agir. O designer pode trocar ou reenquadrar a foto. Para mudar a trama gravada, a gráfica precisa rever a configuração de produção e sua adequação ao papel.
