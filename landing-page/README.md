# Landing da Escola de Artes Gráficas e Design

A landing apresenta o manual **Arte-Final para Designers**, os kits e os aplicativos de produção gráfica. O catálogo reúne as ofertas. Os artigos, tutoriais e workshops ficam no [blog](../blog/README.md).

## Sumário

- [Abrir a loja](#abrir)
- [Testar o caminho de compra](#compra)
- [Ver os aplicativos e o blog](#pratica)
- [Encontrar o conteúdo e o código](#mapa)
- [Conferir anúncios e métricas](#campanhas)
- [Validar o site antes da publicação](#validacao)

<a id="abrir"></a>
## Abrir a loja

Use Node.js **26.15.1** e npm. Execute os comandos na **raiz do repositório**. Em uma cópia limpa, siga a [instalação dos dois workspaces](../README.md#inicio).

| Comando | Onde abrir |
| --- | --- |
| `npm run dev` | [Loja na porta 3000](http://localhost:3000/) e [blog na porta 3001](http://localhost:3001/blog/) |
| `npm run dev -w landing-page` | Somente a [landing](http://localhost:3000/). Para seguir links até o blog, prefira o comando anterior |
| `npm run build` e depois `npm start` | Último site integrado em [127.0.0.1:3000](http://127.0.0.1:3000/), inclusive [o blog](http://127.0.0.1:3000/blog/) |

Encerre o servidor com Ctrl+C antes de reutilizar a porta 3000. O painel privado tem um comando e uma porta próprios.

<a id="compra"></a>
## Testar o caminho de compra

1. Na [página inicial](http://localhost:3000/), confira a apresentação, as seções do menu e as ofertas.
2. Abra o [catálogo](http://localhost:3000/catalogo/) e compare o [manual](http://localhost:3000/catalogo/arte-final-para-designers/), o [Kit Completo](http://localhost:3000/catalogo/kit-completo/) e o [Kit Premium](http://localhost:3000/catalogo/kit-premium/).
3. Escolha o Kit Premium. Confira o produto selecionado e a mensagem no [contato correspondente](http://localhost:3000/contato/?produto=kit-premium). Para uma conferência manual, pare antes do envio.
4. Comece também pela página de [serviços](http://localhost:3000/servicos/) ou pela [lista de cidades](http://localhost:3000/cities/). Escolha um destino e um serviço e confira o assunto no contato. Veja o [guia de cidades](../docs/cities.md).

<a id="pratica"></a>
## Ver os aplicativos e o blog

| Experiência | Rotas de desenvolvimento |
| --- | --- |
| Produção e montagem | [Ordem de produção](http://localhost:3000/apps/op/) · [Modelagem](http://localhost:3000/apps/modelagem/) · [Imposição](http://localhost:3000/apps/imposicao/) |
| Livros e arquivos | [Livro e lombada](http://localhost:3000/apps/livro/) · [Preflight](http://localhost:3000/apps/preflight/) |
| Leituras e exercícios | [Trilha](http://localhost:3001/blog/trilha/) · [Tutoriais](http://localhost:3001/blog/tutoriais/) · [Workshop de PDF](http://localhost:3001/blog/workshop/) · [Workshop de capa dura](http://localhost:3001/blog/workshop/capa-dura/) |

Para conferir uma jornada completa, abra o [artigo sobre lombada](http://localhost:3001/blog/calcular-lombada-de-livro/), experimente a ferramenta Livro e siga o link da oferta. No artigo, **Imagens para redes** gera uma arte ou uma sequência para download no próprio navegador.

<a id="mapa"></a>
## Encontrar o conteúdo e o código

| Quero alterar | Fontes |
| --- | --- |
| Nome da escola, domínio e canais | [Cadastro da empresa](../content/settings/business.json) |
| Página inicial e animações | [Composição da página](src/pages/index.tsx) · [Seções](src/components/Home/) |
| Planos e perguntas | [Preços e itens](content/home/pricing.json) · [Perguntas](content/home/faq.json) |
| Produtos e aplicativos | [Catálogo](src/lib/graphic-catalog.ts) · [Fichas](src/pages/catalogo/) · [Apps](src/pages/apps/) |
| Destinos e serviços | [Cidades](content/cities.json) · [Serviços por cidade](src/lib/city-services.ts) |
| Contato e mensagem | [Tela de contato](src/pages/contato.tsx) · [Envio](src/lib/submit-contact.ts) |
| SEO, medição e consulta assistida | [SEO](src/lib/seoSettings.ts) · [Analytics](src/lib/analytics.ts) · [Ferramenta do catálogo](src/lib/catalog-tool.ts) |

Edite as fontes acima. As cópias de trabalho em `.build/` são geradas novamente na compilação.

<a id="campanhas"></a>
## Conferir anúncios e métricas

Para ver uma peça comercial da escola, rode `npm run crm:inteligencia` na raiz e abra o segundo link temporário. Selecione **Gráficas rápidas e de produção**, compare as duas propostas e confira se a legenda leva ao Kit Premium. Veja o [teste guiado](../README.md#testar) e o [guia Ads → Ads](../docs/ads-ads.md).

Para gerar arquivos pelo terminal, use `npm run ads:ads -- --segmento "Gráficas"`. O terminal mostra a pasta local de saída. O comando `npm run ads:post` tem outro objetivo e pode consumir créditos de IA para escrever um artigo. Confira a [pesquisa editorial](../blog/README.md#pesquisa) antes de usá-lo.

Os links de campanha ajudam a identificar a origem da visita. Consulte [mensuração](../docs/mensuracao.md) e [funil](../docs/funil.md) para distinguir clique, contato e venda confirmada.

<a id="validacao"></a>
## Validar o site antes da publicação

- `npm run test:local` confere tipos, regras de negócio e testes do projeto.
- `npm run build` monta o site em `.build/cmyk/landing-page/out/`. A Netlify publica apenas esse diretório. Os lotes de imagens, newsletters e relatórios ficam fora dele.
- `npm run test:export` percorre a loja, o blog, os apps e os fluxos de compra simulados no site compilado.
- `npm run test:inteligencia` verifica separadamente o painel local e o editor de anúncios.

Consulte a [verificação completa](../README.md#verificacao), a [configuração da Netlify](../netlify.toml), o [índice da documentação](../docs/README.md) e a [licença](../LICENSE).
