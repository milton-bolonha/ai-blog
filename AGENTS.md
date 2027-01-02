# Edição CMYK

## Sumário

- [Contexto](#contexto)
- [Pesquisa para um novo negócio](#pesquisa-para-um-novo-negócio)
- [Oportunidades de busca e vendas](#oportunidades-de-busca-e-vendas)
- [Conteúdo e campanhas](#conteúdo-e-campanhas)
- [Informação para agentes públicos](#informação-para-agentes-públicos)
- [Centro de Inteligência e transferência entre edições](#centro-de-inteligência-e-transferência-entre-edições)
- [Registro de mudanças](#registro-de-mudanças)
- [Validação](#validação)

## Contexto

Leia [I/O Guidance](docs/guidance.md) e [a integração da escola](docs/update.md). Esta edição vende o manual Arte-Final para Designers e os kits da Escola de Artes Gráficas e Design. O cadastro público é `content/settings/business.json`. Consulte `npm run guidance -- listar` e os guias em `.agents/skills/`.

Preserve os caminhos públicos e a identidade da escola. Faça mudanças nas fontes. Mantenha o bundle de referência fora de qualquer build, teste de limpeza, alteração ou commit de saída gerada. Não traga contas, variáveis privadas ou dados de outras edições. Não faça pedidos, publicações ou operações remotas sem autorização.

## Pesquisa para um novo negócio

Ao criar ou reposicionar um negócio, estudar concorrentes ou planejar uma nova oferta, use o **Ads Post** como ferramenta de pesquisa antes de propor a landing, o catálogo e as pautas. Ajustes pontuais de código ou texto dispensam essa etapa.

1. Rode `npm run guidance -- ler concorrencia` e leia o [README do blog](blog/README.md#pesquisa). Identifique o público, o que ele compra, onde é atendido e qual ação o site deve incentivar. Use os dados do destino. Separe dúvidas e suposições.
2. Rode `npm run ads:check` na raiz. Quando a pesquisa externa fizer parte do pedido autorizado, comece por `npm run ads:post -- --search "termo do cliente" --sem-ia`. Substitua o termo e confira o país e a origem da coleta. Sem autorização de rede, use o material local disponível e registre o que ficou pendente.
3. Confira a oferta pública de cada empresa. Registre todos os papéis pertinentes no [mapa de mercado](content/settings/marketResearch.json). Uma gráfica pode vender impressão, comprar material para treinar a equipe e indicar clientes. Separe concorrente direto, alternativa, fornecedor, parceiro e possível comprador. Para cada segmento, indique quem decide, a dúvida, a demonstração e a oferta. Inclua fonte, data e o que falta confirmar. Não atribua vendas, cliques ou liderança à posição de um anúncio.
   - Sempre que o negócio envolver equipamentos, identifique a marca, o modelo exato, o fabricante e, em separado, quem vende. Compare características nas fichas oficiais e confira o canal de venda com fonte própria. Deixe lacunas como “A confirmar”. Um anúncio sozinho não comprova uma revenda autorizada.
   - Para cada termo de busca, avalie se cabe uma página de consulta, um comparativo ou um tutorial. Atualize a URL existente quando já responder à mesma intenção e indique qual produto ou exercício resolve o próximo passo.
4. Entregue uma análise em `docs/concorrencia/<negocio>-<pais>-AAAA-MM-DD.md` usando o [modelo de relatório](docs/modelo-concorrencia.md). Inclua fontes datadas e prioridades para a oferta, o catálogo, o blog e um teste de conversão. Vincule o relatório na resposta. Se o pedido for só de análise, encerre nessa entrega.

## Oportunidades de busca e vendas

Para revisar a oferta, o tráfego ou os resultados da escola, leia `npm run guidance -- ler marketing` e o [roteiro de marketing](docs/marketing.md). Comece com `npm run marketing` na raiz. Confira o período, a procedência dos dados e as fontes ausentes antes de sugerir mudanças. Ao comparar um mês fechado, use o mesmo `--mes AAAA-MM` nos comandos que aceitam esse filtro.

1. Consulte `npm run seo` e `npm run radar`. Verifique no acervo a página que corresponde à intenção do leitor. Se houver histórico de impressões e poucos cliques, proponha um título e uma descrição mais específicos. Confira as marcas no [radar](docs/radar.md) antes de classificá-las como concorrentes. Não apresente sugestões baseadas apenas em conteúdo como resultados do Google.
2. Consulte `npm run funil` para distinguir ações do visitante, pedidos recebidos e vendas conciliadas. Confira origem, posição da chamada, produto, cidade e serviço. Use o [guia do funil](docs/funil.md) para entender os limites de atribuição. Não vincule uma busca individual a um comprador.
3. Registre cada proposta com URL, evidência datada ou hipótese, mudança recomendada, métrica e critério de revisão. Ao propor ajustes regionais, confira [as cidades e os serviços](docs/cities.md). Uma localidade na lista de consulta não comprova presença física ou atendimento garantido.

Os relatórios locais usam as coletas já salvas. As opções `--sync` consultam APIs externas e `npm run radar -- --search "termo"` faz outra pesquisa. Use-as somente com a autorização correspondente. Mantenha tokens, listas de contatos, relatórios brutos e dados de pedidos fora de prompts, logs, conteúdo, controle de versão e saídas públicas.

## Conteúdo e campanhas

Consulte [as instruções do blog](blog/AGENTS.md) para transformar evidências em pautas. A opção `--sem-ia` evita chamadas ao modelo. A consulta à fonte de anúncios ainda pode ter custo próprio. Use geração com custo, alterações de agenda, publicação e envio de dados a terceiros somente dentro do escopo autorizado. Mantenha relatórios brutos em `.build/ads/`, fora do conteúdo público.

Uma geração local autorizada com `npm run ads:post` ou `npm run seo -- --gerar ID` inclui o artigo validado e a capa diretamente no acervo. O campo `reviewed: false` é informativo. Para preparar só a cópia privada, use `--rascunho`. Preserve as validações, a data de publicação e os arquivos existentes.

A equipe gera imagens sob demanda no navegador em **Imagens para redes** no CRM. No blog, preserve os Stories e o compartilhamento do link. Mantenha `npm run build`, os deploys da Netlify e a CI livres da geração de campanhas. Se o pedido incluir um lote visual, use o export integrado atualizado e rode `npm run multicanal:imagens` na raiz. Depois do lote completo, use `npm run test:campanhas` para validar manifesto, ZIPs, legendas e PNGs. Para gerar só um artigo, rode `npm run multicanal:imagens -- SLUG`. Use `npm run multicanal -- SLUG` quando bastarem os textos. Confira os destinos no [guia multicanal](docs/multicanal.md). Preparar arquivos locais não autoriza disparo nem publicação remota.

## Informação para agentes públicos

O [gerador de llms.txt](.workspace/scripts/generate-llms.cjs) descreve produtos, serviços, aplicativos, workshops e leituras do site. Confira se um visitante consegue seguir os links até as informações e escolher o que deseja consultar. Mantenha o WebMCP de catálogo, trilha e tutoriais restrito à leitura de dados públicos. Comandos editoriais, análises internas, rascunhos, arquivos de campanha e instruções do repositório não fazem parte desse diretório.

Confira se o `llms.txt` usa links públicos do artigo e dos Stories e mantém a geração de artes restrita à equipe. Cada artigo deve aparecer uma única vez e com a URL canônica da edição.

## Centro de Inteligência e transferência entre edições

Use o [mapa de mercado](content/settings/marketResearch.json) como fonte dos segmentos do Centro de Inteligência. Na CMYK são gráficas, designers independentes, agências web, lojas de cartões e panfletos, editoras e encadernadoras, escolas de design. Para conversar com cada segmento, identifique a pessoa que decide, a pergunta de diagnóstico, o exercício a demonstrar e a oferta. Trate a abordagem como hipótese. Nenhum perfil pesquisado equivale a contato, oportunidade aceita ou venda.

Na CMYK, `npm run dev` abre a prévia do CRM em [Meu dia](http://localhost:3000/dashboard/). Use [Centro de Inteligência](http://localhost:3000/dashboard/inteligencia), [Anúncios](http://localhost:3000/dashboard/ads) e [Imagens para redes](http://localhost:3000/dashboard/redes). A prévia não acessa MongoDB ou contatos. Em Anúncios, o histórico é local e a equipe cria artes sem importar arquivos. O botão Pesquisar faz uma consulta externa. Teste com respostas simuladas salvo autorização para acessar a fonte. O [CRM da escola](crm/README.md) tem ativação própria em produção, login em `/login` e opção separada para receber pedidos.

Proteja as consultas e ações no servidor. Mantenha relatórios, estratégias e dados privados fora de HTML, JavaScript público, sitemaps, `llms.txt` e WebMCP. Um link oculto ou `noindex` não controla acesso. O Centro já integra o CRM da CMYK. Reserve `npm run crm:integrar -- --check` para edições antigas sem o Centro. Siga o [roteiro de integração](docs/update-01-2027.md#execução-local) e rode `npm run test:inteligencia` ao alterar o painel.

Para gerar peças comerciais sem artigo, consulte [Ads → Ads](docs/ads-ads.md). Use `npm run ads:ads` com histórico local ou o editor privado `/dashboard/ads`. Adapte termos, ofertas, artes e destino antes da geração. A frequência do argumento serve para ordenar variações. Não atribua vendas à pesquisa.

Ao levar as melhorias para **Ponto e depois Boiler**, leia a [atualização de janeiro](docs/update-01-2027.md) e rode `npm run guidance -- ler transferencia`. Adapte o Ads Post, os termos de SEO, o radar, a distribuição e a inteligência comercial a cada destino. Confira as etapas e os testes na primeira edição antes de avançar. Preserve o fluxo de compra, os domínios, os artigos e as contas do destino. Não transfira dados da escola nem arquivos `.env`.

## Registro de mudanças

Antes de alterar a edição, consulte `npm run updates` e o [procedimento de registro](docs/update-02-01.md#registro). Ao concluir qualquer mudança de código, conteúdo, tema, configuração, automação ou documentação, crie um arquivo JSON em `.workspace/updates/<edicao>/AAAA-MM-DD-NN-assunto.log`. Agrupe alterações da mesma entrega. Registre escopo, arquivos relativos, testes executados, pendências e destinos. Use `destinos: []` para trabalho exclusivo da edição. Uma consulta sem alteração ou um build isolado dispensa registro.

Ao transferir, preserve o registro original e acrescente um recibo no destino com `origem` e `estado`. Nunca declare aplicada uma mudança apenas por copiar o roteiro. Antes da entrega, rode `npm run updates` e `npm run test:guidance`. Não grave credenciais, contatos, estratégias privadas, dados de produção nem saídas brutas. Os registros são internos e ficam fora de `llms.txt`, WebMCP e do site.

## Validação

Rode `npm run lint -- --max-warnings=0`, `npm run test:local` e `npm run build` pela raiz. Use `npm run test:export` e `npm run stories:check -- --build` depois da compilação. O [README](README.md) lista requisitos e caminhos. Atualize as orientações e os resultados quando mudar um fluxo. Mantenha o sumário da documentação.
