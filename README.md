# Arte-Final para Designers · Escola de Artes Gráficas e Design

Site da escola para conhecer o manual de impressão digital e offset, escolher um kit, praticar em cinco aplicativos e seguir a trilha de leitura. Esta edição usa **dois workspaces npm**, `landing-page` e `blog`. O conteúdo editorial fica em `content/`.

## Sumário

- [Requisitos e início rápido](#inicio)
- [Mapa do projeto](#mapa)
- [Gerar um artigo por anúncios](#ads-post)
- [Build e prévia](#build)
- [Verificação](#verificacao)
- [Publicação e documentação](#publicacao)

<a id="inicio"></a>
## Requisitos e início rápido

Use Node.js **26.15.1** conforme `.nvmrc`, npm e uma instalação completa com dependências de desenvolvimento e binários da sua plataforma. O gerador de imagens usa Sharp. Para os testes de navegador, use Chrome ou instale o Chromium do Playwright e defina `PLAYWRIGHT_CHANNEL=chromium`. A validação AMP padrão consulta o validador do projeto AMP.

Execute na raiz, em uma instalação limpa. Antes de rodar qualquer comando na máquina da integração, consulte o [alerta local sobre o npm](docs/update.md#publicar).

```sh
npm ci
npm run dev
```

| Área | URL local |
| --- | --- |
| Escola e catálogo | [Início](http://localhost:3000/) · [Catálogo](http://localhost:3000/catalogo/) |
| Blog | [Artigos](http://localhost:3001/blog/) · [Trilha](http://localhost:3001/blog/trilha/) · [Tutoriais](http://localhost:3001/blog/tutoriais/) |
| Workshops | [Capa dura](http://localhost:3001/blog/workshop/capa-dura/) · [Fechamento de PDF para impressão](http://localhost:3001/blog/workshop/) · [Guia de edição e testes](docs/workshop.md) |
| Apps | [OP](http://localhost:3000/apps/op/) · [Modelagem](http://localhost:3000/apps/modelagem/) · [Livro](http://localhost:3000/apps/livro/) · [Imposição](http://localhost:3000/apps/imposicao/) · [Preflight](http://localhost:3000/apps/preflight/) |

O comando sobe as duas aplicações. A preparação das imagens vem antes dos servidores. Encerre a sessão com Ctrl+C. As rotas cruzadas usam redirecionamentos em desenvolvimento. A prévia dos rascunhos é separada e exige senha. Não há dependência de CRM ou banco de dados para ver a loja.

<a id="ads-post"></a>
## Gerar um artigo por anúncios

Para estudar um novo negócio antes de escrever, rode `npm run guidance -- ler concorrencia`. O [README do blog](blog/README.md#pesquisa) explica como consultar as peças. Use o [modelo de relatório](docs/modelo-concorrencia.md) para comparar ofertas e definir o que testar na landing, no catálogo e no blog.

Use `npm run ads` na raiz, sem informar título ou arquivo. Sem integração ou lote, o gerador consulta uma página do [Ad Repository](https://www.adsrepository.com/ads) por GET, sem token. Se nenhuma fonte estiver marcada, todas ficam disponíveis. Com evidência suficiente e `CHATGPT_API_KEY` em `blog/.env.local`, o gerador pode usar créditos e criar um rascunho com capa JPEG. A [consulta direta à API da Meta](docs/ads-post.md#fontes-reais) é opcional.

Use `npm run ads -- --search "impressão offset"` para direcionar a busca ou `npm run ads:titulos` para avaliar somente os títulos. O GET público mostra anúncios e links mesmo sem chave de IA. A cobertura é parcial e a publicação automática fica bloqueada para esse arquivo público. Para [pesquisar notícias](docs/ads-post.md#pesquisa-publica) separadamente, use `npm run ads:noticias -- "impressão offset"`. Abra `resultados.txt` no caminho indicado pelo terminal para conferir todas as respostas válidas e distintas. O [guia de Ads Post](docs/ads-post.md#ativar) explica como escolher o país no Decap, configurar a Action e liberar a publicação diária, semanal ou por intervalo. A agenda vem desligada.

Para conferir anúncios sem gastar créditos de IA, rode `npm run ads -- --search "impressão offset" --sem-ia`. Na geração, a pesquisa aparece antes da IA e continua disponível localmente se a comparação ou a redação falhar.

Para conferir o perfil sem chamar serviços, rode `npm run ads:check`. Para replicar o gerador, rode `npm run ads:kit` e siga o [plano de transferência](docs/update-30-12.md). A cópia começa com agenda e geração desligadas, sem credenciais nem dados da escola.

<a id="mapa"></a>
## Mapa do projeto

| Para alterar | Abra |
| --- | --- |
| Cadastro público, origem HTTPS e canais | [business.json](content/settings/business.json) |
| Livro, ofertas e perguntas | [Conteúdo da loja](landing-page/content/home/) |
| Navegação e componentes | [Landing](landing-page/src/) · [Blog](blog/src/) |
| Artigos, níveis, tutoriais, links e recomendações | [Posts](content/posts/) · [Trilha](content/trilha-arte-final.json) |
| Páginas da escola e perguntas do blog | [Páginas](content/pages/) · [Perguntas](content/settings/blog-faq.json) |
| Preparação, geração e testes do export | [Scripts](.workspace/scripts/) · [Netlify](netlify.toml) |

<a id="build"></a>
## Build e prévia

| Comando na raiz | Resultado |
| --- | --- |
| `npm run build` | Reúne blog e loja em `.build/cmyk/landing-page/out/` |
| `npm start` | Serve o último export integrado em [127.0.0.1:3000](http://127.0.0.1:3000/), inclusive `/blog/` |
| `npm run build:blog` | Export isolado em `.build/cmyk-blog/blog/out/`. `build:core` e `copy:core` são aliases de compatibilidade |
| `npm run stories` | Regenera o conteúdo editorial e AMP em `.build/cmyk-stories/` |
| `npm run preview:drafts` | Prévia editorial em [127.0.0.1:3002/blog/draft/](http://127.0.0.1:3002/blog/draft/) com `DRAFT_PREVIEW_PASSWORD` de pelo menos 16 caracteres no ambiente ou em `blog/.env` |
| `npm run clean` | Limpa somente a área identificada do build integrado |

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

- `test:local` verifica tipos da loja, testes do repositório e integridade dos guias.
- `test:export` abre o resultado do build local, confere o conteúdo e executa os fluxos de compra, leitura, aplicativos e acessibilidade. Os pedidos são simulados.
- `stories:check` sem `--build` usa a geração avulsa. Para um validador local compatível, acrescente `--validator=caminho/validator_wasm.js` após o separador `--` do npm.
- A auditoria salva capturas e medições em `.build/evidencias-cmyk/depois/`. O relatório da integração registra a comparação com a base.

<a id="publicacao"></a>
## Publicação e documentação

O [netlify.toml](netlify.toml) prevê a raiz do repositório, `npm run build` e o diretório **`.build/cmyk/landing-page/out`**. Antes de publicar, confira o projeto da escola, a branch, o domínio, os formulários, as chaves opcionais e a prévia protegida. A hospedagem precisa servir somente o diretório final. Os artigos em rascunho são insumos da função de prévia, fora do site estático.

- [Entrega, testes e pendências da integração](docs/update.md)
- [Índice da documentação e planos da escola](docs/README.md)
- [I/O Guidance, MWG e referências da Vercel](docs/guidance.md)
- [Plano editorial](content/plano-editorial-arte-final.md)
- [Licença](LICENSE) · [Segurança](SECURITY.md)
