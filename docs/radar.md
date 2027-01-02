# Radar de concorrentes e anúncios

## Sumário

- [Primeira leitura](#primeira-leitura)
- [Centro de Inteligência](#centro-de-inteligência)
- [Atualizar a pesquisa](#atualizar-a-pesquisa)
- [Cadastrar concorrentes](#cadastrar-concorrentes)
- [Separar empresas e possíveis clientes](#separar-empresas-e-possíveis-clientes)
- [Comparar equipamentos](#comparar-equipamentos)
- [Planejar artigos por palavra-chave](#planejar-artigos-por-palavra-chave)
- [Interpretar o relatório](#interpretar-o-relatório)
- [Integração e testes](#integração-e-testes)

## Primeira leitura

Na raiz do projeto, rode `npm run radar`. O comando trabalha com as buscas do [Ads Post](ads-post.md) já salvas nesta máquina. A leitura local dispensa credenciais, rede e IA. Nenhum artigo é gerado ou publicado.

Abra `.build/radar/BR/relatorio.md` para ler os resultados ou `.build/radar/BR/relatorio.json` para integrar os dados. A pasta acompanha o país em [adsPost.json](../content/settings/adsPost.json). Cada execução atualiza esses dois arquivos a partir do histórico em `.build/ads/<país>/<rodada>/relatorio.json`. Preserve essa pasta para manter a comparação entre meses.

Se a primeira leitura vier vazia, confira o domínio, o país e o idioma. Somente pesquisas que guardaram o texto de anúncios entram no radar. Uma busca sem resultados ainda conta como pesquisa. Rodadas de notícias, atalhos, amostras, vídeos, títulos gerados por IA e relatórios que guardam apenas IDs ficam de fora. O relatório informa os descartes.

O Ads Post registra `site` nas coletas. O radar compara esse valor com `business.siteUrl` e ignora outras edições. Para aproveitar uma rodada antiga sem domínio, confira sua procedência primeiro. Em `.build/ads/<país>/origens.json` use um objeto cujas chaves sejam os nomes das pastas confirmadas e cujos valores sejam as URLs de origem exatas. A atribuição local não substitui um domínio já registrado. Mantenha arquivos desconhecidos fora da análise.

## Centro de Inteligência

Na CMYK, rode `npm run dev` na raiz e abra [Meu dia](http://localhost:3000/dashboard/). A prévia funciona sem MongoDB, contatos fictícios ou chave manual. As buscas do editor ficam no computador. Acesse o [Centro de Inteligência](http://localhost:3000/dashboard/inteligencia) e o [editor de anúncios](http://localhost:3000/dashboard/ads) no menu. Em produção, a equipe entra em `/login` após a [ativação do CRM da escola](../crm/README.md).

Use a busca para localizar um segmento, abra sua ficha e escolha a pergunta, a oferta e a demonstração apropriadas. Compare empresas, modelos e revendas pelas fontes datadas. Uma gráfica pode fornecer o serviço que o leitor procura e também comprar o kit para treinar a equipe. A classificação é uma hipótese comercial. Esta consulta não registra vendas, envia mensagens ou dispara uma pesquisa externa.

O servidor lê [marketResearch.json](../content/settings/marketResearch.json), [competitors.json](../content/settings/competitors.json), [business.json](../content/settings/business.json) e [adsPost.json](../content/settings/adsPost.json). Confirme o domínio de origem do estudo em `site`, o mercado e o idioma. A tela usa os cadastros desta edição. Para consultar as contagens de anúncios, abra o relatório local do radar. Para levar o Centro a outras edições, siga o [roteiro de transferência](update-01-2027.md#execução-local).

Em **Anúncios**, abra o [editor privado](ads-ads.md) na rota `/dashboard/ads`. O radar gera `sinais.json` ao lado do relatório quando o negócio tem regras de campanha compatíveis. Esse arquivo contém data, edição, segmentos e contagens agregadas. A prévia local lê essas contagens automaticamente para ordenar as propostas. Tanto a prévia quanto a equipe autenticada podem buscar anúncios e gerar artes direto na tela. O histórico da interface é independente dos arquivos de entrada do radar por terminal.

## Atualizar a pesquisa

Para acrescentar uma busca, escolha um termo real do comprador e execute um comando como `npm run radar -- --search "impressão offset"`. O radar chama o mesmo coletor de `npm run ads:post -- --search "impressão offset" --sem-ia`, guarda o resultado e recompila o histórico inteiro do país e idioma selecionados.

O coletor respeita as fontes e os limites do Ads Post. Ele pode consultar uma integração configurada, a biblioteca da Meta, um lote salvo ou uma página pública do Ad Repository. Uma fonte externa pode cobrar pela consulta. Um lote salvo pode conter dados antigos. Confira a origem e as datas. A atualização depende de uma solicitação explícita e não cria agendamento.

Para estudar mudanças, repita o mesmo termo em intervalos regulares. Anote também mudanças nas fontes ou no mercado. Compare os anúncios de uma mesma oferta e confira os prazos, preços e diferenciais no site público da empresa antes de propor uma pauta.

## Cadastrar concorrentes

O cadastro em [competitors.json](../content/settings/competitors.json) identifica empresas, inclusive fornecedores e fabricantes. Veja a [justificativa da classificação](concorrencia/escola-arte-final-br-2027-01-01.md). Preencha os campos de empresa com dados comerciais públicos. Em outra edição, substitua os exemplos pelas empresas do mercado escolhido.

| Campo | Uso |
| --- | --- |
| `name` | Nome comercial usado no relatório. |
| `website` | Referência pública para conferência manual. O radar não visita essa URL. |
| `aliases` | Outras grafias do nome do anunciante, sem repetir o apelido de outra empresa. |
| `relationship` | `direto` para uma oferta concorrente confirmada, `alternativa` para outra solução à mesma necessidade, `verificar` quando faltam evidências. |
| `enabled` | Use `false` para omitir a empresa e as peças identificadas pelo nome ou apelido no próximo relatório. |

A comparação usa o nome completo do anunciante, normalizado para ignorar acentos, caixa e pontuação. A simples menção da empresa no título ou no texto não estabelece o vínculo. Quando a consulta antiga não guardou o anunciante, a peça continua visível sem atribuição. Repita a busca para coletar esse campo quando a fonte o fornecer.

## Separar empresas e possíveis clientes

O arquivo opcional [marketResearch.json](../content/settings/marketResearch.json) complementa o cadastro sem alterar a configuração do editor. Ajuste `market` e `language` à edição. Mercados e idiomas diferentes ficam fora. Cada item de `profiles` referencia pelo nome uma empresa ativa em `competitors.json`. A ausência do arquivo mantém a pesquisa de anúncios. O comando lê as fichas locais. Não visita a empresa nem entra em contato.

Use `roles` para descrever atividades comprovadas. Uma gráfica pode ser fornecedora de impressão, oferecer uma alternativa ao manual com seu próprio guia e integrar um segmento que poderia comprar treinamento. Registre interesses hipotéticos em `segments`, separados de fatos. Só use o termo parceiro para uma relação confirmada. Revise as ligações após renomear uma empresa.

| Segmento a estudar | O que demonstrar | O que medir |
| --- | --- | --- |
| Gráficas | Protocolo do Premium com uma ordem de produção | Pedidos de orientação para equipes |
| Designers | Workshop de PDF e molde do Completo | Acessos ao kit após o exercício |
| Agências web | Prova de cor na passagem de tela para papel | Consultas sobre capacitação |
| Lojas de cartões e panfletos | Frente e verso no gabarito de cartão | Pedidos do kit com moldes |
| Editoras e encadernadoras | Mudança da lombada ao aumentar o miolo | Uso da calculadora e início do workshop |
| Escolas de design | Fechamento de um arquivo em aula | Consultas de coordenadores |

Cada segmento precisa de nome, comprador típico, pergunta, oferta e termo de pesquisa. A lista de possíveis empresas vem dos perfis ligados ao segmento. Ela não constitui carteira de clientes. Os campos ficam em arquivos editoriais. Não inclua dados pessoais ou condições privadas.

## Comparar equipamentos

Inclua esse levantamento se o comprador precisa escolher um equipamento. Registre uma linha de `profiles` por modelo com `company`, `roles`, `model`, `keyword`, `strength`, `checked` no formato AAAA-MM-DD e `source` com a ficha oficial HTTPS, sem parâmetros. Na ausência de `source` vale o endereço do cadastro da empresa. Para uma revenda confirmada acrescente `seller` com `name`, `source` e `checked` próprios. Não deduza a revenda de uma menção à marca. Uma empresa com dois modelos continua contando uma vez por anúncio distinto.

Defina os critérios comuns em `criteria`. Para cada critério, use `true` ou `false` em `features` somente com evidência. Omitir o campo significa **A confirmar**. O radar mantém essa distinção na tabela Markdown e como `null` no JSON. Na CMYK, consulte as fichas da [Epson EcoTank L8180](https://epson.com.br/Para-empresas/Impressoras/Impressoras-de-Fotos/Impressora-de-Fotos-Epson-EcoTank-L8180/p/C11CJ21302) e da [Canon PIXMA iX6810](https://www.canon.com.br/produtos/produtos-para-voce---impressoras---linha-pixma---serie-ix---impressoras-fotograficas/pixma-ix6810), verificadas em 01/01/2027. Ambas trazem Wi-Fi e Ethernet. A primeira usa seis tintas incluindo cinza. A segunda utiliza cinco cartuchos individuais.

Ao adaptar a um negócio de relógios de ponto, por exemplo, investigue identificação, coleta de dados, compatibilidade com o software, instalação e suporte por modelo. Confira cada característica na documentação da versão analisada. Compare condições de venda e atendimento à parte. Se o tema não envolver aparelhos, deixe de fora modelos e critérios.

## Planejar artigos por palavra-chave

Rode `npm run seo` ou `npm run marketing`. A tabela de assuntos cruza os termos de `brandKeywords` do cadastro público, `themes` do Ads Post, buscas locais e palavras-chave de segmentos e modelos. O relatório recomenda aprimorar a página, diferenciar intenções, conferir a possibilidade de incluir uma seção ou investigar uma nova pauta. O cruzamento mede cobertura de termos no acervo. Não mede volume de buscas.

Comece por uma pergunta do comprador. Por exemplo, ofereça uma introdução à impressão A3 e uma tabela baseada em fichas de modelos para quem já escolheu o formato. Verifique se uma página existente já satisfaz essa dúvida, inclusive sinônimos. Para um termo institucional, confira a landing e o catálogo antes de propor um artigo. Preserve o endereço da resposta existente. Sugestões internas não geram publicações nem dependem de uma marca manual de revisão.

## Interpretar o relatório

- **Peças** reúne anúncios que corresponderam a todos os termos relevantes segundo o Ads Post. Isso confirma a correspondência textual. A adequação ao catálogo da escola ainda precisa de revisão.
- **Parciais** reúne peças sem correspondência completa. Quando a mesma peça aparece em buscas diferentes, as consultas parciais ficam indicadas em sua ficha. Elas não aumentam os totais de correspondências completas.
- **Novas** identifica peças vistas pela primeira vez na coleta mais recente. A primeira observação local pode acontecer muito depois da criação do anúncio.
- **Histórico mensal** conta cada peça uma vez por mês de observação, no fuso configurado. O campo de novidades usa somente o mês da primeira observação completa. Alterar o termo, importar lotes ou remover históricos muda a comparação.
- **Sinais** contabiliza termos e indícios de ofertas e argumentos comerciais no texto mais recente de cada peça. A lista de termos mostra os 25 mais frequentes. Valores monetários são trechos literais e podem representar parcelas, descontos ou condições especiais. Confira o contexto.

Os dados são uma amostra. A classificação textual não comprova veiculação atual, alcance, cliques, vendas ou superioridade de um anunciante. Para documentar uma análise de mercado, use o [modelo de concorrência](modelo-concorrencia.md) e registre as evidências consultadas.

## Integração e testes

O [comando](../.workspace/scripts/radar.cjs) lê relatórios locais de até 5 MB e ignora links simbólicos das rodadas. A [análise](../.workspace/scripts/radar-analysis.cjs) agrupa por fonte e identificador. Quando faltam IDs, recupera o identificador de uma URL reconhecida do arquivo ou usa uma assinatura do anunciante e dos textos. Peças sem identificador que mudam de texto podem ser contadas novamente. Links de campanha não são seguidos. O relatório só oferece atalhos de consulta reconhecidos.

O JSON separa `ads` de `partial`. Cada item inclui `key`, `title`, `network`, `date` da peça quando disponível, `firstSeen`, `lastSeen`, `queries`, `advertiser`, `competitor`, `relationship`, `prices`, `offers` e `arguments`. Para comparar com pesquisas orgânicas, comece por `ads` e mantenha as métricas do Search Console separadas dos sinais de anúncios.

Os [testes locais](../blog/tests/radar.test.cjs) cobrem a separação entre fontes, o filtro regional, a revisão de vínculos, a deduplicação, o fechamento do mês e a consulta ao Ads Post com resposta simulada. A validação inicial da edição CMYK encontrou seis buscas de anúncios, cinco peças distintas com correspondência completa e duas parciais no histórico disponível, sem consulta externa.
