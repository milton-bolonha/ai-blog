# Revisão técnica do repositório e dos apps gráficos

**16 de dezembro de 2026** · Branch `cmyk` · Revisão `61d1b7f` e árvore de trabalho local

## 17 de dezembro de 2026 — home, navegação e tabelas do blog

O erro de leitura de `PostRightColumn.js` informado durante o desenvolvimento já não estava presente ao iniciar a verificação. O componente existe no caminho importado e o artigo de lombada abriu tanto por acesso direto quanto na aba que estava aberta. A causa do erro original não pôde ser reproduzida.

Na home, as categorias ganharam espaço até o título da matéria. Os destaques usam texto claro sobre a capa escurecida e uma etiqueta amarela. As listas abaixo usam tipografia, espaçamento e um filete para distinguir seções. O painel de navegação móvel passou a usar grafite opaco, links claros e ações com área de toque de pelo menos 44 px. O botão da trilha tem preenchimento amarelo e Tutoriais usa contorno. Os dois tratamentos também aparecem nas páginas de categoria e na navegação ao final do artigo.

Fundamentos reúne seus 14 artigos e os seis de Acabamento e três de Imposição, totalizando **23 leituras únicas**. Os dois temas têm links próprios dentro de Fundamentos e no rodapé. O cabeçalho exibe três categorias. Os caminhos dos arquivos temáticos, os artigos e a ordem das 42 leituras foram preservados. As contagens e os dados estruturados acompanham o agrupamento.

A tabela de tiragens herdava um fundo quase preto no corpo com texto escuro. A regra global foi removida. A tabela usa cabeçalho grafite com texto branco, corpo com texto grafite e fundos alternadamente branco e cinza-claro. Em 320, 390 e 1440 px, os valores ficaram dentro da largura disponível. O sumário da postagem também ganhou um indicador de expansão mais espaçoso no celular.

O menu foi testado em 320, 390, 959, 960 e 1440 px, incluindo navegação por teclado, fechamento com Escape, toque fora do painel e mudança entre celular e desktop. Em 500 × 240 px o painel permitiu rolar até os atalhos. A aba de lombada, a tabela de orçamentos e a home foram conferidas no navegador.

Na home, os 14 títulos apareceram inteiros e sem repetição nas quatro larguras verificadas. A seção social aponta para o perfil da escola. Os 47 testes automatizados passaram e o lint terminou sem avisos. O build integrado passou em cópia isolada, com 465 arquivos de texto verificados no export combinado e avisos de descontinuação do Sass. O bundle de referência foi preservado.

## 17 de dezembro de 2026 — publicidade e qualidade editorial do blog

### O que mudou para quem lê

Na configuração de exemplo, a página inicial tentava buscar o script de anúncios e mostrava áreas de 105 e 300 px. Em um artigo, a coluna vazia ocupava 650 px no celular. O script também recebia o identificador de Analytics no parâmetro destinado ao editor do AdSense.

