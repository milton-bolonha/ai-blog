---
title: "Como calcular a resolução efetiva de uma imagem para impressão"
description: "Use a largura em pixels e o tamanho na página para calcular os ppi de uma foto e decidir se ela cabe na capa ou no miolo."
date: '2026-12-17T00:00:00-03:00'
author: Redação Arte-Final
authorType: Organization
categories: [Pré-impressão]
tags: [resolução, imagens, ppi]
layout: post
image: "/3d-mark-3.png"
featuredPost: false
draft: false
faq:
  - question: "Digitar 300 ppi recupera os detalhes perdidos de uma foto?"
    answer: "Sem reamostragem, muda apenas a relação entre pixels e tamanho físico. Com reamostragem, o programa calcula pixels novos. Para recuperar detalhes, procure o original da câmera."
---

Uma foto de 1.800 pixels de largura pode funcionar em uma coluna e perder definição quando ampliada para a capa. Para descobrir a resolução efetiva, divida a largura em pixels pela largura que a imagem ocupará na página, em polegadas. Se mediu em centímetros, divida primeiro os centímetros por 2,54.

Suponha que uma editora tenha recebido a mesma foto para duas aplicações. No miolo, ela ocupa 15,24 cm de largura. Na capa, a ideia é usá-la com 30,48 cm. Mantendo o arquivo inteiro e ampliando proporcionalmente, a conta fica assim:

- **Miolo.** 15,24 cm ÷ 2,54 = 6 polegadas. A foto entrega 1.800 ÷ 6 = **300 ppi**.
- **Capa.** 30,48 cm ÷ 2,54 = 12 polegadas. A mesma foto entrega 1.800 ÷ 12 = **150 ppi**.

Ppi é a quantidade de pixels da imagem por polegada impressa. Se a resolução pedida para a foto da capa for 300 ppi, a largura necessária para aquelas 12 polegadas será 12 × 300 = **3.600 pixels**. Essa meta pertence ao exemplo. Para um trabalho real, confirme o valor com a produção considerando o processo e a distância de observação. [Relação entre pixels, tamanho e resolução impressa](https://helpx.adobe.com/br/photoshop/desktop/crop-resize-transform/resize-adjust-resolution/printed-image-resolution.html)

Se o orçamento também indicar a resolução da máquina e a lineatura da retícula, [distinga PPI, DPI e LPI](/blog/reticula-ppi-dpi-lpi/) antes de comparar o número da foto com o do equipamento.

## E se só parte da foto aparecer no quadro?

Recortar as bordas de uma foto sem alterar a escala mantém a densidade dos pixels visíveis. O erro é dividir os pixels da foto inteira pela largura de um quadro que mostra apenas um pedaço dela. Se o recorte selecionado contém 900 pixels e precisa ocupar 6 polegadas, ele entrega 150 ppi. Usar os 1.800 pixels do original nessa conta dobraria o resultado no papel.

Quando a montagem estiver pronta, confira o vínculo na escala usada na página. Se a imagem foi esticada só na horizontal, faça também a conta pela altura: cada eixo terá uma resolução efetiva diferente. Reabra o PDF de produção e confira se a exportação reduziu a resolução da imagem além do combinado.

## O que fazer quando faltam pixels

Primeiro, procure o original da câmera ou do fotógrafo. Se a única versão disponível tiver 1.800 pixels, experimente uma composição que use a foto menor, ou negocie outra imagem para a capa. Digitar “300” no campo de resolução, com a reamostragem desligada, só altera a relação entre pixels e tamanho físico. Com a reamostragem ligada, o programa calcula novos pixels. Isso por si só não recupera o detalhe que o arquivo recebido perdeu. [Como funciona a reamostragem no Photoshop](https://helpx.adobe.com/br/photoshop/desktop/crop-resize-transform/resize-adjust-resolution/image-size-resolution-and-resampling.html)

Se a imagem ainda estiver no limite, faça uma prova de um trecho no tamanho final. Escolha a área que motivou o uso da foto: olhos em um retrato, costuras em uma peça de roupa ou letras no rótulo de um produto. É ali que fica claro se o leitor conseguirá enxergar o que importa. Para treinar, refaça a [atividade de resolução da foto](/blog/workshop/resolucao-da-foto/) com a calculadora à mão.
