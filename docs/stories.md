# Stories e categorias da escola

## Sumário

- [Catálogo de leitura](#catalogo)
- [Geração e validação AMP](#amp)

<a id="catalogo"></a>
## Catálogo de leitura

O menu oferece Fundamentos, Pré-impressão e Produção gráfica. Fundamentos reúne também Acabamento e Imposição. Os endereços específicos continuam acessíveis. Nos 42 artigos atuais, as três entradas do menu reúnem 23, 12 e 7 leituras, respectivamente.

Cada página de categoria traz os destaques e todos os demais títulos em cartões. A sequência de Stories é um atalho adicional. Ela mostra até 20 artigos depois dos destaques. O JSON-LD conta cada leitura uma vez. Na home, a faixa exclui as leituras que aparecem nas outras seções. Consulte [as regras de sequência](../blog/src/lib/story-sequence.cjs).

Com JavaScript, a faixa abre o leitor da página de origem e conserva a posição no fragmento do endereço. Sem JavaScript, as bolinhas apontam para as páginas AMP. Na visita direta ao AMP, a ordem editorial determina o próximo destino e o último aponta para o artigo. Os controles nativos dependem do visualizador.

<a id="amp"></a>
## Geração e validação AMP

1. Altere o Markdown ou os geradores em [prompt-digestion](../blog/src/lib/prompt-digestion/lib/ampStory.js). As antigas cópias de `content/public/amp` foram retiradas. Os arquivos por artigo são criados pelo build isolado.
2. Em ambiente limpo, use `npm run build` e `npm run stories:check -- --build`. Para gerar apenas os Stories, use `npm run stories` e `npm run stories:check`. A validação usa o validador AMP oficial. Para trabalhar offline, indique uma cópia confiável com `--validator=caminho/validator_wasm.js`.
3. Confira os pares HTML e JSON em `.build/cmyk/landing-page/out/blog/amp/`. O [teste de export](../.workspace/scripts/verify-cmyk.cjs) cruza as canônicas, as imagens, o artigo de origem, o próximo destino e o sitemap. O [teste do blog](../blog/tests/cmyk-flow.cjs) compara os links dos cartões com os artigos públicos e com o JSON-LD sem depender de JavaScript.
4. A regressão de referência é `/blog/amp/boneco-de-papel-ordem-das-paginas.stories.amp.html`. Preserve a ausência de CSS no atributo de estilo do título, de `!important` no AMP e a presença dos atributos obrigatórios. Após uma publicação, verifique a URL efetivamente servida e solicite nova inspeção quando necessário.
