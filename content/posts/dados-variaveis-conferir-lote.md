---
title: "Como conferir um lote de credenciais com dados variáveis"
description: "Teste nomes longos, campos vazios e códigos duplicados antes da mesclagem. Depois confira a quantidade de credenciais no PDF."
date: '2026-12-17T00:00:00-03:00'
author: Redação Arte-Final
authorType: Organization
categories: [Produção gráfica]
tags: [dados variáveis, impressão digital, credenciais]
layout: post
image: "/box-1.jpg"
featuredPost: false
draft: false
faq:
  - question: "Oito folhas com seis posições garantem 48 credenciais diferentes?"
    answer: "A quantidade de posições só confirma o espaço para 48 peças. Compare os códigos do PDF com a lista aprovada e confira se cada código aparece uma única vez."
---

Uma credencial perfeita na primeira página só prova que aquele registro coube no modelo. Para aprovar o lote, confira três coisas separadamente: a lista de participantes autorizada, a capacidade do layout de acomodar os casos difíceis e a correspondência entre registros e peças geradas. A soma final pode estar certa mesmo quando um código saiu duas vezes e outro ficou faltando.

## Force os casos difíceis em uma lista de ensaio

Imagine uma credencial com quatro campos: código, nome para impressão, instituição e categoria de acesso. Combine quais são obrigatórios. Neste exercício, instituição é opcional e os outros três são obrigatórios. Faça uma cópia de ensaio com textos inventados:

- No registro `T001`, use o nome curto “Lua” e deixe a instituição vazia. O espaço usado pela segunda linha ficou adequado? Apareceu um separador solto?
- No `T002`, use “Representante da Oficina de Encadernação Experimental” como nome de exibição. Leia a última palavra e veja se a segunda linha invade o código.
- No `T003`, preencha a instituição, mas deixe a categoria vazia. O leitor do evento perderia uma informação obrigatória. Separe o registro para correção.
- Duplique `T002` em uma nova linha. Ela deve aparecer na conferência de identificadores repetidos da lista. Uma inspeção visual do crachá isolado dificilmente detectaria essa duplicidade.

## Resolva a origem do erro antes de mesclar tudo

Se o nome veio truncado da planilha, corrija a base. Se o nome está completo na base e estoura o quadro, ajuste o modelo. Peça aprovação antes de abreviar um nome ou alterar a categoria. Datas, códigos iniciados por zero e caracteres acentuados merecem uma leitura logo após a importação. Preserve o formato de texto da coluna de códigos quando os zeros fizerem parte do identificador.

No InDesign, use a visualização da mesclagem para percorrer os registros de ensaio. Na criação do documento mesclado, habilite o relatório de texto excedente. Ele ajuda a localizar um campo longo que ficou escondido na saída. Um campo obrigatório vazio cabe perfeitamente em um quadro, por isso essa falha precisa ser detectada na base. [Como visualizar registros](https://helpx.adobe.com/pt/indesign/desktop/automation-and-scripting/merge-data/preview-records-in-the-target-document.html) e [como gerar o relatório de texto excedente no InDesign](https://helpx.adobe.com/br/indesign/desktop/automation-and-scripting/merge-data/merge-records.html).

## Feche a quantidade antes de montar a folha

Suponha que existam **48 registros aprovados**, cada um com código único e uma credencial de uma face. Gere primeiro uma saída com uma peça por página. Compare a lista de códigos dessa saída com a lista aprovada: cada código deve aparecer exatamente uma vez. Identifique a revisão do PDF e a revisão da base.

Se a montagem final usar [seis posições por folha](/blog/imposicao-quantas-pecas-cabem-na-folha/), 48 peças únicas ocuparão **oito folhas completas**. Oito folhas com seis posições provam que há 48 lugares impressos. A conferência anterior dos códigos é que permite entregar as 48 credenciais certas. Se o pedido incluir reimpressões ou exemplares de reserva, discrimine esses extras para que possam ser contados à parte.
