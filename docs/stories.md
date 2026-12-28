# Stories e categorias da escola

## Sumário

- [Catálogo de leitura](#catalogo)
- [Faixa e troca de categoria](#faixa)
- [Geração e validação AMP](#amp)

<a id="catalogo"></a>
## Catálogo de leitura

O menu oferece Fundamentos, Pré-impressão e Produção gráfica. Fundamentos reúne também Acabamento e Imposição. Os endereços específicos continuam acessíveis. Nos 42 artigos atuais, as três entradas do menu reúnem 23, 12 e 7 leituras, respectivamente.

Cada página de categoria traz os destaques e todos os demais títulos em cartões. A sequência de Stories é um atalho adicional. Ela mostra até 20 artigos depois dos destaques. O JSON-LD conta cada leitura uma vez. Na home, a faixa exclui as leituras que aparecem nas outras seções. Consulte [as regras de sequência](../blog/src/lib/story-sequence.cjs).

Com JavaScript, a faixa abre o leitor da página de origem e conserva a posição no fragmento do endereço. Sem JavaScript, as bolinhas apontam para as páginas AMP. Na visita direta ao AMP, a ordem editorial determina o próximo destino e o último aponta para o artigo. Os controles nativos dependem do visualizador.

<a id="faixa"></a>
## Faixa e troca de categoria

Cada categoria tem uma única faixa horizontal. As setas aparecem nas extremidades apenas quando há itens fora da área visível naquela direção. Os links seguem a ordem dos cartões depois dos destaques. Sem JavaScript, use a rolagem nativa ou a tecla Tab para alcançar os demais Stories.

Na [página de categoria](../blog/src/templates/category-page.js), a faixa de Stories e a posição opcional de anúncio usavam a mesma chave do React. Ao trocar de categoria pelo menu, a faixa anterior podia permanecer acima da nova. Mantenha chaves distintas para esses componentes mesmo com a publicidade desligada.

As artes são compartilhadas entre assuntos relacionados. A legenda do círculo usa `storyCaption` quando o Markdown define esse campo. Caso a primeira tag já apareça como legenda na faixa, o gerador procura uma tag diferente das anteriores e, em último caso, usa o título. Assim, a home distingue a introdução a RGB do artigo sobre perfil ICC sem alterar a ordem das leituras.

Para testar, abra o blog e siga **Pré-impressão → Produção gráfica → Fundamentos** pelo menu, sem recarregar. As quatro bolinhas de Produção gráfica devem desaparecer ao abrir Fundamentos. O [teste de navegação](../blog/tests/cmyk-flow.cjs) repete a troca no celular e na largura de 1366 px, confere a linha única, as setas, o limite de 20 e os links com a ordem dos cartões.

<a id="amp"></a>
## Geração e validação AMP

1. Altere o Markdown ou os geradores em [prompt-digestion](../blog/src/lib/prompt-digestion/lib/ampStory.js). As antigas cópias de `content/public/amp` foram retiradas. Os arquivos por artigo são criados pelo build isolado.
2. Em ambiente limpo, use `npm run build` e `npm run stories:check -- --build`. Para gerar apenas os Stories, use `npm run stories` e `npm run stories:check`. A validação usa o validador AMP oficial. Para trabalhar offline, indique uma cópia confiável com `--validator=caminho/validator_wasm.js`.
3. Confira os pares HTML e JSON em `.build/cmyk/landing-page/out/blog/amp/`. O [teste de export](../.workspace/scripts/verify-cmyk.cjs) cruza as canônicas, as imagens, o artigo de origem, o próximo destino e o sitemap. O [teste do blog](../blog/tests/cmyk-flow.cjs) compara os links dos cartões com os artigos públicos e com o JSON-LD sem depender de JavaScript.
4. A regressão de referência é `/blog/amp/boneco-de-papel-ordem-das-paginas.stories.amp.html`. Preserve a ausência de CSS no atributo de estilo do título, de `!important` no AMP e a presença dos atributos obrigatórios. Após uma publicação, verifique a URL efetivamente servida e solicite nova inspeção quando necessário.
