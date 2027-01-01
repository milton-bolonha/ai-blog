# Blog da Escola de Artes Gráficas e Design

O blog ensina arte-final e produção gráfica. O leitor pode começar por um artigo, praticar em um aplicativo, fazer um workshop e conhecer o manual ou os kits. O **Ads Post** ajuda a descobrir quais dúvidas vale a pena responder e a comparar como outras empresas apresentam suas ofertas.

## Sumário

1. [Abrir o blog](#inicio)
2. [Pesquisar anúncios e concorrentes](#pesquisa)
3. [Transformar uma pesquisa em pauta](#pauta)
4. [Editar e revisar o conteúdo](#edicao)
5. [Validar e publicar](#validacao)

<a id="inicio"></a>
## Abrir o blog

Execute os comandos deste guia **na raiz do repositório**. Confira [requisitos e instalação](../README.md#inicio), incluindo Node.js 26.15.1 e o [aviso sobre o ambiente local](../docs/update.md#publicar). Com as dependências instaladas, rode `npm run dev`.

| Área | Onde conferir |
| --- | --- |
| Artigos e categorias | [Blog na porta 3001](http://localhost:3001/blog/) |
| Aprendizado | [Trilha](http://localhost:3001/blog/trilha/) · [Tutoriais](http://localhost:3001/blog/tutoriais/) |
| Workshops | [Fechamento de PDF](http://localhost:3001/blog/workshop/) · [Capa dura](http://localhost:3001/blog/workshop/capa-dura/) |
| Produtos e aplicativos | [Loja na porta 3000](http://localhost:3000/) · [Catálogo](http://localhost:3000/catalogo/) |

Em produção, a loja e o blog compartilham o domínio do [cadastro público](../content/settings/business.json). O Next.js do blog fica em `blog/src/`. Os textos e as configurações editoriais ficam em [content](../content/).

<a id="pesquisa"></a>
## Pesquisar anúncios e concorrentes

Para estudar um novo negócio, comece pela pergunta que o cliente faria antes de comprar. Consulte o [roteiro do I/O Guidance](../docs/guidance.md#concorrencia) e confira o perfil do projeto antes de gastar créditos ou escrever artigos.

**Exemplo de pedido ao agente**

> Vamos abrir uma confeitaria de bolos sob encomenda em Ribeirão Preto. Pesquise concorrentes em fontes públicas, sem contratar serviços nem gastar créditos de IA. Compare as ofertas e como cada empresa recebe encomendas. Entregue um relatório com links, uma proposta para a primeira tela do site, três pautas para o blog e um teste para aumentar pedidos. Por enquanto, deixe o site e a agenda como estão.

**Para consultar pelo terminal**

```sh
npm run guidance -- ler concorrencia
npm run ads:check
npm run ads -- --search "impressão offset" --sem-ia
```

Os dois primeiros comandos são locais. O terceiro faz a pesquisa de anúncios sem chamar a IA, mesmo com a chave configurada. O termo pode sair do computador. Use palavras públicas, sem dados de clientes ou informações confidenciais.

| Objetivo | Comando | Uso de IA |
| --- | --- | --- |
| Conferir fontes e anúncios para uma expressão | `npm run ads -- --search "capa dura" --sem-ia` | Nenhum |
| Investigar contexto na imprensa | `npm run ads:noticias -- "embalagem"` | Nenhum |
| Comparar títulos para uma pauta | `npm run ads:titulos -- --search "capa dura"` | Pode consumir créditos |
| Escolher a pauta e gerar rascunho e capa | `npm run ads` | Pode consumir créditos |
| Direcionar a geração pelo assunto | `npm run ads -- --search "impressão offset"` | Pode consumir créditos |
| Manter um título definido pela redação | `npm run ads -- --title "Como conferir a dobra antes de imprimir?"` | Pode consumir créditos |

**Confira a origem.** Em [adsPost.json](../content/settings/adsPost.json) ou no Decap em **Settings → Ads Post**, revise país, idioma, temas e fontes. Nenhuma fonte marcada habilita todas as redes compatíveis antes das exclusões. Cada rodada usa uma [origem de pesquisa](../docs/ads-post.md#importacao). Uma integração ou lote configurado tem precedência sobre o GET público. `--sem-ia` dispensa a IA, mas o provedor escolhido pode ter custos próprios.

Sem integração ou lote, o GET consulta a primeira página do Ad Repository sem token e examina até 20 cartões. A cobertura varia por país e termo. Confira os links das peças, a data e a oferta no site oficial. Uma busca vazia, um bloqueio ou a falta de métricas não permitem estimar demanda ou desempenho.

**Leia os resultados.** Abra a pasta indicada no terminal em `.build/ads/<PAÍS>/<rodada>/`. O arquivo `resultados.txt` reúne as peças da pesquisa por termo. Em `relatorio.json`, `matches` contém as correspondências com todos os termos relevantes, `other` reúne as demais e `skipped` explica exclusões. O campo `eligible` conta as peças selecionadas para o perfil editorial atual. Uma peça pode corresponder à busca e ficar fora do setor da escola.

O CLI mostra os anúncios antes de comparar títulos. Se a IA responder 429, os resultados locais da busca ficam disponíveis e a reserva da tentativa é mantida. Consulte o [diagnóstico](../docs/ads-post.md#resultado) antes de repetir a geração. Para ler as peças já coletadas, basta abrir os arquivos da rodada.

<a id="pauta"></a>
## Transformar uma pesquisa em pauta

O CLI organiza os resultados de cada rodada. **O agente ou editor cruza as fontes e escreve a análise comercial** conforme o [modelo de relatório](../docs/modelo-concorrencia.md). Registre a síntese em `docs/concorrencia/<negocio>-<pais>-AAAA-MM-DD.md`. Preserve as consultas brutas em `.build/ads/`.

Estes exemplos de planejamento para a escola partem de dúvidas de leitura e não atribuem ofertas a concorrentes reais.

| Pergunta de compra | Decisão editorial | Próximo passo útil |
| --- | --- | --- |
| Quantas folhas entram no cálculo da lombada? | Revisar o [artigo de cálculo](../content/posts/calcular-lombada-de-livro.md) e reproduzir a conta com dois miolos | Experimentar o [app Livro](http://localhost:3000/apps/livro/) |
| Como evitar que a gráfica devolva meu PDF? | Conferir se o tutorial existente cobre a falha observada e acrescentar um exemplo verificável | Praticar no [workshop de PDF](http://localhost:3001/blog/workshop/) |

Em outra edição, adapte público, produtos, filtros e links com o [plano de transferência](../docs/update-30-12.md#perfil). Uma loja que imprime livros pode ser uma alternativa para o cliente ou uma parceira da escola. Só a classifique como concorrente direta se a oferta disputar a mesma decisão de compra.

<a id="edicao"></a>
## Editar e revisar o conteúdo

1. **Verifique o acervo.** Leia o [plano editorial](../content/plano-editorial-arte-final.md) e pesquise em [posts](../content/posts/) e [páginas](../content/pages/). Atualize a URL existente se a pergunta já estiver respondida. Para um texto novo, escolha um slug estável e comece com `draft: true`.
2. **Prepare o artigo.** Siga um [exemplo do acervo](../content/posts/calcular-lombada-de-livro.md). Revise título, descrição, data com fuso, autoria, categoria, tags, imagem e texto alternativo. Responda à pergunta no início, demonstre a solução e cite a fonte técnica. Inclua perguntas frequentes apenas quando forem úteis e respondidas na página.
3. **Confira a navegação.** Na [trilha](../content/trilha-arte-final.json), revise nível, sequência, `related` e `resources` quando o artigo fizer parte do percurso. Use `tutorial: true` para uma atividade reproduzível. Verifique se o artigo publicado aparece em uma categoria do menu, inclusive sem JavaScript. Acabamento e Imposição também entram em Fundamentos.
4. **Revise a mídia e o SEO.** Use imagens próprias ou autorizadas. Confira o recorte da capa, a canônica, o cartão social, os dados estruturados e os links internos. Revise a sequência de [Stories](../docs/stories.md) e o acesso aos [workshops](../docs/workshop.md). Corrija as fontes e regenere a saída.
5. **Confira o rascunho.** A geração local salva o Markdown e o JPEG em `.build/ads/` quando a pauta passa na revisão. Para incorporar um rascunho aprovado para edição, copie o Markdown para `content/posts/` e a capa para `content/public/posts/capas/`, respeitando os nomes e a referência da imagem. Preserve `adsMarket`, `adsLanguage` e `adsRequest` quando presentes. Use `npm run preview:drafts` com a [senha de prévia configurada](../README.md#build).

<a id="validacao"></a>
## Validar e publicar

Siga a [verificação da raiz](../README.md#verificacao). O build completo gera `.build/cmyk/landing-page/out/`. Com `npm start`, confira [o blog integrado](http://127.0.0.1:3000/blog/) em celular e desktop. Teste a categoria, a leitura, o anterior e o próximo, o Story e o destino comercial. Confira que rascunhos, arquivos de pesquisa e credenciais ficaram fora da saída pública.

Para editar pelo Decap em `/blog/admin/`, confira o projeto, a branch e o acesso do editor. O terminal gera arquivos locais. O botão do CMS e as Actions seguem o [fluxo de entrega e publicação](../docs/ads-post.md#ativar). O GET público permite preparar rascunhos. Mantenha a agenda e a publicação automática desligadas durante a adaptação de um novo negócio.
