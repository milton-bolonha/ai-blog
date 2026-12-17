# Revisão técnica do repositório e dos apps gráficos

**16 de dezembro de 2026** · Branch `cmyk` · Revisão `61d1b7f` e árvore de trabalho local

## Atualização de 17 de dezembro — prévia editorial, dependências e lint

### Sumário

O Draft Mode voltou a permitir a leitura dos artigos por editores, tanto no site integrado quanto no computador. A auditoria caiu de 12 pacotes com alerta alto para zero em produção e de 16 para zero na instalação completa. O ESLint passou com zero erros e zero avisos nas fontes dos dois workspaces. Os números abaixo substituem as medições da primeira rodada para esses três itens.

### O que mudou no Draft Mode

A primeira correção havia removido o acesso à prévia ao retirar os corpos dos rascunhos do export. Os Markdown, o agendamento e a coleção Posts do Decap continuaram presentes. A rota recuperada é `/blog/draft/`. Ela lista rascunhos, artigos agendados e restritos. Cada artigo tem um endereço compartilhável entre revisores. A tela de leitura editorial exibe título, autor, data, categorias, capa e corpo com o mesmo conversor de Markdown sanitizado do blog. A prévia dispensa consultas externas de oEmbed.

- **Equipe.** No projeto Netlify integrado, com o build na raiz, configure `DRAFT_PREVIEW_PASSWORD` no ambiente de execução das Functions e faça um deploy daquele contexto. Acesse `/blog/draft/` pelo domínio HTTPS do site com o usuário `editor`. A senha é compartilhada e deve ter pelo menos 16 caracteres. A função lê a revisão editorial incluída naquele deploy. [Ambiente das Functions na Netlify](https://docs.netlify.com/build/functions/environment-variables/)
- **Local.** Configure a variável no terminal ou em `core/.env` e, com as dependências instaladas, execute `node scripts/preview-drafts.cjs` na raiz. O atalho do projeto é `npm run preview:drafts`. Abra `http://127.0.0.1:3002/blog/draft/`. Uma atualização da página já reflete o Markdown salvo. [Instruções para os editores](README.md#prévia-editorial-no-site)
- **Controle de acesso.** A autenticação precede a leitura dos arquivos. Sem uma senha configurada, a função responde 503. Uma solicitação sem credenciais válidas recebe 401, inclusive por `HEAD`. As respostas indicam `no-store` para navegador e CDN. A senha fica no servidor e a publicação estática continua filtrando os itens reservados.
- **Verificação da entrega.** O manifesto gerado pela ferramenta de empacotamento da Netlify incluiu as duas rotas de prévia. O ZIP, extraído e executado em um diretório separado, incluiu 19 arquivos Markdown no pacote privado e abriu os dez artigos elegíveis após login. No Edge, um editor autenticado abriu o índice local e leu um artigo. Em outra sessão, anônima, ambos os endereços devolveram 401 e `no-store`. A ativação no domínio de produção depende da configuração e do deploy acima. [Configuração de Functions](https://docs.netlify.com/build/functions/configuration/)

### Dependências por prioridade

| Escopo da auditoria npm | Críticos | Altos | Moderados | Baixos |
| --- | ---: | ---: | ---: | ---: |
| Produção na primeira rodada | 0 | 12 | 46 | 2 |
| **Produção agora** | **0** | **0** | **46** | **0** |
| Instalação completa na primeira rodada | 0 | 16 | 60 | 5 |
| **Instalação completa agora** | **0** | **0** | **50** | **1** |

Os 12 nomes representam pacotes sinalizados, incluindo os dependentes de uma mesma falha. A ordem abaixo segue os caminhos de execução que motivaram as correções. [Critérios e severidade do npm audit](https://docs.npmjs.com/cli/v11/commands/npm-audit/)

1. **Coleta de conteúdo.** Atualizei `puppeteer` e `puppeteer-core` para 26.2.0. O lockfile passou a resolver `@puppeteer/browsers` 3.3.3 e `chromium-bidi` 157.0.8090-0. Testei a coleta e o encerramento do navegador com o Puppeteer atualizado e Edge em modo headless. O Chrome padrão instalado pelo Puppeteer (160.0.8195.19) também abriu e leu uma página de teste no workspace.
2. **Proxies e extração.** A atualização removeu do grafo `basic-ftp`, `get-uri`, `pac-proxy-agent`, `proxy-agent`, `extract-zip` e `tar`. Os seis deixaram de aparecer tanto no lockfile quanto na lista de alertas altos.
3. **Geração editorial.** O core passou a declarar a dependência direta `openai` 6.49.0. A árvore resolve `zod` 4.6.7. Os testes exercitaram o cliente real com respostas simuladas e verificaram o registro de erros com credenciais fictícias.
4. **Ferramentas auxiliares.** Atualizei os tipos de Edge Functions para 5.0.0 e removi dois pacotes Stackbit sem consumidores. A coleção Decap e o modelo existente em `.stackbit` foram preservados. A CI passa a bloquear alertas altos e críticos em toda a instalação.

Os 46 moderados de produção incluem as cadeias de MJML, i18next, node-html-parser e Showdown. Na instalação completa há ainda quatro moderados e um baixo adicionais. As depreciações de Sass registradas no build são um trabalho separado do ESLint.

### Os 16 avisos de lint

Oito avisos vinham de dependências de hooks. Corrigi as dependências e o ciclo de vida das animações, dos listeners e dos recursos gráficos para permitir a desmontagem e a remontagem dos componentes. Os outros oito vinham de elementos `img`. As imagens usam `next/image` com dimensões ou contêiner dimensionado. O catálogo e as páginas de cidade passaram a compartilhar o comportamento de imagem ausente, verificado com uma resposta 404 controlada no navegador. A CI exige zero avisos. O protótipo local `src/components/novo-estilo`, já ignorado pelo Git da landing, fica fora do conjunto de fontes entregues analisado pelo ESLint.

### Verificações desta entrega

- **Instalação e regressão.** `npm ci` com o CLI oficial instalou 1.160 pacotes na cópia temporária e no workspace. Os 27 testes passaram em ambas as instalações. Cobrem credenciais nos logs, revisão local e hospedada, seleção de publicações, sitemap, contato e cálculo de imposição. O TypeScript da landing e o tipo usado pela Edge Function de geolocalização passaram. O ESLint estrito examinou 283 arquivos, com zero erros e zero avisos.
- **Build integrado.** O Next gerou 21 páginas no core e 222 na landing. O verificador aprovou 82 arquivos de texto no blog e 647 na saída integrada. Uma conferência adicional em ambas as saídas confirmou a ausência de diretórios de rascunho e de arquivos de ambiente. As duas configurações fictícias de teste continuaram presentes na entrada.
- **Apps no Edge.** Abriram as cinco rotas em desktop e celular. Passaram o cálculo de lombada e a geração do PDF, o download JSON da modelagem, os ajustes da imposição, o preflight e a mudança de etapa da OP. A navegação de volta à escola, as âncoras e o histórico passaram nos modos vertical e horizontal. O teste terminou com zero erros de JavaScript nas rotas dos apps.
- **Conteúdo da entrega.** Identifiquei um `.env` aninhado no jogo Pixel da cópia de referência e no seu export antigo. O build remove arquivos `.env` e `.env.*` exclusivamente de cada novo diretório exportado. O verificador interrompe a publicação se restar alguma cópia. O teste de regressão usa arquivos fictícios e confere que os originais e a referência permanecem intactos.
- **Integridade da referência.** A comparação dos 2.072 arquivos, por caminho e conteúdo, produziu o SHA-256 `e2055994cf05519baf93c6cf84e1e8ade4a61fab72a11c2a0fd67fd0b6c6f3e4` antes e depois das correções. Todos os builds desta rodada foram direcionados à cópia temporária.

### Integridade do npm desta máquina

O arquivo `C:\Program Files\nodejs\node_modules\npm\lib\cli.js` mediu 69.105 bytes. O arquivo correspondente do npm 11.13.0 oficial mediu 407 bytes. Os SHA-256 foram, respectivamente, `d065be7e31428095d0970112b9a518002bb5c1ff517036b68f0c03558bf1a23b` e `67666f06479f9b0bbc01412c198caadd4287d34d5ed74a02871ea78f186451e7`. Houve também uma tentativa de conexão com um serviço externo durante uma execução offline do CLI global. A comparação confirma a divergência do arquivo. A causa e eventual exposição de credenciais seguem indeterminadas. Recomendo reinstalar o npm a partir de uma distribuição confiável antes de usar credenciais de publicação nessa máquina. [Metadados oficiais do npm 11.13.0](https://registry.npmjs.org/npm/11.13.0)

Para validar a entrega, usei o CLI do tarball oficial após conferir o SHA-512 publicado. Ele reproduziu o lockfile byte a byte em uma segunda pasta. Os 1.278 tarballs registrados apontam para o registry oficial via HTTPS e têm integridade SHA-512. O SHA-256 do lockfile é `b1921c1bb756cfbfadbeff474b1f7e6eea5b38618654bd66e0d50f0af14c2c2f`. [Tarball oficial verificado](https://registry.npmjs.org/npm/-/npm-11.13.0.tgz)

## Histórico da primeira rodada de correções em 16 e 17 de dezembro de 2026

A revisão abrangeu publicação, automação editorial, dependências, configuração de hospedagem, navegação, catálogo e os cinco apps. A tabela registra as mudanças nas fontes. O diagnóstico original, ao final, preserva as medições que motivaram o trabalho.

| Prioridade | Mudança aplicada | Evidência |
| --- | --- | --- |
| 1. Rascunhos e material exclusivo | O core filtra páginas e posts antes de construir o índice. A rota de prévia e o desbloqueio por senha no navegador foram removidos. A landing exige item público, publicado e com data atingida. As listas recebem apenas metadados permitidos. | Testes com conteúdo reservado em rota, dados Next, JavaScript e XML. A sincronização remove histórias AMP despublicadas e preserva os arquivos próprios do destino. |
| 2. Credenciais | Os workflows e seus geradores entregam as chaves apenas à etapa que precisa delas. O checkout descarta credenciais. O PAT do espelho fica no passo de publicação. A geração de texto e imagens registra o estado da etapa. | Testes dos workflows gerados, do atualizador legado e do logger com chaves fictícias, inclusive com depuração ligada. Os testes usam serviços simulados. |
| 3. Livro e imposição | Alterar os dados do livro invalida o cálculo usado pelo PDF. O arquivo usa jsPDF local sob demanda. O cálculo e o SVG de imposição usam as mesmas medidas de pinça, sangria e área útil. A prévia desenha até 400 peças e informa o total calculado. | Testes de borda, área útil vazia e tiragem grande. |
| 4. Arquitetura e publicação | Catálogo e cidades compartilham a renderização de especificações e Markdown sanitizado. Os dois workspaces escapam os metadados em JSON-LD. A home perdeu props sem uso e a navegação usa IDs de seção. O sitemap usa rotas concretas com HTML existente. | Testes de serialização, índice editorial e sitemap. A etapa de cópia valida o novo blog antes de substituir a cópia distribuída. |
| 5. Automação | O ESLint roda diretamente nos dois workspaces. Node e as ações de CI têm versões fixadas. A CI executa instalação limpa, lint, testes, build e navegação em Chromium. As falhas obrigatórias se propagam à CLI. | Testes de interrupção do pipeline e de regeneração dos workflows. |

### Alcance operacional

O site público é estático. Para oferecer prévias ou leitura de membros com conteúdo integral, será necessária uma origem que autentique a requisição antes da entrega. O histórico Git contém fontes editoriais e caches anteriores. Cabe conferir a visibilidade do repositório, os logs antigos do GitHub, o escopo do PAT e os deploys que ainda podem servir o bundle antigo. Uma exposição histórica confirmada exige rotação na origem da credencial e revisão dos registros de uso.

Removi a cópia gerada dos dez corpos em `content/cache/allPostsDraftMode.json` depois de conferir que os dez textos coincidem com seus Markdown de origem. O Git passa a ignorar esse cache. A automação continua enviando alterações editoriais para o destino já configurado em `origin/master`, inclusive fontes de rascunhos. A filtragem do site protege a distribuição de HTML, JSON, feeds e histórias AMP. A confidencialidade das fontes também depende das permissões de leitura do Git. [Segurança de logs e credenciais no GitHub Actions](https://docs.github.com/en/actions/reference/security/secure-use)

### Medições depois da correção

| Medida local | Referência anterior | Export isolado |
| --- | ---: | ---: |
| Páginas em `blog/draft` com o corpo nas props | 10 | 0 |
| Dados da home em `pageProps`, bytes de JSON UTF-8 | 18.301 | 823 |
| URLs do sitemap principal que apontam a um HTML ausente | 29 | 0 de 220 |
| Ferramentas no sitemap principal | 0 | 5 |
| Scripts de entrada em gzip, home | 317.487 bytes | 320.840 bytes |
| Scripts de entrada em gzip, Imposição | 261.063 bytes | 263.063 bytes |
| Scripts de entrada em gzip, Livro | 258.355 bytes | 260.569 bytes |

As props da home caíram 95,5%. Os scripts da primeira visita cresceram ligeiramente nas três páginas medidas, após as mudanças de dependências e de aplicação. As medições somam os arquivos referenciados no HTML e comprimem cada um separadamente. A latência em celulares reais e o custo dos scripts após a primeira interação seguem sem medição. O índice editorial agora é reaproveitado por processo de build. A estimativa histórica de 1.344 leituras vinha da análise do fluxo anterior. A duração de cada build depende, entre outros fatores, do número de workers e do cache local.

A configuração Netlify de cada projeto aponta para o export público. O preview local usa o mesmo servidor estático que os testes, com a montagem do blog em `/blog/`. Os aliases em `/helpers` passaram a refletir os feeds e sitemaps do blog gerado. Os três formulários enviam uma única submissão com os campos de contato declarados. O endpoint opcional de e-mail deve estar na origem do site. Na ausência dele, o envio usa o Netlify Forms. A notificação ao destinatário depende da configuração na hospedagem e foi testada localmente com envio simulado. [Configuração de formulários no Netlify](https://docs.netlify.com/manage/forms/setup/)

### Verificações locais

- Em uma cópia limpa, `npm ci` instalou 1.687 pacotes com Node 24.16.0, npm 11.13.0 e o lockfile entregue. A suíte de regressão passou em 22 testes. O TypeScript da landing passou com verificação integral. O ESLint analisou 280 arquivos de código dos dois workspaces, com zero erros e 16 avisos na landing. Oito avisos tratam de dependências de hooks e oito de imagens HTML. A compilação do core também sinalizou usos legados de Sass, entre eles `@import` e `mix`. Esses avisos continuam abertos.
- O comando da raiz `npm run build` terminou com código 0 na cópia de entrega. O core gerou 21 páginas na etapa do Next. O guardião aprovou 82 arquivos de texto nessa saída. No export integrado, o Next gerou 222 páginas da landing e o guardião aprovou 647 arquivos de texto. A proteção rejeitou o material de referência antigo. Os testes negativos usam conteúdo e credenciais fictícios.
- No Edge, as cinco rotas abriram em desktop e celular. Passaram o download do blueprint após editar e recalcular o livro, o download JSON da modelagem, os ajustes de imposição, o preflight demonstrativo e a navegação da OP no celular. O PDF foi gerado com requisições externas bloqueadas. As funções de produção da OP e a análise de arquivos do preflight continuam no estágio demonstrativo descrito nas páginas.
- No blog, a inspeção conferiu 271 referências a recursos do Next, 34 ícones, 18 arquivos JSON de páginas e 34 URLs dos sitemaps. No Edge, a navegação da home do blog para uma categoria usou o prefixo `/blog/_next/data/`. O teste do preview exercitou GET, HEAD, 404, 405 e isolamento de `/blog/` em localhost.
- O teste completo de navegação terminou com código 0 contra o export de entrega. No retorno de um app para `/#apps`, a home vertical mantém a seção em vista enquanto os blocos anteriores carregam e devolve a rolagem ao leitor na primeira interação. O teste verificou as duas configurações de layout, os CTAs da home, histórico e setas no modo horizontal. A segunda configuração foi exercitada variando as props recebidas pela página no navegador.
- A comparação SHA-256 de 2.072 arquivos cobriu os exports, intermediários do Next, árvores públicas e material de consulta. O resumo agregado de caminhos e conteúdo permaneceu `e2055994cf05519baf93c6cf84e1e8ade4a61fab72a11c2a0fd67fd0b6c6f3e4`. Os builds, o servidor e os downloads de teste usaram pastas temporárias. A hospedagem e o Git remoto permaneceram fora da execução.

### Dependências e risco residual

| Auditoria npm dos pacotes de produção | Críticos | Altos | Moderados | Baixos | Total |
| --- | ---: | ---: | ---: | ---: | ---: |
| Resolução inicial do checkout | 3 | 76 | 42 | 2 | 123 |
| Lockfile entregue, consulta em 17/12/2026 | 0 | 12 | 46 | 2 | 60 |

A contagem representa pacotes sinalizados pelo npm, inclusive dependentes transitivos. O lockfile fixa Next 16.5.2 nos dois workspaces, jsPDF 4.2.1 e MJML 5.4.1. Removi dependências sem consumidores, inclusive o extrator de títulos que instalava toda uma cadeia de ferramentas de release. O CLI MJML compilou um modelo sintético no caminho legado e outro com espaços. A auditoria que também inclui ferramentas de desenvolvimento registrou 16 altos, 60 moderados e 5 baixos, com zero críticos. A CI bloqueia novos resultados críticos na árvore de produção.

Os 12 altos incluem Puppeteer e dependências do navegador e do gerenciamento de proxies, além de OpenAI e Zod. O coletor mantém a sandbox do Chromium e encerra o navegador mesmo quando a leitura falha. A troca de versões principais dessas integrações ainda requer teste dos consumidores editoriais. Entre os moderados estão a cadeia MJML, i18next, node-html-parser e Showdown. Para Showdown, a auditoria indicou ausência de atualização corretiva no pacote. Se houver migração do conversor, comparar o texto de parágrafos e os títulos usados nos índices já publicados.

## Diagnóstico histórico de 16 de dezembro

### Sumário do diagnóstico inicial

**A primeira correção deve ser retirar os rascunhos do material que vai para o site.** Contei dez páginas de rascunho no export local e as dez contêm o corpo do texto nos dados enviados ao navegador. A segunda prioridade é impedir que as rotinas editoriais escrevam credenciais nos logs. A terceira é corrigir a calculadora de livro, que pode entregar ao usuário um PDF com as medidas de um cálculo anterior.

As cinco ferramentas têm rotas independentes, um catálogo compartilhado e testes de uso. Essa divisão atende bem ao tamanho dos apps. O custo de manutenção concentra-se em três lugares específicos: o catálogo e suas variantes por cidade repetem regras, o gerador de sitemap decide sozinho o que publicar e o componente de imposição mistura unidades físicas, cálculo e desenho. É possível corrigir esses pontos em etapas e preservar a estrutura de rotas.

| Prioridade | Evidência principal | Decisão recomendada |
| --- | --- | --- |
| Antes da próxima publicação | 10 de 10 HTMLs de rascunhos contêm texto nas props | Excluir conteúdo privado de todos os arquivos públicos e verificar o export final |
| Antes da próxima automação editorial | Três workflows imprimem um arquivo com chaves e o modo de depuração também registra credenciais | Corrigir os workflows, o gerador e o logger. Conferir o histórico de execução |
| Antes de usar o PDF em produção gráfica | Formulário, medidas e nome do download podem representar versões diferentes do livro | Vincular a exportação ao último cálculo válido |
| No próximo ciclo | A prévia da imposição usa a pinça em um eixo diferente do cálculo. O lint da landing falha antes de analisar o código | Unificar a geometria e restaurar as verificações de qualidade |
| Na sequência | A home envia dados que não usa e o catálogo é relido para cada combinação cidade × item | Reduzir as props e construir um índice editorial por execução do build |

## O que foi revisado

Examinei os workspaces `core` e `landing-page`, os quatro workflows do GitHub Actions, os manifestos npm, as configurações Netlify, a geração de sitemap e os caminhos de dados das páginas e dos cinco apps. Segui o conteúdo desde os Markdown e caches até a exportação, e as chaves desde os triggers até o logger. Medi bytes e contei páginas no material local. As indicações de linha abaixo referem-se à revisão identificada no cabeçalho.

O trabalho desta revisão é o diagnóstico e este relatório. As evidências de segurança vêm do código e dos arquivos de saída locais. A configuração efetiva da hospedagem, o acesso de terceiros, o histórico de logs do GitHub e a latência de usuários reais permanecem sem verificação.

## Segurança e publicação

### 1. Rascunhos chegam ao navegador antes do controle de acesso · alta

O core gera caminhos estáticos a partir dos rascunhos e dos posts agendados. O carregador devolve o corpo completo nas props. A interface decide em React se deve mostrar o formulário ou o artigo. O build da raiz copia o blog para a pasta pública da landing. Contei **dez páginas com corpo nas props** tanto na cópia local em `landing-page/public/blog/draft` quanto em `landing-page/out/blog/draft`. São duas cópias dos mesmos dez itens. O cache de rascunhos também está no Git, o que traz uma segunda questão de confidencialidade se o repositório for público. Evidência em `core/src/pages/draft/[slug].js` (20, 40–55), `core/src/containers/RestrictedPageContainer.js` (6), `package.json` (23–25) e `netlify.toml` (3). [Como o Next entrega props estáticas](https://nextjs.org/docs/pages/building-your-application/data-fetching/get-static-props)

**Correção e aceite.** Excluir rascunhos e agendados do export público. Se a equipe precisa de prévia, entregar o corpo por uma origem que autentique o leitor antes de responder. Na migração, revisar os caches versionados, os deploys anteriores e o cache da hospedagem. Usar um rascunho sintético com marcador em um build de teste e exigir zero ocorrências desse marcador no HTML, JSON e JavaScript públicos.

Há um risco semelhante para futuros itens exclusivos da landing. As páginas de posts, catálogo e cidades aplicam a condição de membro depois de receber o conteúdo, e a função de listagem inclui o corpo dos itens publicados. Os sete Markdown atuais têm `public: true`, dos quais seis estão publicados. Antes do primeiro item exclusivo, criar uma projeção pública com título e resumo e reservar a leitura integral à origem autenticada. Ver `landing-page/src/lib/posts.ts` (57, 110), `src/pages/posts/[slug].tsx` (71), `src/pages/catalogo/[slug].tsx` (194) e `src/pages/cities/[city]/[slug].tsx` (199), todos os três últimos na landing.

### 2. Credenciais passam por dois caminhos de log · alta

Três workflows montam `core/.env` com chaves de serviços e imprimem o arquivo. O gerador de workflow contém a mesma instrução. Separadamente, o trigger automático habilita depuração e o pipeline envia os campos de credenciais ao logger. Corrigir só os YAML deixaria o segundo caminho ativo e permitiria que a geração reintroduzisse o primeiro. A exposição histórica depende de quais jobs rodaram, das credenciais fornecidas e do mascaramento de cada log. Ver `.github/workflows/watch-ai-drafts.yml` (35), `watch-ai-settings.yml` (40), `watch-schedule-gpt-settings.yml` (27), `core/src/lib/prompt-digestion/lib/cron.js` (73), `triggers/chatGPT-auto.js` (20–24) e `digest-pipeline.js` (82–96) na mesma árvore de digestão. [Orientação do GitHub sobre logs e mascaramento](https://docs.github.com/en/actions/reference/security/secure-use)

**Correção e aceite.** Injetar as chaves via ambiente apenas no passo que as usa. Registrar somente campos de diagnóstico autorizados, como nome da etapa e duração. Rodar o gerador e o logger em fixture com identificadores fictícios e verificar que nenhum chega à saída. Conferir execuções anteriores com acesso restrito e rotacionar as credenciais cuja exposição for constatada. O inventário da árvore rastreada não encontrou arquivos `.env` versionados.

### 3. Permissões da automação e versões de dependências · alta no CI

O workflow de páginas solicita `write-all`, faz checkout com PAT e depois instala dependências com `npm install`. A automação publica num repositório e branch definidos no YAML. A configuração `.npmrc` da raiz desativa o lockfile. Neste checkout a landing resolve Next **16.1.6** e o core **16.3.4**. O permissivo intervalo do core permite que outra instalação resolva uma árvore diferente. A diferença de versões por si só não mede vulnerabilidade. Ver `.github/workflows/watch-pages-posts.yml` (10, 22, 30, 55), `.npmrc`, os três `package.json` e os comandos `npx` da cópia no build da raiz.

**Correção e aceite.** Dar permissão de leitura ao job de geração e reservar a credencial de escrita ao passo de publicação, limitada ao destino aprovado. Rever a necessidade de PAT entre repositórios. Versionar um lockfile da raiz, fixar as ferramentas usadas via `npx` e executar instalação e auditoria sobre a mesma resolução em CI. O aceite é uma instalação limpa com `npm ci` e um job que só obtenha permissão de escrita na publicação. [Contrato de instalação do npm ci](https://docs.npmjs.com/cli/v11/commands/npm-ci/)

### 4. Conteúdo editorial e bibliotecas de terceiros · média, condicionada à origem

- **Metadados de SEO.** Os dois workspaces inserem JSON-LD no HTML com `JSON.stringify`. Título e outros metadados podem vir do conteúdo editorial. Sob controle de um editor ou integração comprometida, texto com caracteres de marcação pode afetar o HTML. Centralizar a serialização, escapar `<` no resultado e testar a preservação de texto e da estrutura do documento. O core já aplica sanitização na transformação de Markdown. Já as variantes do catálogo habilitam HTML cru e merecem uma política explícita de tags, atributos e origens permitidos. Ver `landing-page/src/components/commons/Seo.tsx` (97, 276–320), `core/src/components/SEO.js` (65–80), `core/src/lib/markdownToHtml.js` (35–38) e as duas páginas de detalhe da landing (204 e 209, respectivamente). [Recomendação de serialização do Next](https://nextjs.org/docs/app/guides/json-ld)
- **Exportação de PDF.** A calculadora baixa e executa jsPDF 2.5.1 de um CDN no clique, sem verificação de integridade. Isso condiciona o download à disponibilidade do serviço e à integridade do script. A versão está no intervalo de um aviso sobre processamento de imagens. O exportador revisado usa texto e geometria, portanto o aviso de imagens não comprova uma falha acionável nesse fluxo. Preferir uma versão mantida e fixada no lockfile, com importação local sob demanda. Testar o download bloqueando requisições externas. Ver `landing-page/src/components/apps/pdf.js` (5–23) e `Livro.jsx` (40–62). [Aviso do mantenedor](https://github.com/parallax/jsPDF/security/advisories/GHSA-8mvj-3j78-4qmw) · [Integridade de recursos externos](https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Subresource_Integrity)

## Desempenho e otimização

| Medição local | Resultado | Interpretação |
| --- | ---: | --- |
| Dados da página inicial em `__NEXT_DATA__.props.pageProps` | 18.301 bytes | JSON reserializado em UTF-8, antes de compressão |
| Valores de quatro props que a home recebe e não utiliza | 16.334 bytes | Aproximadamente 89% das props. Só `allPostsData` ocupa 14.648 bytes |
| Catálogo por cidade | 28 cidades × 6 publicações = 168 detalhes | Cada detalhe lê um Markdown e reabre os sete para calcular relacionados |
| Leituras previstas nessa etapa | 1.344 | Contagem pelo fluxo de código, 168 × 8, sem incluir índices ou outras páginas |
| Sitemap local | 29 URLs de um item não publicado, zero das cinco rotas de apps | A geração usa nomes de arquivos e uma lista manual de rotas |

**Começar pela home.** `landing-page/src/pages/index.tsx` (95–109 e 293–312) recebe `home`, `allPostsData`, `businessSettings` e `categoriesSettings` sem usar esses valores para renderizar a página. Removê-los de `getStaticProps` economiza leitura e serialização em cada build e reduz o HTML/JSON entregue. Medir o mesmo campo após o ajuste. Os 89% dizem respeito às props, não ao tamanho nem ao tempo de carregamento da página inteira.

**Construir o índice editorial uma vez.** As páginas por cidade repetem a leitura e o parse do catálogo inteiro para obter relacionados. Manter um índice de metadados por processo de build ou por worker e buscar o corpo apenas para o detalhe aberto. Comparar contagem de leituras e duração de dois builds frios com o mesmo conteúdo e ambiente. Ver `landing-page/src/lib/posts.ts` (25–37, 85) e `landing-page/src/pages/cities/[city]/[slug].tsx` (291–313).

**Limitar o desenho da imposição.** O app gera um mapa de numeração e um grupo SVG por peça. A quantidade de nós cresce com linhas × colunas. Os campos de formatos personalizados aceitam dimensões sem um limite coerente com a capacidade da prévia. Em máquinas mais lentas, um trabalho grande pode travar a aba. Validar números finitos e dimensões físicas aceitas, calcular a numeração automática pelo índice e passar a uma prévia simplificada acima de um orçamento de peças. Preservar o total calculado quando a prévia for simplificada. Ver `Imposicao.jsx` (16–26, 54–68, 179–190) em `landing-page/src/components/apps`.


**JavaScript na primeira visita.** Somei os arquivos locais de script indicados no HTML gerado e os comprimi individualmente com gzip. A home referencia 20 scripts, totalizando 988.678 bytes brutos ou 317.487 bytes em gzip. Imposição referencia 9, com 261.063 bytes em gzip, e Livro referencia 8, com 258.355 bytes em gzip. Essa medição exclui CSS, fontes, CDN e carregamentos posteriores. Para reduzir o custo das ferramentas menores, identificar primeiro os módulos compartilhados de maior peso com um analisador de bundle. Validar a mudança com as mesmas rotas, cache frio e métricas de interação em celular.

## Arquitetura, DRY, aninhamento e correção

| Área | Avaliação e mudança indicada |
| --- | --- |
| Cinco apps | Boa divisão. Cada página monta uma ferramenta. `catalog.ts` atende aos links da landing e aos títulos dos apps. Os wrappers pequenos preservam o isolamento entre rotas. |
| Livro | Depois de calcular 300 páginas, o usuário pode digitar 600 e exportar sem recalcular. O nome do PDF usa 600 e as medidas continuam sendo as de 300. Uma entrada inválida também deixa o resultado antigo disponível. Invalidar o resultado ao editar ou guardar parâmetros e medidas no mesmo objeto usado pela exportação. Ver `landing-page/src/components/apps/Livro.jsx` (14, 26, 51–62, 114–120). |
| Imposição | O cálculo subtrai a pinça da altura e o SVG desloca as peças na horizontal. Uma peça pode parecer ocupar a margem errada. Definir o retângulo útil e a conversão entre cm e mm uma única vez para cálculo e desenho. O componente visual recebe 20 propriedades e contém quatro iterações de grade aninhadas. Depois de unificar a geometria, extrair o desenho de uma peça. Ver `shared.jsx` (52) e `Imposicao.jsx` (4, 54–69, 247–248) na pasta dos apps. |
| Catálogo | As páginas geral e por cidade repetem a seleção de especificações, os ícones, a apresentação do Markdown e a regra de acesso. Uma correção nessa regra precisa chegar a todas as rotas. Compartilhar o detalhe e sua política de renderização, preservando URL, links locais e SEO de cada página. Ver `landing-page/src/pages/catalogo/[slug].tsx` (168–230) e `src/pages/cities/[city]/[slug].tsx` (173–235) na landing. |
| Navegação e HTML | No modo vertical, o CTA do hero cancela a âncora de planos e muda um índice que o layout vertical não usa para rolar. Esse layout também devolve um segundo `<main>` dentro do `<main>` global. Navegar por ID de seção, com rolagem vertical e troca de slide horizontal. Manter um único marco principal. Ver `Inicio.tsx` (136–141), `pages/index.tsx` (140), `SlideshowLayout.tsx` (102) e `Layout.tsx` (18) na landing. |
| Publicação e sitemap | Há duas definições de publicação. `generate-sitemap.js` (10, 29, 59, 88) enumera arquivos e a landing filtra por `published` em `posts.ts` (127). Usar o mesmo manifesto para sitemap e rotas e exigir que cada URL do sitemap corresponda a uma página exportada. |
| Pastas editoriais | Ao entrar numa subpasta, `readMDFiles` abandona o argumento `type`. A classificação usa o último segmento do diretório. Reorganizar os Markdown pode alterar o tratamento de prompts ou excluir posts do índice. Propagar o tipo lógico na recursão e guardar o caminho relativo à parte. Ver `core/src/lib/sync-lib.js` (22, 31–32, 146–156). |
| Erros de build | A etapa de cópia captura o erro e retorna o resultado de um log. O executor também captura exceções sem propagá-las. Uma falha pode aparecer como sucesso no passo seguinte ou deixar a publicação usar material antigo. Propagar falhas obrigatórias até a CLI e interromper a publicação antes de substituir o último artefato válido. Ver `core/src/lib/prompt-digestion/lib/syncPublic.js` (12) e `utils/execute-step.js` (15) na mesma árvore. |

## Verificações e limites

- **Build da landing.** Executei `npm.cmd run build:landing`. O Next confirmou a compilação em 2,2 minutos, gerou 222/222 páginas em 7,3 segundos, listou as cinco rotas e registrou `success: true` em `.next/export-detail.json`. Os cinco HTMLs existem em `out/apps`. O processo npm retornou código 1 sem indicar a causa na saída capturada. O artefato foi gerado. O código de saída da automação ainda requer diagnóstico.
- **Uso dos apps.** Executei `node landing-page/tests/graphic-apps.cjs` contra o export local. Passaram a abertura das cinco rotas em desktop e mobile, o cálculo padrão de lombada, os downloads de PDF e JSON, a mudança de fração, os ajustes da imposição, o preflight demonstrativo, o fluxo de OP no celular e os links da home. O teste terminou com código 0 e sem erros JavaScript capturados. O cenário de editar o número de páginas após calcular está fora dessa suíte.


- A análise considerou os arquivos locais rastreados e o material exportado, sem reproduzir valores de credenciais ou conteúdo de rascunhos. A checagem de formatos conhecidos de tokens e chaves privadas cobriu 498 arquivos de texto de até 8 MB na árvore rastreada e encontrou zero correspondências. O histórico Git e segredos de formatos diferentes ficam fora dessa contagem.
- O script `npm run lint -w landing-page` falhou antes da análise porque invoca `next lint`. O core usa o mesmo comando. Rodei a CLI do ESLint com a configuração da raiz em 15 arquivos dos apps, suas rotas e a home. Ela registrou três erros de estado atualizado dentro de efeitos e dois avisos sobre imagem e dependências de hook. Também apontou que a configuração da raiz não localiza o diretório de páginas do workspace. Ajustar a configuração e executar ESLint por workspace na CI. [Migração do lint no Next 16](https://nextjs.org/docs/app/guides/upgrading/version-16)
- A tentativa local de auditoria npm sobre a resolução travada terminou em `ENOLOCK`. O relatório não atribui uma contagem de CVEs à árvore inteira. O aviso do jsPDF acima foi conferido diretamente com o mantenedor. Ambiente da revisão com Node 24.16.0 e npm 11.13.0. O `.nvmrc` indica Node 20.11.0.
- O build completo da raiz também sincroniza conteúdo, gera sitemap e substitui a cópia do blog. A revisão desse pipeline foi estática. Os limites operacionais das funções de e-mail, as permissões efetivas do PAT e os cabeçalhos aplicados pela hospedagem exigem evidências dos respectivos ambientes.

## Ordem de correção e critérios de aceite

1. **Fechar a publicação de rascunhos e a saída de segredos.** Um build com conteúdo sintético deve gerar zero cópias privadas na árvore pública. O pipeline editorial e o workflow regenerado devem concluir sem imprimir os marcadores de credenciais fictícias.
2. **Proteger a consistência das ferramentas.** Testar calcular, editar e exportar um livro. Conferir nome e medidas do PDF contra os mesmos parâmetros. Na imposição, validar o lado da pinça, o contorno das peças e o total quando a prévia é simplificada.
3. **Restaurar verificações repetíveis.** Versionar o lockfile, usar o lint suportado e garantir código de saída de falha nas etapas obrigatórias. Exercitar em CI exportação estática, rotas mobile e desktop e os dois modos de navegação.
4. **Reduzir trabalho repetido.** Retirar as props sem uso, criar o índice editorial e fazer rotas e sitemap compartilharem o critério de publicação. Comparar com as medidas desta revisão e verificar a ausência das 29 URLs obsoletas e a presença dos cinco apps.
