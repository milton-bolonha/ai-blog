# Documentação da Escola de Artes Gráficas e Design

## Sumário

- [Como manter a escola](#como-manter-a-escola)
- [Transferência para Ponto e Boiler](#transferência-para-ponto-e-boiler)
- [Histórico da integração](#histórico-da-integração)

## Como manter a escola

Para acompanhar o percurso do leitor até o pedido, siga o [passo a passo de GA4 e Search Console](google.md) e o [diagnóstico de SEO e concorrência](concorrencia/escola-arte-final-br-2027-01-01.md). Para autorizar editores, consulte [Decap e OAuth GitHub](decap.md). As tarefas públicas e internas dos assistentes estão no [I/O Guidance](guidance.md#agentes).

| Preciso de… | Onde encontrar |
| --- | --- |
| Preparar um ambiente e testar a loja | [README do projeto](../README.md) |
| Editar serviços por cidade | [Cidades e Decap](cities.md) |
| Analisar buscas e decidir qual artigo melhorar | [Marketing e Search Console](marketing.md) |
| Acompanhar leituras, pedidos e vendas | [Eventos e consentimento](mensuracao.md) e [funil](funil.md) |
| Comparar anúncios ou preparar uma newsletter | [Radar](radar.md) e [multicanal](multicanal.md) |
| Abrir o painel da escola | [CRM e ativação](../crm/README.md), [prévia local de Meu dia](http://localhost:3000/dashboard/) com `npm run dev` |
| Investigar compradores, marcas e revendas | [Mapa de mercado](radar.md#separar-empresas-e-possíveis-clientes), [equipamentos](radar.md#comparar-equipamentos) e [Centro de Inteligência](update-01-2027.md#centro-de-inteligência-e-limites-de-acesso) |
| Preparar artes de um artigo no CRM | [Carrossel, quadrado, Story e resumo](multicanal.md#imagens) e [verificação do lote de imagens](update-01-2027.md#execução-local) |
| Separar as instruções internas do diretório público | [Agentes, llms.txt e WebMCP](guidance.md#agentes) |
| Alterar uma oferta, página, imagem ou artigo | [I/O Guidance](guidance.md) |
| Conhecer o blog, editar um artigo e conferir o rascunho | [README do blog](../blog/README.md) |
| Estudar um negócio e seus concorrentes antes de criar a oferta | [Roteiro de pesquisa](guidance.md#concorrencia) e [modelo de relatório](modelo-concorrencia.md) |
| Localizar a sequência de leitura e os tutoriais | [Plano editorial](../content/plano-editorial-arte-final.md) e [ordem dos artigos](../content/trilha-arte-final.json) |
| Gerar um artigo com `npm run ads:post`, escolher o país e configurar a publicação automática | [Ads Post e diagnóstico das Actions](ads-post.md) |
| Baixar criativos publicitários sem criar artigo | [Ads → Ads no terminal e no Centro de Inteligência](ads-ads.md) |
| Levar o Ads Post para outra branch ou negócio | [Plano de transferência de 30/12](update-30-12.md) |
| Conferir a geração do AMP | [Stories e categorias](stories.md) |
| Editar os workshops, o simulador ou os certificados | [Capa dura e fechamento de PDF](workshop.md) |

Estas instruções são internas. O [blog local](http://localhost:3001/blog/) destaca o workshop de capa dura e mantém o de PDF ao lado da trilha e dos tutoriais. A pasta `docs/` não entra no diretório de publicação.

## Transferência para Ponto e Boiler

1. Comece com `npm run updates -- ponto` e confira o [roteiro de janeiro](update-01-2027.md#transferência-para-ponto-e-boiler). Depois da Ponto Digital Ribeirão, consulte `npm run updates -- boiler` para o StartUp Kit I/O.
2. Confira o [inventário técnico](update-01-2027.md#inventário-técnico). O [kit de Ads Post](update-30-12.md#kit) cobre a geração editorial. Radar, SEO, campanhas, compartilhamento, CRM e instruções dos agentes têm dependências próprias.
3. Registre o [aceite de cada edição](update-01-2027.md#aceite-por-edição) com um [recibo no diário](update-02-01.md#registro) antes de avançar. Cada empresa mantém sua identidade, credenciais, contatos e histórico separados.

## Histórico da integração

- [2 de janeiro de 2027 · registros por edição e proposta de arquitetura modular](update-02-01.md)
- [Janeiro de 2027 · operar e transferir marketing, relatórios, Decap e campanhas](update-01-2027.md)

O [plano original da CMYK](update-cmyk-historico.md) registra os objetivos. O [relatório de integração](update.md) reúne o comparativo, a validação e as decisões da escola. A cópia local do Git mantém os documentos de transferência da Ponto. Para consultar o texto integral daquela edição sem mudar de branch, use na raiz um dos comandos abaixo.

```sh
git show 950ed91:docs/update.md
git show 950ed91:docs/entrega-ponto.md
git show 950ed91:docs/integracao-ponto.md
```

Os relatórios de origem tratam de outra empresa. Para configurar a escola, use os caminhos da edição atual e o [cadastro da escola](../content/settings/business.json).
