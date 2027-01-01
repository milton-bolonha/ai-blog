---
title: "O PDF parece maior que o pedido. Como conferir as caixas de página?"
description: "Inspecione MediaBox, CropBox, TrimBox e BleedBox em um PDF com marcas. Descubra quando o arquivo está correto e quando é preciso reexportar."
date: '2026-12-17T00:00:00-03:00'
author: Redação Arte-Final
authorType: Organization
categories: ["Pré-impressão"]
tags: ["caixas de página","TrimBox","BleedBox","Acrobat"]
layout: post
image: "/box-2.jpg"
featuredPost: false
draft: false
faq:
  - question: "Aumentar a BleedBox resolve um fundo que termina no corte?"
    answer: "A caixa apenas delimita a área de sangria. Estenda o fundo no arquivo de origem, exporte novamente e confira as quatro bordas do PDF."
---

Você abriu o PDF de uma etiqueta encomendada em **80 × 120 mm**, mas o leitor mostra **100 × 140 mm**. Antes de reduzir a página, descubra qual retângulo está sendo medido. É possível que os 20 mm a mais acomodem marcas fora do corte e que a etiqueta já esteja no tamanho certo. Redimensioná-la agora também encolheria letras e logotipo.

## Leia as caixas do arquivo recebido

No Acrobat Pro, abra **Definir caixas de página** e habilite a exibição de todas as caixas. Faça a inspeção em uma cópia e saia sem aplicar alterações. **MediaBox** é o limite externo da página PDF. **CropBox** define o recorte de exibição e impressão usual. **TrimBox** indica o formato acabado pretendido. **BleedBox** delimita a área de sangria. Os limites podem coincidir, e um PDF pode não trazer todas essas caixas definidas explicitamente. [Como visualizar as caixas de página no Acrobat](https://helpx.adobe.com/br/acrobat/desktop/edit-documents/organize-pages/crop-pages.html)

Neste exemplo, a gráfica pediu sangria de **2 mm por lado**. Suponha que MediaBox e CropBox tenham 100 × 140 mm, TrimBox tenha 80 × 120 mm e BleedBox tenha 84 × 124 mm. Com as caixas centralizadas, há 2 mm entre o corte e a sangria em cada borda. O tamanho inicial de 100 × 140 mm faz sentido. Ainda falta olhar **onde estão a arte e as marcas**.

## Faça três perguntas à página

1. **O corte está no lugar certo?** Exiba a TrimBox e confira o tamanho e a posição sobre o desenho. Uma caixa de 80 × 120 mm deslocada pode atravessar o logotipo mesmo tendo a medida certa.
2. **O fundo alcança a sangria?** Amplie as quatro bordas entre TrimBox e BleedBox. Um retângulo azul que termina na linha de corte deixa a faixa sem tinta. Alterar o valor da BleedBox não prolonga a arte.
3. **Todas as páginas concordam?** Num arquivo frente e verso, repita a inspeção no verso. Confira também se as marcas, quando solicitadas, ficaram fora da peça.

Se a caixa está errada ou ausente e o fluxo da gráfica precisa dela, retorne ao documento que gerou o PDF. Refaça a exportação com as dimensões acordadas e repita a leitura nas duas faces. Se as caixas estão corretas e só o fundo está curto, corrija o fundo na origem. Na nota de revisão, registre **página, caixa medida e defeito observado**. Assim o próximo operador sabe por que pediu outro arquivo. [Rever a diferença entre sangria, corte e margem de segurança](/blog/sangria-corte-margem-de-seguranca/)

Para reproduzir a geometria do exemplo, informe 80 × 120 mm e 2 mm de sangria por lado no [app de Modelagem](/apps/modelagem/). A faixa de fundo precisa cobrir 84 × 124 mm. Use o desenho para comparar as medidas com as caixas do PDF.
