# Ads Post · Plano de transferência de 30 de dezembro

Revisado em 02/01/2027. Este roteiro cobre o módulo Ads Post. Para o CRM, o radar e as artes, consulte o [inventário de janeiro](update-01-2027.md#inventário-técnico) e o [histórico entre edições](update-02-01.md).

**Estado na CMYK** — Gerador modularizado, diagnóstico local e kit prontos. Os demais projetos continuam intactos. A primeira entrega em cada destino deve ser um rascunho local com capa. O botão do Decap, a agenda e a publicação entram em etapas separadas.

## Sumário

1. [O que a pesquisa mediu](#pesquisa)
2. [Gerar e copiar o kit](#kit)
3. [Adaptar ao negócio](#perfil)
4. [Conferir a coleta e o primeiro rascunho](#rascunho)
5. [Integrar o site, o Decap e as Actions](#automacao)
6. [Liberar, atualizar e reverter](#entrega)
7. [Testes e limites desta entrega](#testes)
8. [Passar da CMYK para a Ponto](#ponto)
9. [Complemento de janeiro de 2027 · diagnóstico, mensuração e distribuição](update-01-2027.md)

<a id="pesquisa"></a>
## 1. O que a pesquisa mediu

Na rodada de 30/12 às 17h07 UTC, a pesquisa por “programação web ia” registrou `source: "portais"`, cinco respostas, nenhuma notícia exibida e zero chamadas à IA. As capturas mostram cerca de 87 anúncios na página da Meta e 59 no LinkedIn. O terminal apenas imprimiu os links dessas bibliotecas. O relatório antigo não guardou quantas matérias chegaram antes do filtro.

| Fonte | Requisição feita pelo CLI naquela rodada | Como interpretar |
| --- | --- | --- |
| Grandes Nomes da Propaganda, Promoview, Abigraf e EmbalagemMarca | Um `GET /wp-json/wp/v2/posts` em cada portal | Notícias do WordPress. `posts` é o nome da coleção |
| Clube de Criação | `GET /wp-json/wp/v2/ultima` | Notícias da coleção do portal |
| Meta, LinkedIn, Google e TikTok | Nenhuma | Links para abrir no navegador. O Google recebeu a região no link, sem filtro por palavra |
| Servidor do HTML de referência | Nenhuma | O HTML prevê `POST /api/busca` no modo servidor. O arquivo sozinho não fornece esse servidor |

A rodada de 18h12 UTC de “programação web” recebeu 65 notícias. O relatório conservou as contagens e descartou os títulos. Repeti a consulta às 18h55 UTC. Os cinco portais responderam com 65 itens, dois repetidos e 63 distintos. Nenhum tinha os dois termos no conjunto de título e resumo. Entre as correspondências parciais havia programação de TV e eventos Web Summit. Os textos da primeira rodada não podem ser reconstruídos a partir das contagens.

| Comando atual | Resultado local |
| --- | --- |
| `npm run ads:post -- --search "programação web" --sem-ia` | Consulta direta por GET no Ad Repository quando não houver integração ou lote. Pesquisa um termo e país por rodada, até 20 cartões da primeira página. Os links de consulta manual são complementares |
| `npm run ads:post -- --search "impressão offset" --sem-ia` | Só consultar anúncios, mesmo com chave configurada. O comando normal também imprime as peças antes de usar IA e conserva a pesquisa local se a IA falhar |
| `npm run ads:noticias -- "programação web"` | Só notícias. Faz até cinco GETs na CMYK, examina até 20 itens por origem e registra o que cada portal entregou em `research.diagnostics`. Se todos falharem, retorna erro |

Abra `resultados.txt` na pasta indicada pelo comando. O terminal exibe até dez correspondências e o arquivo guarda todas as peças com texto ou matérias válidas e distintas. Na pesquisa de anúncios, `matches` recebe as que contêm todos os termos relevantes, enquanto `other` separa as demais. Quando a página pública não tem correspondências completas, até cinco peças parciais aparecem no terminal em grupo próprio. Nenhuma pode justificar uma pauta por tema explícito. Vídeos ficam separados. O relatório identifica o arquivo em `source: "publico"` e `archive`. Não equivale a uma coleta em cada biblioteca oficial. Na pesquisa de notícias, `research.items` e `research.unconfirmed` separam as matérias confirmadas das demais. Quando não há correspondência completa, o terminal mostra uma amostra identificada das parciais e das respostas sem nenhum termo em título ou resumo. O relatório e o texto são locais. Não os envie ao Git.

Com uma fonte de anúncios, confira `source`, `method`, `sources`, `adsWithText` e `eligible`. Na Meta, `metaResults` detalha a primeira página por termo e o total após validar as peças. Uma peça pode chegar sem texto, ser repetida ou ficar fora do tema do negócio. A chave histórica `skipped.foraDaEscola` conta exclusões por setor. O total do site da biblioteca não é uma meta para a API nem uma métrica de desempenho.

<a id="kit"></a>
## 2. Gerar e copiar o kit

Na raiz da CMYK, com Node 26.15.1, execute

```sh
npm run ads:check
npm run ads:kit
```

O [exportador](../.workspace/scripts/ads-kit.cjs) cria uma pasta nova `.build/ads-kit-<sufixo>/` e mostra o caminho. Copie essa pasta para fora da área de build antes de trocar de branch ou limpar a saída. Ela não precisa ficar em um diretório público. O [modelo de perfil](../.workspace/scripts/ads-profile-template.cjs) substitui o da escola. O kit inclui os módulos, seis auxiliares, testes de fontes e agenda, configurações iniciais, um README e um manifesto com versões diretas obtidas do lockfile.

**Projeto novo** — Use a pasta como raiz. Rode `npm install`, revise o lockfile criado e rode `npm run test:ads`. A partir daí, use `npm ci` com esse lockfile.

**Branch ou projeto existente** — Preserve o conteúdo atual. Copie `blog/src/lib/ads-post/` e compare os auxiliares de `blog/src/lib/` com os existentes. Mescle os scripts `ads:post`, `ads:titulos`, `ads:noticias`, `ads:check` e `test:ads` e as dependências no pacote apropriado. O gerador de campanhas `ads:ads` é [um módulo separado](ads-ads.md). Não substitua o `package.json`, lockfile, `.gitignore`, cadastro comercial ou prompt de IA do destino. Confira que `.build/` e `.env*` ficam ignorados. Se o blog ainda se chamar `core`, adapte a pasta, os caminhos dos scripts, testes e `host.cjs` em conjunto.

O kit não leva contas, arquivos de ambiente, conteúdo de clientes, artigos, capas da escola, consultas anteriores, recibos, workflows ou chaves de publicação. `ads:kit` é o comando da edição que distribui o módulo. O projeto receptor usa os cinco scripts acima.

<a id="perfil"></a>
## 3. Adaptar ao negócio

Para levar a pesquisa de concorrentes junto com a ferramenta, adapte as seções de pesquisa do [AGENTS da raiz](../AGENTS.md), do [AGENTS do blog](../blog/AGENTS.md) e do [README do blog](../blog/README.md#pesquisa). Inclua o [roteiro de concorrência](guidance.md#concorrencia) no guia do destino e leve o [modelo de relatório](modelo-concorrencia.md). Preserve as regras próprias do destino e os blocos gerenciados pelo Next.js. Se o leitor I/O Guidance estiver instalado, confira `npm run guidance -- ler concorrencia`. Caso contrário, leia a seção diretamente no Markdown. Esses documentos são separados do kit neutro.

| Arquivo no destino | O que ajustar |
| --- | --- |
| `content/settings/business.json` | Preencher `siteUrl` com a origem HTTPS sem barra final para identificar o relatório da edição. Preservar `brandName`, `brandDescription` e o array `brandKeywords` do destino |
| `content/settings/ai.json` | Informar `gptModel` compatível com a saída estruturada e `body` com as orientações editoriais do negócio. Nenhum segredo |
| `content/settings/adsPost.json` | Substituir `themes`, escolher `market` e `language` coerentes, fontes, limites e frequência. O relógio da agenda usa `America/Sao_Paulo` |
| [profile.cjs](../blog/src/lib/ads-post/profile.cjs) | Na cópia neutra, preencher `terms`, `categories`, `author` e `cover.general.pt`. Revisar palavras excluídas, prompts, idiomas, links, caminhos reservados e cores. Manter `autoPublishFlag: null` durante a implantação |
| [host.cjs](../blog/src/lib/ads-post/host.cjs) | Ajustar raiz, pasta de conteúdo, ambiente local, região, criação de slug, leitura do acervo e renderização segura do Markdown. A pré-checagem da agenda precisa rodar antes da instalação das dependências |
| `assets/ads-cover.png` | Usar uma ilustração autorizada do destino ou mudar `cover.general.file`. Para variar por tema, preencher `cover.art` com expressão de correspondência, arquivo e descrições |
| `content/posts/` e `content/pages/` | Apontar para o acervo completo. Rascunhos também reservam títulos e slugs. Apenas artigos públicos entram em links de leitura |

Exemplos de configuração a validar separadamente com o catálogo e as categorias de cada site

| Destino | Termos sem acento no filtro | Pesquisa inicial | Conferência |
| --- | --- | --- | --- |
| Ponto Digital | `relogio de ponto`, `controle de jornada`, `rep p` | `relógio de ponto` | Remover exclusões de ponto da edição gráfica. Verificar o link para o catálogo e a nomenclatura do produto |
| StartUp Kit I/O | `site`, `programacao web`, `geracao de leads` | `programação web ia` | Avaliar a dúvida do empreendedor. Confirmar se o tutorial ou a demonstração existe antes de inserir o link |
| Outro negócio | `bolo`, `bolos`, `confeitaria` | `bolo de festa` | Conferir categoria, autoria, alt da capa e chamada comercial |

`terms` examina palavras ou expressões normalizadas da peça e do título. `themes` define o que buscar na rotação. Para manter notícias opcionais em outra edição, configure `press.language` e `press.portals` no perfil com fontes públicas revisadas e ative `sources.portais`. O kit neutro vem sem esses portais. Nenhuma matéria autoriza a geração sozinha.

<a id="rascunho"></a>
## 4. Conferir a coleta e o primeiro rascunho

1. Rode `npm run ads:check`. O diagnóstico verifica configurações, existência das ilustrações e textos alternativos, compatibilidade de ao menos um tema e leitura do acervo. Compare a contagem com o projeto real. Ele não autentica provedores.
2. Habilite `enabled` e `manualEnabled`. Mantenha `scheduleEnabled`, `autoPublish` e `publishEnabled` desligados. Use `output: "draft"`.
3. Comece sem tokens de plataformas de anúncios. Sem integração ou lote, o [leitor público](../blog/src/lib/ads-post/public-ads.cjs) faz um GET limitado no Ad Repository. Sem seleção, aceita todas as fontes compatíveis. As exclusões por pauta ou `--disable` são aplicadas depois. Para desligar tudo, use `enabled: false`. Preserve `node-html-parser` nas dependências. Mantenha o [contrato de coleta](ads-post.md#fontes-reais) para Meta, integração própria e lotes opcionais.
4. Com autorização de consulta, teste a busca com `npm run ads:post -- --search "relógio de ponto" --sem-ia`. Compare termo, país, rede e links com a página consultada. Separe atalhos, notícias e anúncios. O GET público não habilita publicação remota. Confira o [uso permitido do arquivo](https://www.adsrepository.com/terms-of-service). Não faça coleta em massa.
5. Após validar o orçamento e configurar a IA privada do destino, `npm run ads:titulos` avalia os títulos. `npm run ads:post -- --rascunho` escolhe e gera numa nova rodada. Cada comando pode consumir créditos. Não é necessário executar os dois. Para fixar o título, use `npm run ads:post -- --title "Como calcular as fatias do bolo de festa?" --rascunho`. Em uma geração local normal, omitir `--rascunho` permite inserir o artigo e a capa no acervo mesmo com a agenda desligada. Veja [a regra de entrada local](../blog/src/lib/ads-post/local-entry.cjs).
6. Abra `.build/ads/<país>/<rodada>/`. Confira `relatorio.json`, `draft: true`, JPEG, categoria, autor, links, FAQ e originalidade. Ausência de fonte válida ou de evidências independentes deve interromper a geração. Verifique o acervo antes de promover o rascunho.

<a id="automacao"></a>
## 5. Integrar o site, o Decap e as Actions

Esta etapa é opcional. A cópia por terminal funciona sem acesso de escrita ao GitHub. Na CMYK o código atual referencia `milton-bolonha/ai-blog`, dispara a partir de `master` e entrega na `cmyk`. Defina primeiro o repositório, a branch padrão, a branch editorial, a origem HTTPS e o diretório de exportação de cada destino.

| Integração a portar | Ajustes e critério de aceite |
| --- | --- |
| Blog e SEO | Integrar `post-region.cjs`, `post-image.cjs`, `blog-seo.cjs`, template e rota do artigo. Preservar `adsMarket`, `adsLanguage` e `adsRequest`. Conferir capa local na sincronização, cartão social e Story. Confirmar que rascunhos ficam fora do export, feed e sitemaps |
| Decap | Mesclar os campos de [decap.js](../blog/src/lib/prompt-digestion/bin/decap.js), o [widget](../content/public/admin/ads-post.js) e sua inclusão em `content/public/admin/index.html`. Revisar branch, coleções, `content/ads-pautas/`, limites, fontes e a lista de arquivos do build. Gerar a configuração pelo projeto |
| Botão protegido | Adaptar [ads-post.mjs](../netlify/functions/ads-post.mjs) ao domínio, repositório, workflow, título e job do destino. Exigir sessão e papel editorial. Verificar recusa sem permissão e acompanhamento por ID. Só a Function recebe o token de disparo |
| Geração | Adaptar [ads-post.yml](../.github/workflows/ads-post.yml) e [ads-ready.cjs](../.github/scripts/ads-ready.cjs). Rever condições de repositório e branch, checkout, horários, cache, concorrência, variáveis, nomes de segredos, build e caminhos de verificação. Cada negócio deve ter seu próprio histórico de consumo |
| Entrega | Ajustar [deliver-ads.cjs](../.github/scripts/deliver-ads.cjs) em conjunto com o workflow. Conservar verificação de SHA, não sobrescrever arquivos e gravar o par Markdown e capa de forma atômica. Separar credencial de escrita da geração e dos testes |
| Publicação futura | Se adotada, ajustar [publish-due.yml](../.github/workflows/publish-due.yml) e [publish-due.cjs](../.workspace/scripts/publish-due.cjs), inclusive `trigger_branch` e hook. Confirmar o destino do deploy e a prevenção de repetições |

Para dois negócios no mesmo repositório, use identificadores de workflow, nomes de variáveis, segredos, caches e grupos de concorrência independentes. Atualize o identificador que a Function consulta. Não substitua o workflow de uma edição pelo de outra. Use o [roteiro de ativação da CMYK](ads-post.md#ativar) somente como referência.

<a id="entrega"></a>
## 6. Liberar, atualizar e reverter

- [ ] **Terminal** — Conferir o kit, o diagnóstico e um rascunho por projeto. Registrar a versão do módulo e as diferenças do destino.
- [ ] **CMS** — Salvar o rascunho, editar e reabrir sem perder os campos. Repetir o mesmo pedido sem criar duas entradas.
- [ ] **Agenda** — Validar primeiro uma geração de rascunho, controle de cota, data, fuso, fila e recibo. Um pedido manual deve continuar privado.
- [ ] **Publicação** — Somente após autorização, definir o nome da variável exclusiva em `autoPublishFlag` e habilitar os controles do destino. Testar bloqueio por ausência de métricas, alteração concorrente ou falha do build. Conferir artigo, JPEG, Story e canônica no export. Não copiar chaves da CMYK.
- [ ] **Atualizações futuras** — Gerar outro kit e comparar o núcleo. Preservar `host.cjs`, `profile.cjs`, cadastros, ilustrações e integrações do receptor. Conferir alterações de contrato nos testes antes de atualizar.
- [ ] **Reversão** — Desligar a agenda, a publicação, o monitor e o disparo da edição afetada. Conservar recibos e rascunhos. Repor a versão anterior do módulo e validar o export antes de reativar.

<a id="testes"></a>
## 7. Testes e limites desta entrega

O [teste de portabilidade](../blog/tests/ads-kit.test.cjs) cria uma cópia neutra, verifica a proteção inicial e adapta o perfil a uma confeitaria. Simula anúncios e IA, verifica o tema, a autoria e a categoria, renderiza o Markdown e produz um JPEG local. O [teste da pesquisa](../blog/tests/ads-public.test.cjs) usa o termo das capturas e verifica os cinco GETs, os atalhos, as exclusões e a ausência de chamadas à IA. Os [testes do perfil](../blog/tests/ads-profile.test.cjs) preservam a autoria, os workshops e as orientações da escola.

O diagnóstico da CMYK leu 46 itens entre posts e páginas, cinco categorias e sete ilustrações. A cópia passou nos 19 testes incluídos, usando as dependências instaladas no workspace. A suíte do projeto passou em 173 testes, com lint e tipos aprovados. O build verificou 507 arquivos de texto. Os testes do export cobriram celular e desktop, com 32 combinações de rota e largura sem alertas e 42 Stories AMP válidos. O build ainda registra dois avisos de importação de JSON nas páginas dos workshops. As entradas dos scripts foram chamadas diretamente com Node 26.15.1. Não houve instalação limpa em outra máquina, consulta autenticada às bibliotecas, consumo de IA, alteração de outra branch ou publicação.

O teste de regressão confirmou que a pesquisa aparece antes da chamada de IA, uma única vez. A comparação e a redação foram interrompidas separadamente com respostas 429 simuladas. Os arquivos locais permaneceram disponíveis em ambas as falhas. Na Action, apenas a reserva foi registrada. Com `--sem-ia`, uma chave já configurada e cota local zerada, houve só a consulta de anúncios.

Na consulta pública de 30/12, o CLI recebeu 20 cartões para “programação web”. Restaram três anúncios com texto e dois vídeos de contexto. Uma peça continha os termos e nenhuma foi selecionada para a escola. Para “impressão offset”, quatro peças passaram pelo filtro editorial. A redação e a capa em modo agendado foram verificadas com respostas controladas. Nenhum anúncio foi tratado como prova de venda ou de veiculação atual.

<a id="ponto"></a>
## 8. Passar da CMYK para a Ponto

**Arquivo histórico de dezembro.** O arquivo externo `transferencia-ponto-guias.zip` reúne a pasta neutra `kit/`, o plano, o guia do Ads Post, o I/O Guidance e o modelo de relatório. As instruções para agentes e o README do blog estão em `referencias/` com a extensão adicional `.txt`, para adaptar ao projeto de destino. O manifesto SHA-256 permite verificar os arquivos extraídos. Os exemplos de resultados ficam fora do pacote. Para a próxima transferência, gere outro kit com `npm run ads:kit` e use o [roteiro vigente](update-02-01.md#transferencia). Salve também os demais trabalhos locais da CMYK antes de mudar de projeto.

**Quando o proprietário trocar o remoto** — Confira o endereço de destino antes de buscar qualquer referência. A nova `origin/master` deve ser a produção da Ponto. O nome local `ponto` pode designar uma versão anterior. Confira a pasta de trabalho e guarde mudanças pendentes da CMYK, inclusive arquivos ainda sem rastreamento. Não use reset na CMYK. O caminho sugerido abre outra pasta a partir da produção da Ponto e mantém a pasta atual intacta.

```sh
git status --short --branch
git remote get-url origin
```

Só depois de confirmar o remoto da Ponto e autorizar a busca, confira o commit e o cadastro público de produção.

```sh
git fetch origin master
git log -1 --oneline origin/master
git show origin/master:content/settings/business.json
```

Confirme a marca Ponto Digital Ribeirão e o domínio de produção. Se houver divergência, pare e identifique a origem correta. Use nome e pasta livres para a integração.

```sh
git worktree add -b integracao/ads-ponto ../ponto-ads origin/master
```

A nova árvore compartilha a configuração de remotos do repositório. Para manter dois remotos independentes, prefira clones separados. Em qualquer caso, descompacte fora do projeto e mescle apenas os arquivos necessários pelo [roteiro do kit](#kit). As referências da CMYK com extensão `.txt` servem para comparar pontos de integração. Nunca as ative em bloco.

**Primeira conferência na Ponto**

1. Preserve o catálogo, o domínio, as credenciais, as categorias e os dados do destino. Preencha o perfil neutro com os termos de controle de ponto, jornada, registro eletrônico e escalas. Revise a ilustração e seus direitos de uso. Não reutilize a lista de exclusões da escola, que bloqueia esses assuntos.
2. A amostra entregue pelo proprietário, de 28/12, tinha 28 registros de bibliotecas, 26 com texto. O filtro isolado encontrou cinco correspondências para “relógio de ponto”, nove para “escala 5x2” e nenhuma para “programação web”, antes da deduplicação. O gerador recusou a amostra. Mantenha essa proteção. Esses números servem para testar o filtro e não medem anúncios ativos ou desempenho.
3. Execute `npm run ads:check`, os testes do destino e a [conferência da coleta](#rascunho). Valide anúncios e notícias em comandos distintos. Com autorização de rede, use `npm run ads:post -- --search "relógio de ponto" --sem-ia` na primeira conferência. Uma consulta incompleta deve ficar identificada.
4. Antes de ativar o Decap ou as Actions, revise origens, escopos, autorizações, rotas, fuso, limites, cobertura comercial, SEO e exclusão de rascunhos. A geração, o agendamento e a publicação do kit começam desligados. Não houve operação Git, alteração da Ponto ou publicação nesta preparação.