Home, categoria e artigo agora usam o mesmo componente de publicidade. Um identificador de editor e um identificador de bloco válidos habilitam a tentativa de carregamento. Campos ausentes ou de exemplo dispensam a requisição. Com configuração válida, os blocos da página compartilham uma requisição do script. Cada bloco só exibe a peça e o rótulo “Publicidade” depois que o provedor confirma o preenchimento. Bloqueio, erro ou falta de confirmação em dez segundos encerram a tentativa. A integração de Analytics usa sua própria configuração. [Estados de preenchimento do AdSense](https://support.google.com/adsense/answer/10762946)

O CMS passou a indicar de onde copiar o identificador do editor e os dez dígitos do bloco. A configuração atual contém valores de exemplo e deixa a publicidade desligada. O acervo também contém um arquivo `ads.txt` com um identificador anterior. A titularidade desse cadastro e a aprovação do domínio precisam ser conferidas na conta da escola caso ela decida ativar anúncios reais. [Como encontrar o ID de editor](https://support.google.com/adsense/answer/105516)

No celular, a opção “Compartilhar artigo” envia o título e a URL canônica ao menu de compartilhamento do aparelho. Cancelar encerra a ação. Se o navegador recusar o compartilhamento, o botão tenta copiar a URL e, se necessário, oferece o endereço para seleção manual. No desktop, os cinco destinos da barra lateral usam a postagem aberta. O Pinterest recebe também a imagem correspondente.

### O que os três guias acrescentaram aos 42 posts

O blog já tinha cinco categorias, três níveis de leitura, 20 tutoriais e navegação entre os artigos. Na contagem inicial, 38 posts citavam uma fonte externa e 23 apontavam para outro artigo no corpo. As nove imagens de capa atendiam às chamadas do blog. Faltavam imagens explicativas e tabelas dentro das postagens. A revisão concentrou-se em quatro leituras onde o formato muda o que a pessoa consegue entender ou fazer.

| Leitura | Alteração | O que o leitor pode verificar |
| --- | --- | --- |
| [RGB e CMYK](content/posts/o-que-e-rgb-e-cmyk.md) | A primeira frase responde à pergunta do título. O perfil de saída aparece quando o texto chega à exportação. | Comparar o branco da tela com o branco do papel e prever o que acontece à etiqueta em papel kraft. |
| [Offset ou digital por tiragem](content/posts/offset-ou-digital-tiragem.md) | Tabela acessível com dois orçamentos fictícios e três quantidades. | A proposta de menor custo muda entre 200 e 800 peças. Com 500, ambas somam R$ 1.230 nas condições do exercício. |
| [Sangria e área segura](content/posts/sangria-corte-margem-de-seguranca.md) | Captura original do app de Modelagem, com legenda e descrição dos três contornos. | Com corte de 90 × 50 mm, sangria de 3 mm e recuo interno de 4 mm, os limites externo e interno medem 96 × 56 e 82 × 42 mm. |
| [Lombada de livro](content/posts/calcular-lombada-de-livro.md) | Exercício reproduzido no app Livro e ligado ao tutorial de capa aberta. | Na simulação com o fator de papel branco indicado para esse serviço, passar de 300 a 308 páginas mudou a estimativa de 17,16 para 17,62 mm. [Especificação do KDP](https://kdp.amazon.com/pt_BR/help/topic/G201857950) |

O terceiro guia orientou a escolha da ação ao final de cada leitura. Em fundamentos, o texto responde e encaminha para o conceito seguinte. Em tutoriais, encaminha para a reprodução do exercício. A indicação de kit cabe onde o leitor já está escolhendo material de estudo. A equipe tem agora critérios para registrar dúvidas do atendimento, aproveitar um exercício em aula e comparar consultas de busca, contatos por produto e pedidos confirmados. O efeito sobre tráfego ou vendas depende de dados do site publicado. [Plano editorial e critérios de acompanhamento](content/plano-editorial-arte-final.md)

### Verificação no navegador

- **Publicidade em 390 e 1440 px.** Na home, categoria e artigo, a ausência de configuração e os valores de exemplo produziram zero requisições do script de anúncios. Com identificadores sintéticos, foram simulados bloqueio, HTTP 503, script sem a API esperada, exceção ao pedir o bloco, dois estados sem preenchimento e expiração da espera pelo script ou pela peça. Também passaram a confirmação de uma peça válida, sua retirada posterior e a reutilização de um único script ao navegar. Um artigo longo de teste exercitou o bloco entre seções. Os pedidos ao provedor foram interceptados localmente.
- **Espaço durante a espera.** Um iframe simulado de 70 px já estava presente antes de o provedor comunicar o resultado. O bloco continuou com altura zero. A coluna móvel e o rodapé também mediram zero após a falha. No desktop, a coluna publicitária vazia passou de 146,66 para 0 px de largura.
- **Compartilhamento.** Em 390 × 844, foram exercitados compartilhamento nativo simulado, cancelamento, cópia, recusa de permissões e seleção manual. Em 1440 × 960, os cinco destinos receberam a URL canônica, inclusive quando a página aberta tinha parâmetros de campanha. Os destinos externos foram interceptados antes do envio.
- **Conteúdo em 320, 390 e 1440 px.** Os quatro artigos abriram no Edge. A tabela preservou título, cabeçalhos e valores. A imagem carregou com descrição alternativa e legenda, coube nas três larguras e apareceu também no sitemap de imagens. A leitura de lombada encaminhou para a capa aberta. As duas calculadoras foram exercitadas no site local.

**Resultado técnico.** Os 46 testes automatizados do repositório passaram, incluindo nove de publicidade e um que verifica legendas e cabeçalhos no HTML publicado. O ESLint passou com zero avisos. O build integrado em cópia isolada gerou 56 páginas estáticas no core e 84 na landing. O verificador do export combinado examinou 466 arquivos de texto. A conferência individual dos 42 HTMLs de artigos encontrou os endereços canônicos esperados e a publicidade inativa para a configuração de exemplo. O compilador ainda avisa sobre sintaxe legada do Sass. O bundle de referência foi preservado.

## 17 de dezembro de 2026 — páginas de categoria do blog

A seleção anterior exibia apenas os artigos marcados como destaque e os repetia na lista da categoria. Quatro categorias tinham um único destaque e Imposição não tinha nenhum. A lateral “Stay Connected” apontava para perfis de outra marca e reservava 300 px de altura para um anúncio sem configuração.

Cada categoria agora prioriza os destaques escolhidos pela edição e completa até três chamadas seguindo a ordem da trilha. A chamada principal apresenta capa e resumo. As complementares informam título, nível e assunto. Quando os destaques compartilham a mesma capa, apenas a primeira ocorrência exibe a imagem. Os textos restantes aparecem em cartões, com nível de leitura e link para a postagem.

| Categoria | Em destaque | Outros artigos |
| --- | ---: | ---: |
| Fundamentos | 3 | 11 |
| Pré-impressão | 3 | 9 |
| Produção gráfica | 3 | 4 |
| Acabamento | 3 | 3 |
| Imposição | 3 | 0 |

Os atalhos editoriais levam à trilha e aos tutoriais. A categoria só reserva espaço para publicidade quando há configuração. O rodapé compartilhado do blog passou a identificar em português seus links institucionais e as categorias. Cabeçalho e rodapé usam a mesma contagem de artigos para montar o menu.

No Edge, as cinco categorias passaram em 390 e 1440 px. Cada um dos 42 artigos da coleção atual apareceu uma vez na respectiva categoria. Foram conferidos títulos, imagens, destinos, canônicos e a ordem da lista estruturada para buscadores. Dois novos testes cobrem o preenchimento dos destaques, a prioridade editorial e categorias com poucos artigos. A suíte passou nos 36 testes e o ESLint passou sem avisos.

## 17 de dezembro de 2026 — leitura e navegação da landing

A sequência agora passa diretamente de “O Que Você Vai Dominar” para “App's Pedagógicos” e depois para “Garanta Seu Exemplar”. O atalho dos apps fica entre Depoimentos e Preço no menu principal. No rodapé, a navegação reúne Início, Manual, Depoimentos, Apps Pedagógicos, Preço, Catálogo, Blog e Serviços. A consulta de envio por cidade está em Atendimento e Aquisição.

Os botões dos dois kits na home e no catálogo exibem somente o nome do produto. O preço continua disponível no cartão e o clique conserva a escolha no formulário. A borda superior do título dos apps foi retirada.

No celular, as imagens laterais do início ficaram mais baixas e um pouco menores. O título animado preserva cada palavra ao mudar de linha. Os indicadores I/O, +7 e +10 exibem a descrição centralizada sob o respectivo valor.

Uma regra global de espaçamento somava 96 px entre blocos vizinhos no celular. No desktop, a altura mínima também criava espaço externo nos blocos mais curtos. A correção permite que as seções da home se encontrem, preservando o espaço que cada componente reserva para o próprio conteúdo. A medição em 390 e 1440 px confirmou a continuidade até o rodapé. A leitura do título e o comportamento das imagens também foram verificados em 320 px.

## 17 de dezembro de 2026 — compra do manual e dos kits

Os botões de aquisição abrem `/contato/?produto=…`. O formulário prepara uma mensagem para o livro, o Kit Completo, o Kit Premium ou uma proposta empresarial. O comprador pode editar o texto antes de continuar no WhatsApp da escola, **+55 (12) 98106-2959**. A página geral de contato continua aceitando perguntas sem um produto selecionado.

No catálogo, o primeiro conteúdo é o diretório com filtros por categoria, imagens e acesso às fichas. Os kits têm botões de compra próprios. A chamada de compra do livro e a capa fecham a página, antes do rodapé.

O menu principal da landing tem Início, Manual, Depoimentos, Preço e o botão do exemplar. O rodapé reúne os atalhos do catálogo, blog, trilha e tutoriais. Na home, a seção App's Pedagógicos abre Ordem de Produção, Modelagem do Contêiner e Lombada de Livro. Os itens Imposição e Preflight levam ao Kit Premium, que inclui os respectivos moldes e protocolos. A seção de aquisição vem logo depois.

**Verificação.** Os 34 testes automatizados passaram. No Edge, conferi os quatro produtos em 390 e 1440 px, da seleção até o endereço do WhatsApp. O teste editou o texto e verificou o número e a mensagem que o navegador levaria à conversa. A requisição externa foi interceptada antes da entrega. O catálogo também passou em 320 px, com filtros, imagens e seleção por endereço. No modo vertical do celular, os atalhos de seção ficam antes do rodapé para deixar os cartões livres para leitura e toque.

O ESLint passou com zero avisos. O build da landing compilou em uma cópia temporária e o verificador do export integrado aprovou 466 arquivos de texto. No navegador, a página estática de contato também recuperou o produto ao abrir diretamente seu endereço.

## 17 de dezembro de 2026 — páginas comerciais, blog e identidade visual

### Onde acessar

| Conteúdo | Desenvolvimento | Endereço no site publicado |
| --- | --- | --- |
| Landing, catálogo, apps e atendimento | [Landing](http://localhost:3000/) | `/`, `/catalogo/`, `/apps/…`, `/servicos/` e `/cities/` |
| Blog, postagens e categorias | [Blog](http://localhost:3001/blog/) | `/blog/` |
| Sequência completa e guias práticos | [Trilha](http://localhost:3001/blog/trilha/) e [Tutoriais](http://localhost:3001/blog/tutoriais/) | `/blog/trilha/` e `/blog/tutoriais/` |

A landing usava um proxy em desenvolvimento. O navegador continuava na porta 3000 ao exibir uma página gerada pelo core. Os atalhos editoriais agora abrem a porta 3001 diretamente. Quem digita `/blog/` na porta 3000 também chega ao core por redirecionamento. Em produção os dois projetos compõem um site estático no mesmo domínio. Os endereços dos 42 posts foram preservados.

### O que mudou

- **Landing e atendimento.** A home, o rodapé, a página Sobre e os metadados apresentam o manual de arte-final, os apps e os kits. Serviços orienta as equipes que procuram formação e consultoria. Cidades permite informar o município e consultar envio ou atendimento. A escola confirma disponibilidade e valores. Naquela rodada, o formulário atendia as compras enquanto o telefone aguardava cadastro. [Serviços](http://localhost:3000/servicos/) · [Cidades](http://localhost:3000/cities/)
- **Endereços antigos.** Os 28 endereços municipais e as 28 páginas locais de arte-final levam à consulta com a cidade preenchida. A antiga página do serviço de arte-final leva a Serviços. Cinco ofertas antigas de software, IA e jogos foram retiradas da publicação junto com suas 140 combinações de cidade. O sitemap lista as páginas de destino. Os originais das ofertas continuam disponíveis para consulta nas fontes.
- **Navegação editorial.** A listagem “Todos os artigos” repetia na home do blog o conteúdo disponível na trilha. A home conserva seus destaques. A trilha concentra os 42 textos em ordem, e os tutoriais têm um atalho próprio. Os cinco artigos que usavam a categoria Livros agora aparecem em Fundamentos, Pré-impressão ou Acabamento, conforme o assunto. A categoria Livros saiu da navegação e do export.
- **Leitura e marca.** Cabeçalho, rodapé e favicon do core usam a marca da escola. O sumário da postagem tem espaço acima do título, fundo claro e links com foco visível. No celular o leitor pode recolhê-lo. Os links para seções preservam a sequência de tutorial. A autoria, a data e o tempo de leitura aparecem em português em ambos os tamanhos de tela. A data respeita o dia registrado no artigo em qualquer fuso.
- **Imagens.** Reutilizei a capa do livro e imagens gráficas do próprio site. As 33 postagens que ainda precisavam de capa passaram a usar imagens de acordo com o tema. Os 42 artigos agora têm imagem no texto e nos metadados de compartilhamento. As 11 fichas do catálogo têm ilustração e texto alternativo. A página Sobre usa a capa real do manual. [Catálogo](http://localhost:3000/catalogo/)

### Verificação

Os 33 testes do repositório passaram. O ESLint terminou com zero erros e zero avisos. As verificações no navegador usaram larguras de 390 e 1440 px. Cobriram a passagem da landing aos tutoriais, o uso do sumário, a volta ao app, ao livro e aos kits, as consultas por cidade e as capas dos artigos. As ilustrações das 11 fichas carregaram por inteiro, dentro dos cartões. O formulário de contato recebeu uma resposta simulada no teste.

O build de produção foi executado em cópia temporária. O verificador de publicação aprovou os 187 arquivos de texto do blog preparado e os 465 do export integrado. A conferência do HTML gerado verificou os canônicos, capas e sitemap dos 42 artigos, as 11 fichas do catálogo e os destinos comerciais. Os avisos de depreciação do Sass no core permanecem registrados. O bundle de referência foi preservado.

## Atualização de 17 de dezembro de 2026 — trilha do blog

O menu principal do blog e o da landing dão acesso a `/blog/trilha/` e `/blog/tutoriais/`. A coleção reúne os 36 textos anteriores e seis fundamentos de impressão, cor, papel, imagem, PDF e acabamento. O [roteiro editorial](content/trilha-arte-final.json) define as 16 leituras básicas, 17 intermediárias e 9 avançadas. Vinte artigos têm um procedimento que pode ser seguido na área de tutoriais.

Cada postagem indica seu nível, posição e os títulos da leitura anterior e da seguinte. A leitura iniciada pelos tutoriais mantém essa sequência. Cada artigo tem três relações temáticas escolhidas pela redação. Ele exibe uma delas por visita e guarda a última escolha no navegador para alternar ao retornar. A primeira recomendação já está presente no HTML estático.

Os exercícios levam aos cinco apps conforme a tarefa. Na leitura sobre sangria, o leitor pode praticar em Modelagem e depois conferir os kits com o molde de cartão. Em imposição, pode testar a distribuição na folha e conhecer os moldes do Kit Premium. Os links levam à composição dos kits na página de venda. O efeito sobre as vendas depende de medição após a publicação.

O export identifica o blog em português do Brasil. Cada post tem URL canônica, metadados de compartilhamento e dados estruturados de artigo e caminho de navegação. Os índices têm listas ordenadas no HTML, dados estruturados de coleção e entradas no sitemap. A home comercial identifica a escola e o livro pelo título e pela capa exibidos na landing. O blog só consulta geolocalização quando um título usa cidade ou estado como variável.

O build integrado foi executado em diretório temporário. A verificação do export público aprovou 755 arquivos de texto. A suíte do repositório passou em 33 testes. O teste de interface conferiu menu, filtros, leitura anterior e seguinte, limites de nível, modo tutorial, rotação e destinos dos recursos em desktop de 1440 × 1000 e celular emulado de 390 × 844.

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
