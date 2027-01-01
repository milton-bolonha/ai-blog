---
title: "Por que o texto branco some? Como conferir sobreimpressão e reserva"
description: "Entenda o que acontece com as tintas sob uma letra branca e use as separações do PDF para identificar e corrigir o problema."
date: '2026-12-17T00:00:00-03:00'
author: Redação Arte-Final
authorType: Organization
categories: [Pré-impressão]
tags: [sobreimpressão, reserva, separações]
layout: post
image: "/box-4.jpg"
featuredPost: false
draft: false
faq:
  - question: "Por que uma palavra em reserva não fica branca no adesivo transparente?"
    answer: "A reserva deixa o material à vista. Para imprimir a palavra em branco opaco, confirme com a gráfica o nome da separação de branco, a ordem de impressão e os atributos da camada."
---

Se o texto branco da contracapa desaparece quando você ativa a simulação de sobreimpressão, examine o fundo. Em uma impressão CMYK sobre papel branco, quem dá cor às letras brancas costuma ser o próprio papel. Para a palavra aparecer, é preciso abrir na tinta do fundo um espaço com a forma das letras. Essa abertura é a **reserva**, também chamada de vazado.

Na **sobreimpressão**, tintas de objetos sobrepostos podem permanecer juntas na mesma região. Isso tem uso intencional em textos pretos sobre fundos coloridos. Já um objeto branco de processo, com 0% de C, M, Y e K, pode desaparecer quando configurado para sobreimprimir: ele não acrescenta tinta e o fundo pode continuar inteiro sob as letras. [Exemplo de branco em sobreimpressão no guia de impressão da Adobe, p. 108](https://helpx.adobe.com/content/dam/help/en/indesign/pdf/CS6_PrintGuide.pdf#page=108)

## Encontre o vazado na separação do fundo

Imagine um postal cujo verso tem uma faixa 100% magenta e a palavra “ENTRADA” em branco. Nesse exemplo, basta uma chapa para fazer o diagnóstico.

1. Abra o PDF exportado em um visualizador de produção e ative a simulação de sobreimpressão. No Acrobat Pro, esse controle fica na Visualização da saída. [Como ativar a simulação no Acrobat](https://helpx.adobe.com/br/acrobat/desktop/print-documents/color-print-quality/preview-overprint.html)
2. Mostre só o magenta. A faixa deve conter sete letras vazadas. Se você enxergar um retângulo contínuo, a chapa magenta ocupará também o espaço esperado para a palavra.
3. No arquivo original, selecione o objeto das letras. Confira a amostra aplicada e os atributos de sobreimpressão do preenchimento e do traço. Se a palavra faz parte de um logotipo importado, talvez seja preciso corrigir o arquivo vinculado. [Controles de preenchimento e traço no InDesign](https://helpx.adobe.com/br/indesign/desktop/print/color-output-and-separations/about-overprinting.html)
4. Exporte de novo e repita a leitura da chapa. Se o fundo real for composto de várias tintas, examine cada separação que cobre aquela área. O contorno branco precisa se abrir em todas elas.

## E quando o serviço pede tinta branca?

Uma palavra branca em adesivo transparente pode exigir uma tinta branca opaca. Nessa situação, a simples reserva deixaria o material transparente à vista. Pergunte ao fornecedor o [nome da separação da tinta especial](/blog/cor-especial-ou-quadricromia/), a ordem de impressão e os atributos exigidos para a camada de branco. Só então confira se a palavra aparece na chapa correspondente.

O critério de aprovação cabe numa frase na ordem de produção: “branco do papel por reserva” ou “branco impresso conforme separação especificada”. A frase indica ao próximo revisor exatamente o que procurar.
