---
title: "PDF/X-1a ou PDF/X-4? Qual arquivo enviar para a gráfica"
description: "Compare PDF/X-1a e PDF/X-4 em uma capa com foto e transparência. Veja o que conferir no arquivo depois de exportar."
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

## Reabra o arquivo e faça duas conferências

**Conformidade do PDF.** Rode a verificação da variante solicitada em uma ferramenta de produção. No Acrobat Pro, a Comprovação analisa o documento de acordo com o perfil de verificação escolhido. Comece pela análise e localize os objetos assinalados antes de aplicar qualquer correção. Esse perfil de verificação define testes. Já o perfil ICC de saída descreve uma condição de reprodução da cor. [Como analisar um PDF com a Comprovação](https://helpx.adobe.com/br/acrobat/using/analyzing-documents-preflight-tool-acrobat.html)

**Conformidade com o pedido.** Confira formato final, sangria contratada, número de páginas e tintas, além da leitura da foto, da sombra e do título. Uma capa com 210 mm de largura pode atender à variante PDF/X solicitada e continuar errada para um livro que terá 200 mm. A dimensão aprovada precisa vir da ficha desse livro.

Para exercitar a leitura de avisos, experimente a [demonstração de preflight da escola](/apps/preflight/). Ela apresenta diagnósticos simulados. Na produção, associe o relatório obtido sobre o PDF real ao nome e à versão do arquivo enviado.
