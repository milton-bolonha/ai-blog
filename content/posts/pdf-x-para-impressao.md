---
title: "PDF/X-1a ou PDF/X-4? Como fechar o PDF para a gráfica"
description: "Veja qual PDF/X a gráfica pediu, como exportar uma capa com foto e transparência e quais medidas conferir ao reabrir o PDF."
date: '2026-12-17T00:00:00-03:00'
author: Redação Arte-Final
authorType: Organization
image: /box-4.jpg
categories: [Pré-impressão]
tags: [PDF/X, fechamento de arquivo, preflight]
layout: post
featuredPost: true
draft: false
faq:
  - question: "Uma capa aprovada na verificação PDF/X pode estar no tamanho errado?"
    answer: "Sim. Uma capa de 210 mm pode passar na verificação técnica e ainda exceder os 200 mm do pedido. Compare as dimensões do corte com a ficha do livro."
---

A escolha entre PDF/X-1a e PDF/X-4 depende de onde a cor será convertida, de como as transparências serão processadas e do arquivo que a gráfica aceita. Peça a especificação de fechamento para aquele trabalho. Se houver uma predefinição fornecida pela produção, confira para qual processo e papel ela foi preparada.

Imagine uma capa com uma fotografia RGB identificada pelo seu perfil, uma sombra transparente e um título em letras finas. O arquivo de criação pode ser o mesmo para duas gráficas. Veja onde as decisões passam a ser diferentes.

## Se o pedido especifica PDF/X-1a

Prepare as cores para a condição de impressão indicada. O PDF/X-1a admite CMYK, cinza e cores especiais, e a transparência precisa ser resolvida antes da entrega do PDF. Na capa do exemplo, a exportação terá de tratar tanto a foto RGB quanto a sombra. Inspecione o encontro da sombra com a foto e o contorno das letras. Volte ao original se o tratamento tiver alterado algo que deveria permanecer nítido. [Requisitos técnicos de cada variante de PDF/X](https://pdfa.org/technical-side-and-requirements-of-pdfx/)

## Se o pedido aceita PDF/X-4

O PDF/X-4 permite preservar transparência e usar elementos com cor gerenciada, como a fotografia RGB com perfil. O documento identifica a condição de impressão pretendida. A gráfica ainda pode exigir fotos convertidas previamente. Por isso, anote separadamente a variante do PDF e a política de cor do trabalho. No exemplo, isso decide se a foto segue identificada em RGB ou já chega convertida. [Família de normas ISO 15930 para PDF/X](https://pdfa.org/resource/iso-15930-pdfx/)

## Fechamento de PDF para gráfica em duas conferências

**Conformidade do PDF.** Rode a verificação da variante solicitada em uma ferramenta de produção. No Acrobat Pro, a Comprovação analisa o documento de acordo com o perfil de verificação escolhido. Comece pela análise e [interprete os avisos do preflight](/blog/preflight-pdf-antes-da-grafica/) antes de aplicar qualquer correção. Esse perfil de verificação define testes. Já o perfil ICC de saída descreve uma condição de reprodução da cor. [Como analisar um PDF com a Comprovação](https://helpx.adobe.com/br/acrobat/using/analyzing-documents-preflight-tool-acrobat.html)

**Conformidade com o pedido.** Confira formato final, sangria contratada, número de páginas e tintas, além da leitura da foto, da sombra e do título. Uma capa com 210 mm de largura pode atender à variante PDF/X solicitada e continuar errada para um livro que terá 200 mm. A dimensão aprovada precisa vir da ficha desse livro.

Para exercitar a leitura de avisos, experimente a [demonstração de preflight da escola](/apps/preflight/). Ela apresenta diagnósticos simulados. Na produção, associe o relatório obtido sobre o PDF real ao nome e à versão do arquivo enviado.

Na [aula de exportação em PDF/X-4](/blog/workshop/exportar-pdf-x/), teste uma ficha diferente. O pedido é um impresso frente e verso com corte de 100 × 150 mm e 3 mm de sangria por lado. Ao reabrir o arquivo, procure duas páginas com área de sangria de 106 × 156 mm. Se encontrou essas medidas em apenas uma delas, confira o verso antes de liberar o PDF.
