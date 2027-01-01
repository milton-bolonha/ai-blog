---
title: "Fontes incorporadas no PDF: preciso converter o texto em curvas?"
description: "Confira a lista de fontes do PDF, entenda o aviso de subconjunto incorporado e decida como agir antes de enviar um livro para a gráfica."
date: '2026-12-17T00:00:00-03:00'
author: Redação Arte-Final
authorType: Organization
categories: [Pré-impressão]
tags: [tipografia, fontes, PDF]
layout: post
image: "/3d-mark-3.png"
featuredPost: false
draft: false
faq:
  - question: "Preciso transformar todo o texto de um livro em curvas?"
    answer: "Em geral, você pode incorporar as fontes e manter o texto pesquisável. Se precisar editar um logotipo como vetor, converta só esse objeto e guarde uma cópia editável."
---

Para enviar um livro à gráfica, normalmente você pode manter o miolo como texto e incorporar as fontes na exportação do PDF. Isso permite reproduzir as letras com os desenhos escolhidos. Verifique o PDF exportado antes de converter centenas de páginas em curvas: a fonte pode já estar incorporada, inclusive quando o programa menciona um “subconjunto”.

## Onde vejo quais fontes foram usadas?

No Acrobat, abra as propriedades do documento e consulte a guia **Fontes**. Procure os estilos que constam no projeto, como regular, itálico e negrito, e leia a indicação de incorporação de cada um. Um nome de família conhecido na lista não basta para concluir que todos os estilos esperados foram usados. [Como localizar as fontes do PDF no Acrobat](https://helpx.adobe.com/br/acrobat/desktop/create-documents/explore-advanced-conversion-settings/find-ps-fonts.html)

Suponha que o romance tenha corpo regular, trechos em itálico e números de página em outra família. Marque no arquivo uma página de cada tipo. Leia um desses trechos, confira o nome do estilo e compare a paginação com o original aprovado. Uma fonte substituída antes da exportação pode acabar incorporada com sucesso. O relatório de fontes, sozinho, não apontará essa troca editorial.

## “Subconjunto incorporado” significa que alguma letra sumiu?

O subconjunto leva ao PDF os desenhos dos caracteres usados. Em um documento que contém só os algarismos de um calendário, por exemplo, o exportador pode incluir os glifos necessários sem levar o alfabeto inteiro. Essa indicação é compatível com a reprodução do conteúdo entregue. Se for preciso trocar um nome ou acrescentar um símbolo depois, corrija o original e exporte novamente. [Como o PDF incorpora fontes e subconjuntos](https://helpx.adobe.com/br/acrobat/desktop/create-documents/explore-advanced-conversion-settings/pdf-settings-overview.html)

## E se um estilo aparece sem incorporação?

Descubra onde ele está aplicado e confirme que a versão correta está disponível no computador que fecha o arquivo. Revise as opções de exportação e a permissão de incorporação da fonte. Se houver restrição, procure uma licença adequada com o fornecedor ou aprove uma família substituta. Ao trocar a fonte, confira quebras de linha, notas e páginas onde uma linha a mais deslocaria uma ilustração.

## Quando faz sentido criar contornos?

Um logotipo cujo desenho será [editado como vetor](/blog/vetor-e-pixel-na-impressao/) é um caso típico. Guarde uma cópia editável e converta apenas o objeto necessário. O texto convertido passa a ser um conjunto de formas. Logo, uma revisão de grafia exige voltar à cópia editável. Para um livro, preservar o texto também permite ao leitor buscar uma palavra no PDF. [O que muda ao criar contornos no InDesign](https://helpx.adobe.com/pt/indesign/desktop/create-lines-and-shapes/combine-and-convert-paths/create-paths-from-text-outlines.html)

Feche a revisão com dois registros: a versão do PDF conferida e uma página onde cada estilo importante aparece. Se a gráfica exigir uma variante específica, veja também [como conferir a entrega em PDF/X](/blog/pdf-x-para-impressao/).

Na [aula de textos e fontes](/blog/workshop/textos-e-fontes/), repita a conferência com o exemplo do workshop.
