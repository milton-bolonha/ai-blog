# Edição CMYK

## Sumário

- [Contexto](#contexto)
- [Pesquisa para um novo negócio](#pesquisa-para-um-novo-negócio)
- [Conteúdo e campanhas](#conteúdo-e-campanhas)
- [Validação](#validação)

## Contexto

Leia [I/O Guidance](docs/guidance.md) e [a integração da escola](docs/update.md). Esta edição vende o manual Arte-Final para Designers e os kits da Escola de Artes Gráficas e Design. O cadastro público é `content/settings/business.json`. Consulte `npm run guidance -- listar` e os guias em `.agents/skills/`.

Preserve os caminhos públicos e a identidade da escola. Faça mudanças nas fontes. Mantenha o bundle de referência fora de qualquer build, teste de limpeza, alteração ou commit de saída gerada. Não traga contas, variáveis privadas ou dados de outras edições. Não faça pedidos, publicações ou operações remotas sem autorização.

## Pesquisa para um novo negócio

Ao criar ou reposicionar um negócio, estudar concorrentes ou planejar uma nova oferta, use o **Ads Post** como ferramenta de pesquisa antes de propor a landing, o catálogo e as pautas. Ajustes pontuais de código ou texto dispensam essa etapa.

1. Rode `npm run guidance -- ler concorrencia` e leia o [README do blog](blog/README.md#pesquisa). Identifique o público, o que ele compra, onde é atendido e qual ação o site deve incentivar. Use os dados do destino. Separe dúvidas e suposições.
2. Rode `npm run ads:check` na raiz. Quando a pesquisa externa fizer parte do pedido autorizado, comece por `npm run ads -- --search "termo do cliente" --sem-ia`. Substitua o termo e confira o país e a origem da coleta. Sem autorização de rede, use o material local disponível e registre o que ficou pendente.
3. Confira cada possível concorrente na oferta pública da própria empresa. Diferencie concorrentes diretos, alternativas e anunciantes sem relação comprovada. Separe fatos, hipóteses e lacunas. Não atribua vendas, cliques ou liderança à posição de um anúncio.
4. Entregue uma análise em `docs/concorrencia/<negocio>-<pais>-AAAA-MM-DD.md` usando o [modelo de relatório](docs/modelo-concorrencia.md). Inclua fontes datadas e prioridades para a oferta, o catálogo, o blog e um teste de conversão. Vincule o relatório na resposta. Se o pedido for só de análise, encerre nessa entrega.

## Conteúdo e campanhas

Consulte [as instruções do blog](blog/AGENTS.md) para transformar evidências em pautas. A opção `--sem-ia` evita chamadas ao modelo. A consulta à fonte de anúncios ainda pode ter custo próprio. Use geração com custo, alterações de agenda, publicação e envio de dados a terceiros somente dentro do escopo autorizado. Mantenha relatórios brutos em `.build/ads/`, fora do conteúdo público.

## Validação

Rode `npm run lint -- --max-warnings=0`, `npm run test:local` e `npm run build` pela raiz. Use `npm run test:export` e `npm run stories:check -- --build` depois da compilação. O [README](README.md) lista requisitos e caminhos. Atualize as orientações e os resultados quando mudar um fluxo. Mantenha o sumário da documentação.
