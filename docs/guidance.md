# I/O Guidance · Arte Finalista

Como fazer uma mudança na edição CMYK sem perder a identidade da escola, a leitura ou o caminho de compra. Use este guia junto com o [registro de integração](update.md).

## Sumário

1. [Cadastro e ambientes](#cadastro)
2. [Catálogo, manual e aplicativos](#catalog)
3. [Contato](#contato)
4. [Blog e Stories](#blog)
5. [Interface e acessibilidade](#interface)
6. [Imagens, fontes e Sass](#recursos)
7. [Testes](#testing)
8. [Ferramentas](#ferramentas)

<a id="cadastro"></a>
## Cadastro e ambientes

A origem HTTPS sem barra final, o nome, a descrição, o e-mail e o telefone estão em `content/settings/business.json`. O cadastro contém somente informações públicas. Em uma troca de marca, revise também as artes, a organização e os perfis sociais da loja, as páginas institucionais, as mensagens, os produtos e a identidade do blog. Não copie chaves, endereços ou depoimentos de outra edição.

O site monta o blog em `/blog/`. Em desenvolvimento, a loja atende na porta 3000 e o blog na 3001. Teste o redirecionamento com o parâmetro de produto. Em produção, os dois ficam sob o mesmo domínio. As URLs do blog e da escola, o robots e os sitemaps são derivados durante a montagem. Nunca edite a saída para corrigir as fontes.

`.workspace/scripts/cmyk-workspace.cjs` seleciona as entradas. Confira essa lista ao adicionar mídias ou dependências de execução. Preserve a cópia de referência e evite copiar um diretório público inteiro sem inventário. A saída publicável fica somente em `.build/cmyk/landing-page/out/`. Credenciais, Markdown de rascunhos e arquivos de trabalho não pertencem a ela.

<a id="catalog"></a>
## Catálogo, manual e aplicativos

A rota `/catalogo/` explica o que o leitor pode adquirir ou experimentar. `/servicos/` conserva a finalidade própria da escola. As fichas descrevem o produto e levam ao contato. Confira a lista em `landing-page/content/home/pricing.json` antes de alterar preços, títulos ou slugs. A composição do kit precisa coincidir no catálogo, na página inicial, nas perguntas, no JSON-LD e no `llms.txt`.

| Escolha | Caminho a testar |
| --- | --- |
| Livro | `/catalogo/arte-final-para-designers/` → `/contato/?produto=arte-final-para-designers` |
| Kit Premium | `/catalogo/kit-premium/` → `/contato/?produto=kit-premium` |
| Kit Completo | `/catalogo/kit-completo/` → `/contato/?produto=kit-completo` |
| Equipes | Pedido de proposta empresarial, sem preço inventado |

Na home, o Premium fica no centro. OP, Modelagem do contêiner e Livro têm atalhos diretos. Imposição e Preflight levam à oferta do Premium nessa seção. As cinco ferramentas têm rotas próprias em `/apps/`. Os links comerciais não restringem o acesso a URLs públicas. O preflight é uma simulação. Para conferir o app Livro, calcule uma lombada, baixe o PDF e volte à escola. Em Modelagem, verifique as dimensões do JSON exportado.

Mantenha apenas os dados comprovados de livro, produtos, ofertas e aplicativos. Não deduza valor do livro avulso pelo preço do kit nem crie ISBN, estoque ou avaliações. A consulta WebMCP `consultar_catalogo` deve funcionar só para leitura, com os mesmos itens da interface. O catálogo continua utilizável sem a API.

<a id="contato"></a>
## Contato e proteção de pedidos

A seleção vem de `landing-page/src/lib/contacts.ts`. Um slug desconhecido não pode inserir texto arbitrário. Confira que o leitor consegue revisar a mensagem, editar o assunto, trocar de produto e retornar ao texto anterior. Abrir WhatsApp, e-mail ou formulário não é uma venda concluída.

- O formulário do site usa `/__forms.html` e o nome `contato`. O campo oculto `bot-field` precisa existir no HTML para detecção e no envio. Um valor preenchido bloqueia a submissão. Em caso de falha, conserve o texto e permita nova tentativa.
- Se a loja usar `NEXT_PUBLIC_NETLIFY_FUNCTION_URL`, confirme o endpoint da própria origem e a validação no servidor. O campo oculto complementa as proteções do provedor.
- Os testes interceptam as saídas. Para uma entrega real, o titular precisa conferir a detecção e o recebimento no projeto da escola. Não use dados de clientes em testes.

<a id="blog"></a>
## Blog, trilha e Stories

O [Ads Post](ads-post.md#terminal) faz consultas externas com `npm run ads` e `npm run ads:titulos`. A primeira opção gera Markdown e capa, e a segunda compara títulos. Use `--search` para direcionar a pauta. Sem fonte de anúncios, a [pesquisa local por termo](ads-post.md#pesquisa-publica) consulta portais brasileiros públicos se estiverem habilitados. Nunca classifique essas referências como anúncios ou evidência de impacto. Preserve a separação da agenda e do gerador. As chaves ficam fora do CMS. Testes automatizados usam respostas controladas, sem consumir créditos.

No Decap, [país, idioma e termos](ads-post.md#mercado) definem o mercado de pesquisa. Preserve `adsMarket`, `adsLanguage` e `adsRequest` ao editar. Use o [cadastro de fontes](../blog/src/lib/ads-post/source-catalog.cjs) para manter o CMS e o gerador alinhados. A consulta direta à Meta exige autorização. O JSON é interno, sem parâmetro no terminal. Compare apenas contagens da mesma fonte, país, período e tipo. Nunca estime cliques pela posição da peça ou pelo alcance. Confira as afirmações técnicas. O terminal, o botão manual e as pautas avulsas preservam o rascunho. A [publicação recorrente](ads-post.md#ativar) requer autorização no GitHub e no Decap, uma pesquisa atual, evidências comparáveis e um export válido. Em qualquer migração, revise o destino do workflow e mantenha a agenda desativada até validar o novo site.

Edite artigos em `content/posts/`, as páginas em `content/pages/` e a sequência em `content/trilha-arte-final.json`. Marque tutoriais somente quando houver atividade prática. Confira o primeiro e o último artigo de cada nível. Acabamento e Imposição também aparecem em Fundamentos. Preserve os endereços das categorias. As recomendações devem complementar a trilha e evitar repetição da mesma leitura.

Nas categorias, confira os artigos pelos títulos dos destaques e dos cartões **sem JavaScript**. O conjunto das três categorias do menu deve cobrir todo o acervo, mesmo com uma faixa de Stories limitada a 20. Não some os Stories aos cartões para calcular a quantidade de artigos ou o `ItemList`. Consulte [Stories e categorias](stories.md).

Os [workshops de capa dura e fechamento de PDF](workshop.md) têm acesso pela home, pela trilha, pelos tutoriais e pelo rodapé. Cada programa apresenta oito links. A aula abre em página própria, com texto completo, exercício e navegação anterior e próxima mesmo sem JavaScript. Confira a ordem dos links em HTML, no `Course` e nos dois sitemaps. Mantenha URLs estáveis e progresso independente entre os dois cursos e a trilha. Confira o título de cada certificado em A4 horizontal. O nome do participante fica fora de URLs, métricas e armazenamento persistente.

Em exercícios de encadernação, separe as medidas do miolo das medidas das placas. Mantenha as fichas da encadernadora como exemplos. Confira as guias do simulador com e sem sangria adicional e evite somar a virada duas vezes.

Mantenha a home do blog sem FAQ. As quatro perguntas gerais de `content/settings/blog-faq.json` ficam no fim da trilha, junto com o `FAQPage` dessa rota. A loja usa `landing-page/content/home/faq.json`. Nos artigos, cada par abaixo também alimenta os dados estruturados. Marque apenas respostas acessíveis na própria página, conforme as [diretrizes de dados estruturados do Google](https://developers.google.com/search/docs/appearance/structured-data/sd-policies?hl=pt-br).

```yaml
faq:
  - question: "Como conferir a lombada antes de fechar a capa?"
    answer: "Confirme o papel e a encadernação com a gráfica e compare a medida calculada com uma amostra do miolo."
```

O leitor integrado usa a ordem da origem de acesso. Na home, exclua artigos já destacados e mostre até 20 Stories. Mude de categoria pelo menu, sem recarregar a página, e verifique se há uma única fileira com os Stories da categoria atual. O AMP acessado diretamente segue a sequência editorial gerada, sem depender da sessão. Preserve a navegação por teclado, a pausa, o retorno do foco e a leitura com movimento reduzido. Ao repetir uma imagem, faça cada tela avançar a explicação.

A consulta WebMCP `localizar_leitura` em trilha e tutoriais usa apenas as entradas públicas. O guia público `/llms.txt` sai da mesma edição do conteúdo e indica como pedir o manual e escolher um kit. Não exponha ações de compra, edição ou envio pelo WebMCP.

<a id="interface"></a>
## Interface e acessibilidade

Preserve a abertura, as cores de impressão, o menu, a ordem das seções e os modos de navegação. Teste em tela pequena e larga. Verifique teclado, toque, orientação, âncoras, voltar/avançar, foco na abertura e fechamento de diálogos, nomes dos botões e contraste. Mantenha o foco visível pelo teclado. O retorno de um app a `/#apps` deve esperar a montagem das seções sem deslocar a tela duas vezes.

O HTML do artigo já deve conter texto e links. Carregue recursos opcionais sob demanda e mantenha a ação principal disponível sem anúncios. O leitor precisa identificar claramente o que vai acontecer ao abrir um canal externo.

<a id="recursos"></a>
## Imagens, fontes e Sass

Federo e Tenor Sans estão em `landing-page/assets/type/`, com licenças. Inter e Geologica vêm dos pacotes Fontsource. O preparador `portal-fonts.cjs` publica as fontes e gera as referências de cada aplicação. Preserve os acentos, pesos usados e `font-display` ao atualizar.

Para imagens editoriais, confira a ordem no celular, dimensões reservadas, texto alternativo e recorte. Os cartões de compartilhamento e pôsteres são gerados por `generate-editorial-cards.cjs` a partir de arquivos locais. A imagem do primeiro conteúdo visível não deve esperar a rolagem. As demais podem carregar sob demanda. Verifique a cascata no Sass de `content/styles/` e nos estilos dos componentes antes de adicionar regras globais.

<a id="testing"></a>
## Testes e critérios de entrega

Use a versão de Node de `.nvmrc` e os comandos da [raiz](../README.md#verificacao) em ambiente confiável. Se a versão ativa divergir, confira a origem do executável antes de trocar. Execute lint, testes locais, build, verificação do export e validação AMP. Teste uma troca de produto com falha de envio, confira o título e o ícone do WhatsApp em 320 px e leia um artigo com e sem JavaScript. Compare a tela de abertura e os resultados dos apps antes e depois.

As capturas e as medições ficam em `.build/evidencias-cmyk/`. Compare os mesmos caminhos e larguras. A unidade KiB gzip soma scripts locais declarados no HTML. Não mede imagens, execução, rede ou desempenho de usuários reais. Uma auditoria automatizada sem alertas ainda precisa de revisão humana.

<a id="ferramentas"></a>
## Ferramentas para revisão

```sh
npm run guidance -- listar
npm run guidance -- buscar catalogo
npm run guidance -- ler blog
npm ci --prefix .workspace/guidance --ignore-scripts
npm run guidance:mwg -- search "keyboard navigation" --telemetry=false
npm run test:guidance
```

O leitor consulta este arquivo e não recebe caminhos arbitrários. O Modern Web Guidance 1.0.5 é opcional e tem instalação separada. As três referências da Vercel em `.agents/skills/` cobrem composição de componentes, desempenho React e revisão de interface. Os testes conferem contagens e hashes de `.workspace/guidance/sources.json`. Revise a origem e as alterações antes de atualizar esse registro. O material dos agentes é interno.
