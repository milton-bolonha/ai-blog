# Arte-Final para Designers · Escola de Artes Gráficas e Design

Site da escola para conhecer o manual de impressão digital e offset, escolher um kit, praticar em cinco aplicativos e seguir a trilha de leitura. A loja e o blog são os dois workspaces npm. O [CRM da escola](crm/README.md) tem instalação própria em `crm/`. O conteúdo editorial fica em `content/`.

## Sumário

- [Requisitos e início rápido](#inicio)
- [CRM, Centro de Inteligência, anúncios e imagens para redes](#testar)
- [Gerar um artigo por anúncios](#ads-post)
- [Cidades e marketing](#marketing)
- [Operação editorial e assistentes](#operacao)
- [Mapa do projeto](#mapa)
- [Build e prévia](#build)
- [Verificação](#verificacao)
- [Publicação e documentação](#publicacao)

<a id="inicio"></a>
## Requisitos e início rápido

Use Node.js **26.15.1** conforme `.nvmrc`, npm e uma instalação completa com dependências de desenvolvimento e binários da sua plataforma. O build usa Sharp nas capas. A geração opcional de artes em lote usa `@napi-rs/canvas` e dispensa navegador. Para os testes de navegador, use Chrome ou instale o Chromium do Playwright e defina `PLAYWRIGHT_CHANNEL=chromium`. A validação AMP padrão consulta o validador do projeto AMP.

Execute os comandos na **raiz do repositório**. Em uma cópia limpa, `npm run setup:all` instala os workspaces e o CRM. Se já instalou a raiz mas ainda falta o painel, rode `npm run setup:crm`. Com tudo instalado, comece por `npm run dev`. Consulte o [histórico do ambiente local](docs/update.md#publicar).

```sh
npm run setup:all
npm run dev
```

| Área | URL local |
| --- | --- |
| Escola e catálogo | [Início](http://localhost:3000/) · [Catálogo](http://localhost:3000/catalogo/) |
| CRM local | [Meu dia](http://localhost:3000/dashboard/) · [Centro de Inteligência](http://localhost:3000/dashboard/inteligencia) · [Anúncios](http://localhost:3000/dashboard/ads) · [Imagens para redes](http://localhost:3000/dashboard/redes) |
| Blog | [Artigos](http://localhost:3001/blog/) · [Trilha](http://localhost:3001/blog/trilha/) · [Tutoriais](http://localhost:3001/blog/tutoriais/) |
| Workshops | [Capa dura](http://localhost:3001/blog/workshop/capa-dura/) · [Fechamento de PDF para impressão](http://localhost:3001/blog/workshop/) · [Guia de edição e testes](docs/workshop.md) |
| Apps | [OP](http://localhost:3000/apps/op/) · [Modelagem](http://localhost:3000/apps/modelagem/) · [Livro](http://localhost:3000/apps/livro/) · [Imposição](http://localhost:3000/apps/imposicao/) · [Preflight](http://localhost:3000/apps/preflight/) |

O comando prepara as imagens do site, inicia a loja e o blog e disponibiliza a prévia local do CRM. A prévia dos rascunhos é separada e exige senha. Encerre a sessão com Ctrl+C.

<a id="testar"></a>
## CRM, Centro de Inteligência, anúncios e imagens para redes

Com `npm run dev`, abra [Meu dia](http://localhost:3000/dashboard/). A prévia mantém os contatos desconectados e carrega o histórico local. Só o botão **Pesquisar** em Anúncios consulta a fonte externa. Funciona sem MongoDB, sem copiar chaves e sem criar contatos de exemplo. Uma fila vazia é esperada. Salve os endereços de `localhost:3000` nos favoritos.

Para iniciar apenas a prévia do CRM, use `npm run crm:inteligencia`. Abra o link temporário da ferramenta indicada no terminal e encerre com Ctrl+C. Guarde nos favoritos apenas os atalhos estáveis de `npm run dev`.

1. Entre no [Centro de Inteligência](http://localhost:3000/dashboard/inteligencia) para explorar os seis segmentos. Escolha **Gráficas rápidas e de produção** e confira quem compra, a pergunta sugerida e a demonstração.
2. Em [Anúncios](http://localhost:3000/dashboard/ads), escolha A ou B, edite o título, alterne entre Feed, Quadrado e Story e teste **Baixar PNG** e **Baixar legenda**.
3. Em [Imagens para redes](http://localhost:3000/dashboard/redes), procure um artigo da escola pelo título ou tema. As artes são geradas no navegador da equipe quando solicitadas, sem lote prévio.

**Produção.** Depois de publicar e [ativar o CRM da escola](crm/README.md), entre por `/login` com a conta da equipe. O acesso aos dados exige sessão autorizada. A entrada de contatos pelo CRM exige ativação explícita e separada. Abrir a prévia local ou compilar o projeto não ativa essa coleta.

| Quero testar | Como fazer | Resultado esperado |
| --- | --- | --- |
| Artes de uma leitura | Abra [o artigo de lombada no CRM](http://localhost:3000/dashboard/redes/calcular-lombada-de-livro) | Confira o PNG atual ou a sequência em ZIP. O blog público mantém Stories e links de compartilhamento. [Guia do blog](blog/README.md#artes) |
| Anúncios pelo terminal | `npm run ads:ads -- --segmento "Gráficas"` | Duas variações, seis PNGs e duas legendas na pasta indicada em `.build/ads-criativos/`. [Guia Ads → Ads](docs/ads-ads.md) |
| Concorrência e argumentos | `npm run radar` | Relatório das pesquisas locais em `.build/radar/BR/relatorio.md`. Reabra o editor para ler as contagens atualizadas |
| Gerador de artigos | `npm run ads:post -- --help` | Exibe as opções sem chamar serviços. [Geração e custos](#ads-post) |

O build do site preserva as capas e os Stories públicos. O lote de campanhas só é feito sob demanda. Consulte a [operação editorial](#operacao) se quiser gerar o acervo inteiro.

<a id="ads-post"></a>
## Gerar um artigo por anúncios

Para estudar um novo negócio antes de escrever, rode `npm run guidance -- ler concorrencia`. O [README do blog](blog/README.md#pesquisa) explica como consultar as peças. Use o [modelo de relatório](docs/modelo-concorrencia.md) para comparar ofertas e definir o que testar na landing, no catálogo e no blog.

Use `npm run ads:post` na raiz, sem informar título ou arquivo. Sem integração ou lote, o gerador consulta uma página do [Ad Repository](https://www.adsrepository.com/ads) por GET, sem token. Se nenhuma fonte estiver marcada, todas ficam disponíveis. Com evidência suficiente e `CHATGPT_API_KEY` em `blog/.env.local`, o gerador pode usar créditos e incluir o post validado e a capa JPEG no acervo local. Use `--rascunho` para gerar apenas a cópia privada. A [consulta direta à API da Meta](docs/ads-post.md#fontes-reais) é opcional.

Use `npm run ads:post -- --search "impressão offset"` para direcionar a busca ou `npm run ads:titulos` para avaliar somente os títulos. O GET público mostra anúncios e links mesmo sem chave de IA. A cobertura é parcial e a publicação automática fica bloqueada para esse arquivo público. Para [pesquisar notícias](docs/ads-post.md#pesquisa-publica) separadamente, use `npm run ads:noticias -- "impressão offset"`. Abra `resultados.txt` no caminho indicado pelo terminal para conferir todas as respostas válidas e distintas. O [guia de Ads Post](docs/ads-post.md#ativar) explica como escolher o país no Decap, configurar a Action e liberar a publicação diária, semanal ou por intervalo. A agenda vem desligada.

Para conferir anúncios sem gastar créditos de IA, rode `npm run ads:post -- --search "impressão offset" --sem-ia`. Na geração, a pesquisa aparece antes da IA e continua disponível localmente se a comparação ou a redação falhar.

Para conferir o perfil sem chamar serviços, rode `npm run ads:check`. Para replicar o gerador, rode `npm run ads:kit` e siga o [plano de transferência](docs/update-30-12.md). A cópia começa com agenda e geração desligadas, sem credenciais nem dados da escola.

<a id="marketing"></a>
## Cidades e marketing

Comece pelo [passo a passo do Google](docs/google.md). Para medir toda a jornada após o consentimento, preencha `googleIntegration.gaID` com o `G-…` do fluxo Web no [cadastro de integrações](content/settings/integrations.json) e gere outra versão. Se a equipe já gerencia tags no GTM, use `gtmID` e configure o encaminhamento no contêiner. A leitura de relatórios usa permissões separadas.

- [Editar cidades e serviços](docs/cities.md). Cada página de destino oferece os serviços ativos para a região. O editor fica em `/blog/admin/`.
- [Medir leituras e contatos](docs/mensuracao.md). O ID de medição é opcional. A escola usa o mesmo cadastro da landing e do blog.
- [Ler os resultados](docs/marketing.md). Rode `npm run marketing` para reunir o histórico de anúncios, os dados de busca e o funil disponíveis nesta máquina. Use `npm run seo`, `npm run radar` ou `npm run funil` para relatórios separados.
- [Preparar newsletter e redes sociais](docs/multicanal.md). Rode `npm run multicanal` para criar arquivos locais a partir do acervo publicado.

Os comandos acima não enviam mensagens nem publicam conteúdo. As leituras do Google exigem `--sync` e acesso autorizado. Os relatórios ficam em `.build/`, fora do export da escola.

<a id="operacao"></a>
## Operação editorial e assistentes

| Tarefa | Caminho mais curto |
| --- | --- |
| Editar a escola | [Decap e GitHub OAuth](docs/decap.md) em `/blog/admin/`. O backend GitHub usa `DECAP_GITHUB_REPO` no build. O fluxo com Gateway continua disponível onde já está configurado. |
| Encontrar páginas que precisam de revisão | `npm run seo` examina metadados, links dentro do texto e temas do radar. Com o Search Console, compara impressões e cliques. Veja o [diagnóstico da escola](docs/concorrencia/escola-arte-final-br-2027-01-01.md). |
| Acompanhar vendas por artigo | `npm run funil` cruza, quando disponíveis, eventos de leitura e contato com [pedidos e vendas confirmados](docs/funil.md). |
| Reaproveitar um artigo | `npm run multicanal -- calcular-lombada-de-livro` prepara a newsletter e seis formatos sociais. A saída fica em `.build/multicanal/` para revisão. |
| Baixar artes do artigo | Abra [Imagens para redes](http://localhost:3000/dashboard/redes) no CRM e selecione o artigo. [Formatos e instruções](docs/multicanal.md#imagens). |
| Preparar artes em lote | Com o export atualizado, rode `npm run multicanal:imagens` na raiz e depois `npm run test:campanhas`. Para gerar um único conjunto, use `npm run multicanal:imagens -- calcular-lombada-de-livro`. Os quatro ZIPs ficam em `.build/multicanal/<slug>/imagens/`. |
| Consultar o Centro de Inteligência | Com `npm run dev`, abra o [Centro](http://localhost:3000/dashboard/inteligencia). Consulte segmentos, perguntas de venda, ofertas, demonstrações, empresas e equipamentos. [Acesso e integração](docs/radar.md#centro-de-inteligência). |
| Criar um anúncio sem artigo | Abra [Anúncios](http://localhost:3000/dashboard/ads/), escolha uma pesquisa ou digite um tema e clique em **Gerar meu anúncio**. O terminal continua opcional com `npm run ads:ads`. [Guia do Ads → Ads](docs/ads-ads.md). |
| Encontrar compradores e comparar equipamentos | `npm run radar` cruza o [mapa de mercado](content/settings/marketResearch.json) com as fontes da edição. Confira quem fabrica, quem vende e quem pode usar o kit, além dos concorrentes. |
| Orientar agentes | O `/llms.txt` aponta para conteúdo público e recursos de consulta. [AGENTS.md](AGENTS.md) e o [guia editorial](blog/AGENTS.md) orientam a pesquisa, a análise e a preparação de campanhas no repositório. |
| Replicar em outro negócio | Siga o [roteiro de integração](docs/update-01-2027.md). Adapte os cadastros e preserve as credenciais e a marca da edição de destino. |
| Conferir mudanças entre edições | `npm run updates` lista as entregas. `npm run updates -- ponto` ou `npm run updates -- boiler` filtra pelo destino e mostra a última confirmação local. Veja [como registrar o resultado](docs/update-02-01.md#registro). |

<a id="mapa"></a>
## Mapa do projeto

| Para alterar | Abra |
| --- | --- |
| Cadastro público, origem HTTPS e canais | [business.json](content/settings/business.json) |
| Livro, ofertas e perguntas | [Conteúdo da loja](landing-page/content/home/) |
| Navegação e componentes | [Guia da landing](landing-page/README.md) · [Guia do blog](blog/README.md) |
| Segmentos, ofertas de campanha e empresas | [Mapa de mercado](content/settings/marketResearch.json) · [Concorrentes](content/settings/competitors.json) |
| CRM e produção de campanhas | [Login, configuração e contatos](crm/README.md) · [Centro de Inteligência e editores](crm/inteligencia/) · [Transferência entre edições](docs/update-01-2027.md#centro-de-inteligência-e-limites-de-acesso) |
| Artigos, níveis, tutoriais, links e recomendações | [Posts](content/posts/) · [Trilha](content/trilha-arte-final.json) |
| Páginas da escola e perguntas do blog | [Páginas](content/pages/) · [Perguntas](content/settings/blog-faq.json) |
| Preparação, geração e testes do export | [Scripts](.workspace/scripts/) · [Netlify](netlify.toml) |

<a id="build"></a>
## Build e prévia

| Comando na raiz | Resultado |
| --- | --- |
| `npm run build` | Compila a loja, o blog e a interface do CRM com `/login` e `/dashboard` em `.build/cmyk/landing-page/out/`. O acesso real depende da configuração do servidor. |
| `npm run build:site` | Exporta blog e loja sem integrar a interface do CRM |
| `npm run build:crm` | Compila apenas o cliente do CRM |
| `npm start` | Serve o último export integrado em [127.0.0.1:3000](http://127.0.0.1:3000/), inclusive `/blog/` |
| `npm run build:blog` | Export isolado em `.build/cmyk-blog/blog/out/`. `build:core` e `copy:core` são aliases de compatibilidade |
| `npm run stories` | Regenera o conteúdo editorial e AMP em `.build/cmyk-stories/` |
| `npm run preview:drafts` | Prévia editorial em [127.0.0.1:3002/blog/draft/](http://127.0.0.1:3002/blog/draft/) com `DRAFT_PREVIEW_PASSWORD` de pelo menos 16 caracteres no ambiente ou em `blog/.env` |
| `npm run clean` | Limpa somente a área identificada do build integrado |

O build local, a Netlify e a integração contínua (CI) geram o site sem executar o lote de campanhas. As capas para compartilhamento de links e os Web Stories continuam no export. Os ZIPs e as newsletters são materiais de trabalho privados e ficam fora do diretório publicado.

O desenvolvimento usa `.build/cmyk-dev/`. Não inicie duas compilações do mesmo destino nem rode `clean` durante a compilação. Trate os arquivos de ambiente como privados. O build copia uma seleção explícita de fontes, sem copiar os arquivos locais de ambiente. Para configurações opcionais use o ambiente do processo ou do projeto correto na hospedagem.

<a id="verificacao"></a>
## Verificação

```sh
npm run lint -- --max-warnings=0
npm run test:local
npm run build
npm run test:export
npm run stories:check -- --build
```

- `test:local` verifica tipos da loja, testes do repositório, integridade dos guias e o CRM com serviços simulados.
- Confira o [guia do CRM](crm/README.md) para verificar o painel, as permissões e as rotas da equipe. Use `npm run test:inteligencia` para o módulo privado.
- `test:export` abre o resultado do build local, verifica o acesso ao CRM, confere o conteúdo e executa os fluxos de compra, leitura, aplicativos e acessibilidade. Os pedidos são simulados.
- Para conferir um lote visual completo, rode `npm run multicanal:imagens` e `npm run test:campanhas` após o build. O segundo comando valida o manifesto, todos os ZIPs, legendas e PNGs. A conferência do lote é independente da verificação do site.
- `stories:check` sem `--build` usa a geração avulsa. Para um validador local compatível, acrescente `--validator=caminho/validator_wasm.js` após o separador `--` do npm.
- A auditoria salva capturas e medições em `.build/evidencias-cmyk/depois/`. O relatório da integração registra a comparação com a base.

<a id="publicacao"></a>
## Publicação e documentação

O [netlify.toml](netlify.toml) prevê a raiz do repositório, `npm run build` e o diretório **`.build/cmyk/landing-page/out`**. Antes de publicar, confira o projeto da escola, a branch, o domínio, os formulários, as chaves opcionais e a prévia protegida. A hospedagem precisa servir somente o diretório final. Os artigos em rascunho são insumos da função de prévia, fora do site estático.

- [Entrega, testes e pendências da integração](docs/update.md)
- [Diário de mudanças e proposta de arquitetura por temas](docs/update-02-01.md)
- [Transferência para Ponto e Boiler](docs/update-01-2027.md#transferência-para-ponto-e-boiler)
- [Índice da documentação e planos da escola](docs/README.md)
- [I/O Guidance, MWG e referências da Vercel](docs/guidance.md)
- [Plano editorial](content/plano-editorial-arte-final.md)
- [Licença](LICENSE) · [Segurança](SECURITY.md)
