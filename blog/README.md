# Blog da Escola de Artes Gráficas e Design

O blog ensina arte-final e produção gráfica. O leitor pode começar por um artigo, praticar em um aplicativo, fazer um workshop e conhecer o manual ou os kits. O **Ads Post** ajuda a descobrir quais dúvidas vale a pena responder e a comparar como outras empresas apresentam suas ofertas.

## Sumário

1. [Abrir o blog](#inicio)
2. [Testar imagens para redes e anúncios](#artes)
3. [Pesquisar anúncios e concorrentes](#pesquisa)
4. [Transformar uma pesquisa em pauta](#pauta)
5. [Editar e revisar o conteúdo](#edicao)
6. [Validar e publicar](#validacao)
7. [Medir, revisar e distribuir](#marketing)
8. [Do diagnóstico à campanha](#campanha)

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

<a id="artes"></a>
## Testar imagens para redes e anúncios

### Transformar uma leitura em imagens

1. Com `npm run dev` ativo, abra [Imagens para redes no CRM](http://localhost:3000/dashboard/redes). Em produção, entre por `/login` após a [ativação do CRM](../crm/README.md).
2. Busque por lombada e selecione o artigo ou abra [as artes de Calcular lombada de livro](http://localhost:3000/dashboard/redes/calcular-lombada-de-livro).
3. Escolha **Carrossel**, **Quadrado**, **Story** ou **Resumo**. Confira **Baixar imagem PNG**. Para baixar a sequência numerada e a legenda, escolha Carrossel e aguarde **Baixar todas em ZIP**.
4. Confira a legenda e o endereço do artigo público. O navegador da equipe monta os arquivos sob demanda. O compartilhamento nativo depende do aparelho.

### Escolher a ferramenta de campanha

| Objetivo | Entrada na raiz | O que acontece |
| --- | --- | --- |
| Criar uma peça comercial visualmente | `npm run dev` na raiz | Abra [Anúncios](http://localhost:3000/dashboard/ads) ou o [Centro de Inteligência](http://localhost:3000/dashboard/inteligencia). [Guia de criação](../docs/ads-ads.md#criar-pelo-navegador) |
| Criar a campanha pelo terminal | `npm run ads:ads -- --segmento "Gráficas"` | Usa o histórico local e os textos da oferta. Gera seis imagens e duas legendas em `.build/ads-criativos/` |
| Preparar uma newsletter e textos sociais | `npm run multicanal -- calcular-lombada-de-livro` | Produz os arquivos em `.build/multicanal/calcular-lombada-de-livro/` |
| Gerar um novo artigo com pesquisa e IA | `npm run ads:post` | Pode consumir créditos e incluir o artigo com capa no acervo. Consulte a [tabela de pesquisa](#pesquisa) antes de executar |

O [CRM local](../README.md#testar) abre em **Meu dia**. **Imagens para redes** usa um artigo publicado e **Anúncios** promove um produto. O blog público conserva os Stories e o compartilhamento do link original. Os editores são exclusivos do CRM. Não existe uma rota `/blog/ads`.

<a id="pesquisa"></a>
## Pesquisar anúncios e concorrentes

Para criar uma campanha sem gerar artigo, abra [Anúncios no CRM](http://localhost:3000/dashboard/ads/). A última busca abre automaticamente. Pesquise um tema, clique em **Gerar meu anúncio** e ajuste o público, a arte e a legenda. Veja o [guia do editor](../docs/ads-ads.md#criar-pelo-navegador). Relatórios em arquivo continuam opcionais para o fluxo de terminal.

Para estudar um novo negócio, comece pela pergunta que o cliente faria antes de comprar. Consulte o [roteiro do I/O Guidance](../docs/guidance.md#concorrencia) e confira o perfil do projeto antes de gastar créditos ou escrever artigos.

**Exemplo de pedido ao agente**

> Vamos abrir uma confeitaria de bolos sob encomenda em Ribeirão Preto. Pesquise concorrentes em fontes públicas, sem contratar serviços nem gastar créditos de IA. Compare as ofertas e como cada empresa recebe encomendas. Entregue um relatório com links, uma proposta para a primeira tela do site, três pautas para o blog e um teste para aumentar pedidos. Por enquanto, deixe o site e a agenda como estão.

**Para consultar pelo terminal**

```sh
npm run guidance -- ler concorrencia
npm run ads:check
npm run ads:post -- --search "impressão offset" --sem-ia
```

Os dois primeiros comandos são locais. O terceiro faz a pesquisa de anúncios sem chamar a IA, mesmo com a chave configurada. O termo pode sair do computador. Use palavras públicas, sem dados de clientes ou informações confidenciais.

| Objetivo | Comando | Uso de IA |
| --- | --- | --- |
| Conferir fontes e anúncios para uma expressão | `npm run ads:post -- --search "capa dura" --sem-ia` | Nenhum |
| Investigar contexto na imprensa | `npm run ads:noticias -- "embalagem"` | Nenhum |
| Comparar títulos para uma pauta | `npm run ads:titulos -- --search "capa dura"` | Pode consumir créditos |
| Escolher a pauta e incluir artigo e capa no acervo local | `npm run ads:post` | Pode consumir créditos |
| Guardar apenas o rascunho privado e a capa | `npm run ads:post -- --rascunho` | Pode consumir créditos |
| Direcionar a geração pelo assunto | `npm run ads:post -- --search "impressão offset"` | Pode consumir créditos |
| Manter um título definido pela redação | `npm run ads:post -- --title "Como conferir a dobra antes de imprimir?"` | Pode consumir créditos |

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
5. **Confira o destino.** O gerador local preserva o material de pesquisa em `.build/ads/`. O artigo validado entra em `content/posts/` e o JPEG em `content/public/posts/capas/`. A sinalização `reviewed: false` é informativa. `draft: false` e a data de publicação definem quando o artigo fica elegível. Para guardar só a geração privada, use `--rascunho`. A [prévia protegida](../README.md#build) atende os rascunhos presentes em `content/posts/`.

<a id="validacao"></a>
## Validar e publicar

Siga a [verificação da raiz](../README.md#verificacao). O build completo gera `.build/cmyk/landing-page/out/`. Com `npm start`, confira [o blog integrado](http://127.0.0.1:3000/blog/) em celular e desktop. Teste a categoria, a leitura, o anterior e o próximo, o Story e o destino comercial. Confira que rascunhos, arquivos de pesquisa e credenciais ficaram fora da saída pública.

Para editar pelo Decap em `/blog/admin/`, confira o projeto, a branch e o acesso do editor. O terminal gera arquivos locais. O botão do CMS e as Actions seguem o [fluxo de entrega e publicação](../docs/ads-post.md#ativar). O GET público permite preparar rascunhos. Mantenha a agenda e a publicação automática desligadas durante a adaptação de um novo negócio.

<a id="marketing"></a>
## Medir, revisar e distribuir

1. Leia [marketing da escola](../docs/marketing.md) para configurar a leitura do Google. `npm run seo -- --sync` traz as buscas. `npm run seo` reabre o estudo do período sem nova consulta. Priorize páginas já impressas e preserve seus caminhos.
2. Compare as perguntas com o [radar](../docs/radar.md) e o [funil de atendimento](../docs/funil.md). Só a ação **criar** tem ID para `npm run seo -- --gerar ID`. A redação consome a cota de IA e inclui o texto validado e a capa no acervo local. Acrescente `--rascunho` para manter apenas a cópia privada.
3. Abra **Imagens para redes** no CRM para baixar a arte no próprio navegador. Para preparar [campanhas locais](../docs/multicanal.md) a partir do export integrado, rode `npm run multicanal:imagens -- calcular-lombada-de-livro` na raiz, substituindo o slug. O build local, a Netlify e a CI mantêm o site independente desse lote. Compare o resultado com `npm run marketing` e consulte as sugestões do [Centro de Inteligência](../docs/radar.md#centro-de-inteligência).
4. Em **Settings** no Decap, confira **Cidades e serviços da escola**, **Radar de concorrentes** e as integrações. Consulte [as duas opções de login](../docs/decap.md) antes de mudar o backend. No GitHub OAuth a pessoa edita com a própria permissão de escrita. A geração por terminal e Actions continua independente do login.

<a id="campanha"></a>
## Do diagnóstico à campanha

Execute na raiz. Comece com `npm run radar` para reunir as buscas já feitas e depois `npm run seo`. Sem uma conta Google conectada, o diagnóstico já encontra textos sem referências no corpo de outros artigos, sugestões de links, metadados incompletos e possíveis lacunas por tema. A trilha e as recomendações automáticas ficam fora dessa contagem. Confira a [análise da escola](../docs/concorrencia/escola-arte-final-br-2027-01-01.md).

Para ler dados reais, use o [guia do Google](../docs/google.md). Coloque o `G-…` em **Settings → Third-Party Integrations → Google → Analytics ID**. A leitura pela API usa o número da propriedade e a dimensão de evento `source_path`. `npm run marketing -- --sync` atualiza busca e eventos. Sem `--sync`, consulte os relatórios locais. Compare leitura, clique, pedido confirmado e venda separadamente.

Ao preparar a divulgação de um artigo publicado, confira em `.build/multicanal/<slug>/` a newsletter HTML e de texto, além das versões para LinkedIn, Instagram, WhatsApp, Facebook, Shorts e Pinterest. `npm run multicanal` processa o acervo elegível. A distribuição depende de revisão e autorização.

Para gerar as artes de todos os artigos, confirme que `npm run build` já exportou a versão atual do site. Rode `npm run multicanal:imagens` e depois `npm run test:campanhas`. A verificação compara o manifesto `.build/multicanal/imagens.json` aos Stories do export e confere cada ZIP, PNG e legenda. Abra os quatro formatos em `.build/multicanal/<slug>/imagens/`. O comando por slug conserva o manifesto do último lote completo.

O `/llms.txt` orienta a leitura pública. No repositório, consulte [AGENTS.md](AGENTS.md) e `npm run guidance -- ler agentes`. Um pedido útil ao assistente é “Revise o artigo de lombada com os dados disponíveis, sugira dois links contextualizados e prepare uma newsletter e um roteiro de Shorts sem enviar nada”. Mantenha tokens e relatórios fora do conteúdo e do WebMCP.
