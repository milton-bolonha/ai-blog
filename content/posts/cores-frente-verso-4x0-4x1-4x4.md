---
title: "O que significam 4×0, 4×1 e 4×4 no orçamento da gráfica?"
description: "Leia os códigos de frente e verso e confira se o verso de um postal vendido como 4×1 usa somente a tinta combinada."
date: '2026-12-17T00:00:00-03:00'
author: Redação Arte-Final
authorType: Organization
categories: ["Fundamentos"]
tags: ["cores de impressão","frente e verso","orçamento"]
layout: post
image: "/3d-mark-2.png"
featuredPost: false
draft: false
faq:
  - question: "Como descobrir se uma foto cinza usa outras tintas além do preto?"
    answer: "Na prévia de separações do verso, oculte o canal K e deixe os demais ativos. Se a foto continuar visível, ela usa outra tinta e precisa de revisão para um verso apenas em preto."
---

Um museu quer imprimir um postal com a fotografia de uma escultura na frente. O orçamento muda conforme a escolha para o verso: ele ficará livre para escrever à mão, levará uma legenda preta ou ganhará outra foto colorida? Em uma cotação convencional em CMYK, essas opções aparecem como **4×0, 4×1 e 4×4**. O primeiro número descreve a frente e o segundo descreve o verso.

## Traduza o código antes de fechar o pedido

- **4×0:** a frente usa as quatro tintas de processo. O verso fica sem impressão. Num papel creme, o verso terá a cor do próprio papel.
- **4×1:** a frente é colorida e o verso usa uma tinta. Muitos produtos de catálogo especificam preto (K) para esse lado. Se o pedido pede azul de marca no verso, confirme a tinta e o preço por escrito. O algarismo sozinho não identifica o azul.
- **4×4:** há quadricromia nas duas faces. Isso permite imprimir a segunda foto colorida no verso. As áreas em branco do layout continuam sendo áreas sem tinta quando o arquivo assim as define.

A Gráfica Cores explicita em sua ficha que o verso do produto 4×1 deve usar apenas o canal K. Esse tipo de detalhe da proposta resolve o que a sigla deixa em aberto. [Convenção de frente e verso da Gráfica Cores](https://instrucoes.graficacores.com.br/perguntas-frequentes/qual-e-a-diferenca-entre-4x0-4x1-e-4x4/)

## O verso parece cinza. Ele cabe no 4×1?

Imagine que o postal foi vendido com verso em preto. A legenda, feita com K a 70%, cabe nessa condição. Uma miniatura da escultura também parece cinza, mas pode ter sido exportada com informação nos quatro canais. Só olhar a página composta esconde essa diferença. Se a legenda estiver em várias separações, confira a [composição do preto do texto](/blog/preto-de-texto-e-preto-de-fundo/) antes de refazer o verso.

Abra **a página do verso** na visualização de separações do PDF. Oculte K e mantenha os outros canais visíveis. Se a miniatura continuar aparecendo dentro da área da peça, localize o objeto, prepare uma versão que use somente K e exporte outra prova. Se a intenção for preservar as nuances em cores, leve essa decisão de volta ao orçamento. [Visualização de separações no Acrobat Pro](https://helpx.adobe.com/br/acrobat/using/previewing-output-acrobat-pro.html)

No [app de Ordem de Produção](/apps/op/), pratique a descrição das duas faces. Uma instrução possível é “frente com fotografia em CMYK, verso com legenda e miniatura apenas em K”. Anexe a prova das duas faces na orientação de leitura. Quem recebe consegue conferir o PDF sem precisar decifrar a conversa que originou o pedido.
