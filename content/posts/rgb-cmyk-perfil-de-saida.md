---
title: "RGB ou CMYK? Como escolher o perfil de saída para a gráfica"
description: "Decida quem converte a cor, preserve o original da foto e confira o perfil do PDF antes de liberar uma peça para impressão."
date: '2026-12-17T00:00:00-03:00'
author: Redação Arte-Final
authorType: Organization
categories: [Pré-impressão]
tags: [RGB, CMYK, perfil ICC, prova de cor]
layout: post
image: "/3d-mark-2.png"
featuredPost: false
draft: false
faq:
  - question: "Um PDF com destino CMYK ainda pode conter uma foto RGB?"
    answer: "Sim. A foto pode estar identificada para conversão posterior. Confira o espaço de cor da imagem e a condição de saída do PDF conforme o fluxo combinado com a gráfica."
---

A foto da campanha vai para um catálogo em papel e para o site. Guarde o original RGB com o perfil incorporado. Para a versão impressa, pergunte à gráfica quem fará a conversão e qual condição de impressão deve orientar o PDF. A indicação “impressão em quatro cores” informa quais tintas entram no trabalho. Ainda falta saber para qual papel e processo os valores serão preparados.

Pense em uma foto de dois tecidos verdes. Se a conversão aproximar demais os dois tons, a página perde uma informação de venda: qual tecido é qual? Essa é uma área concreta para marcar na prova. Já uma pequena mudança no verde desfocado do jardim ao fundo pode ter pouca importância para a peça.

## Atribuir e converter resolvem problemas diferentes

Um perfil ICC informa como interpretar os números de cor. Ao **atribuir** outro perfil a uma foto, o aplicativo mantém os valores dos pixels e muda a interpretação. Ao **converter**, calcula valores para o destino tentando preservar a aparência dentro das cores que ele reproduz. Se a foto chegou sem perfil, procure a origem do arquivo antes de atribuir um por tentativa. [Como o Photoshop atribui e converte perfis](https://helpx.adobe.com/br/photoshop/desktop/adjust-color/color-profiles/change-color-profile-for-documents.html)

## Combine em que ponto a foto será convertida

- **A gráfica aceita a foto em RGB com o perfil incorporado e faz a conversão.** Mantenha a origem reconhecível e exporte o PDF conforme as instruções dela. Verifique se a exportação preservou o perfil da foto.
- **A gráfica pede a conversão antes do envio.** Obtenha o perfil ou a predefinição indicada para aquele serviço. Faça a conversão em uma cópia ou durante a exportação, conforme combinado. Registre a condição de saída junto ao nome da versão.
- **O pedido só diz “enviar em CMYK”.** Informe o papel previsto e peça o nome do perfil e a especificação de PDF. Uma segunda edição em outro papel é motivo para reconfirmar a escolha. [Como a condição de impressão orienta a escolha do perfil](https://helpx.adobe.com/br/photoshop/desktop/print/color-profiles-for-print-output.html)

## Confira o PDF que a gráfica vai receber

Abra o PDF exportado em um visualizador com recursos de produção. Inspecione a foto para conferir o espaço de cor e verifique a condição de saída declarada no documento. São duas leituras diferentes: um PDF pode declarar um destino CMYK e conter uma foto RGB identificada para conversão posterior. Compare o resultado com o acordo feito para aquele trabalho. [O que a visualização de saída permite inspecionar](https://helpx.adobe.com/pt/acrobat/using/previewing-output-acrobat-pro.html)

Volte aos dois tecidos da foto. Peça [uma prova de cor](/blog/prova-de-cor-ou-prova-de-conteudo/) que permita decidir se a diferença entre eles permanece legível no processo contratado. Anote o nome do arquivo aprovado e guarde o original RGB para as próximas aplicações. Se o fornecedor também especificou uma variante de PDF/X, confira [o que muda entre PDF/X-1a e PDF/X-4](/blog/pdf-x-para-impressao/).
