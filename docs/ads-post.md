# Ads Post · Da pesquisa de anúncios à publicação

**Comando único na raiz** — `npm run ads:post`. A partir de anúncios reais, o gerador seleciona uma pauta, compara títulos e inclui o artigo validado com capa no acervo local. Para gerar apenas a versão privada use `npm run ads:post -- --rascunho`. O terminal não faz Git, publicação externa nem disparo de mensagens.

## Sumário

- [Preparar a geração](#terminal)
- [Conferir anúncios e pesquisar notícias](#pesquisa-publica)
- [Analisar concorrentes e preparar um relatório](guidance.md#concorrencia)
- [Escolher país, idioma e termos no Decap](#mercado)
- [Configurar as fontes e o método de consulta](#fontes-reais)
- [Entender a seleção, as métricas e a capa](#metricas)
- [Ativar o botão e publicar pela agenda](#ativar)
- [Limites, diagnóstico e testes](#resultado)
- [Copiar para outro projeto](update-30-12.md)
- [Diagnóstico histórico e plano original](#plano)

<a id="terminal"></a>
## Preparar a geração

Use a [instalação da raiz](../README.md#inicio) com Node 26.15.1. Experimente `npm run ads:post -- --search "impressão offset"` sem cadastrar token. A redação requer uma chave de IA. O acesso direto à [Biblioteca da Meta](https://www.facebook.com/ads/library/api/) é opcional. Se for utilizá-lo, guarde a chave autorizada no ambiente ou em `blog/.env.local`. Nunca salve segredos no Decap.

```dotenv
META_AD_LIBRARY_TOKEN=
CHATGPT_API_KEY=
```

A chamada de IA pode gerar cobrança. O terminal aceita também `OPENAI_API_KEY` e dá preferência à variável do processo. O botão do CMS e a agenda usam o mesmo gerador com os segredos do GitHub. A consulta pública pode alimentar um rascunho. A publicação automática exige métricas verificáveis e as demais condições de publicação.

| Objetivo | Comando na raiz |
| --- | --- |
| Pesquisar, escolher e escrever | `npm run ads:post` |
| Comparar títulos sem redigir nem criar imagem | `npm run ads:titulos` |
| Listar anúncios sem usar IA mesmo com a chave configurada | `npm run ads:post -- --search "impressão offset" --sem-ia` |
| Consultar portais de notícias sem usar IA | `npm run ads:noticias -- "programação web"` |
| Pesquisar por termo e gerar artigo e capa no acervo local | `npm run ads:post -- --search "adesivo de vitrine"` |
| Conservar um título e sugerir uma data | `npm run ads:post -- --title "Como imprimir adesivo de vitrine com leitura pela rua?" --publish-at 2030-07-10T08:30:00-03:00` |
| Ignorar determinadas fontes na rodada | `npm run ads:post -- --disable google,linkedin` |
| Ver ajuda sem consultar serviços | `npm run ads:post -- --help` |
| Conferir o cadastro, o perfil, os temas e as ilustrações sem rede | `npm run ads:check` |
| Preparar uma cópia local sem a identidade da escola | `npm run ads:kit` |

O registro privado fica em `.build/ads/BR/<rodada>/` para o Brasil. O `relatorio.json` explica as exclusões, a origem das referências, as métricas e as notas de cada título. Quando há redação, essa pasta conserva a capa e uma cópia com `draft: true`.

Na geração explícita pelo terminal local, o [módulo de entrada](../blog/src/lib/ads-post/local-entry.cjs) usa o resultado validado em memória para gravar `content/posts/<slug>.md` e `content/public/posts/capas/<slug>.jpg`. A versão do acervo vem com `draft: false` e `reviewed: false`. A data continua valendo. O próximo build inclui o texto quando chegar a data de publicação. A marca de revisão é informativa. Nenhum arquivo existente é substituído e identificadores internos e relatórios ficam fora do acervo.

Use `--rascunho` para manter apenas a saída privada. Consultas com `--sem-ia`, notícias e sugestões de títulos não criam artigos. Chamadas programáticas, testes, CI, agendamento e botão do painel preservam seus próprios fluxos. As regras de aprovação da agenda abaixo valem para publicação externa.

<a id="pesquisa-publica"></a>
## Conferir anúncios e pesquisar notícias

**Anúncios** — `npm run ads:post -- --search "programação web" --sem-ia` consulta uma origem por rodada, na [ordem configurada](#importacao). Sem integração nem lote, faz um GET no [Ad Repository](https://www.adsrepository.com/ads). Exibe as redes encontradas, trechos e links para os cartões. Um resultado pode ficar fora da pauta da escola mesmo quando contém os termos.

O terminal mostra até dez peças com todos os termos relevantes no título ou no texto, antes do filtro do setor. O arquivo local `resultados.txt` lista as demais peças com texto em grupo separado. O JSON identifica os dois conjuntos em `matches` e `other`. A busca explícita exige os termos completos para gerar. O gerador mantém a verificação de setor, anunciante, independência e duplicidade. Com IA configurada, uma pauta elegível pode consumir créditos. A busca de notícias nunca é acionada em caso de falha.

A pesquisa local aparece uma vez, antes de **Comparando títulos**. Se a comparação ou a redação falhar, o terminal indica os caminhos de `relatorio.json` e `resultados.txt` e encerra com erro. O relatório preserva a seleção, as tentativas e os títulos já avaliados. A rodada incompleta fica com `completed: false` e `publish: false`, sem artigo nem capa. A Action mantém o recibo sem expor os textos dos anúncios no log. Para conferir só os anúncios no terminal, use `--search "tema" --sem-ia`. Essa opção dispensa a IA e a reserva local, mas ainda consulta a fonte de anúncios configurada.

**Notícias** — `npm run ads:noticias -- "programação web"` consulta só os portais. O terminal mostra até dez títulos, trechos e links. Quando nenhum título ou resumo reúne os termos, exibe uma amostra das respostas com a indicação do que coincidiu. `resultados.txt` traz todas as respostas válidas sem repetição. O JSON separa `research.items` de `research.unconfirmed`. Os trechos são normalizados e limitados, sem copiar a matéria completa.

A [pesquisa pública](../blog/src/lib/ads-post/public-research.cjs) envia o termo digitado aos canais públicos de Grandes Nomes da Propaganda, Promoview, Clube de Criação, Abigraf e EmbalagemMarca. Evite dados pessoais e pautas confidenciais. Para desligar, desmarque **Portais de notícias (contexto editorial)** no Decap ou use `--disable portais`. A pesquisa de notícias funciona no terminal, sem título fixo, acesso às bibliotecas, IA ou publicação. A agenda, a Action e o botão do Decap continuam exigindo uma fonte de anúncios.

**Zero notícias não informa quantos anúncios existem.** Em `research.diagnostics`, confira método, endereço, itens recebidos, examinados e retidos por portal. Os atalhos em `libraries` ficam no relatório de anúncios. Quando a pesquisa usa a API da Meta, `metaResults` separa o que chegou na primeira página do que passou pela validação da peça. `adsWithText` e `eligible` distinguem anúncios únicos com texto dos selecionados para a pauta. Veja a [análise da busca de 30/12](update-30-12.md#pesquisa).

O programa omite o sufixo FC ou Futebol Clube na consulta aos portais e mostra a expressão usada. Busca até 20 itens em cada portal, confere a relação com o assunto, remove títulos e links repetidos e prioriza correspondências no título e a data mais recente. Matérias sobre campanhas históricas não demonstram veiculação atual nem desempenho. Se algum portal falhar, os demais resultados continuam disponíveis. Se todos falharem, a rodada registra a indisponibilidade e retorna erro.

<a id="mercado"></a>
## Escolher país, idioma e termos no Decap

Abra **Settings → Ads Post**. As preferências ficam em [content/settings/adsPost.json](../content/settings/adsPost.json). Salve as alterações antes de clicar em **Gerar post por anúncios agora**.

1. Selecione o país pelo nome. Brasil corresponde a `BR`. Informe o idioma regional correspondente, como `pt-BR`, `pt-PT`, `es-MX` ou `en-US`. Há suporte editorial a português, espanhol e inglês. A cobertura geográfica varia por fonte.
2. Revise **Termos de pesquisa** no idioma do leitor. Os termos salvos são enviados literalmente. Escolha o modo automático para variar as buscas. Use **Temas por rodada** para limitar o custo.
3. Sem fontes marcadas, todas ficam habilitadas. Se houver marcações, só essas fontes entram. Aplique exclusões com `--disable meta,linkedin` ou por pauta. Para pausar tudo, desligue **Habilitar Ads Post**. O arquivo público consulta um índice único e filtra os cartões por rede localmente.
4. Ao mudar o mercado, revise a primeira produção no Decap antes de ligar a publicação automática. O gerador filtra dados regionais divergentes e direciona vocabulário, exemplos e metadescrição para a audiência escolhida.

Os campos `adsMarket` e `adsLanguage` acompanham o artigo e permanecem ao editar no CMS. A região é aplicada ao idioma do conteúdo e aos metadados Open Graph e JSON-LD do post e do Web Story, incluindo `inLanguage` e `audience.geographicArea`. Mudar a preferência afeta as próximas gerações. O domínio, o contato e a identidade da escola continuam em [business.json](../content/settings/business.json). Um país de audiência não comprova localização física. A navegação do site e as categorias continuam em português.

<a id="fontes-reais"></a>
## Configurar as fontes e o método de consulta

**Busca pública sem token** — O [leitor](../blog/src/lib/ads-post/public-ads.cjs) usa um GET de pesquisa no [Ad Repository](https://www.adsrepository.com/ads?country=BR&q=impress%C3%A3o%20offset), arquivo independente. Envia o país e o primeiro termo da rotação ou a pesquisa digitada. Não envie dados pessoais ou temas sigilosos. Consulta uma página, no máximo 20 cartões, sem paginação, cookies, scripts ou acesso aos destinos dos anúncios. Respeite os [termos de uso do arquivo](https://www.adsrepository.com/terms-of-service), que vedam coleta automatizada em massa sem autorização.

O HTML precisa confirmar a consulta e o país. Bloqueio, formato inesperado ou país diferente interrompem a rodada. O relatório indica `source: "publico"`, `archive`, `method: "GET"` e os cartões aceitos. Facebook e Instagram seguem o interruptor Meta. Google Search, LinkedIn e TikTok seguem suas chaves. YouTube aparece apenas como contexto. Notícias usam outro comando. As chaves de API externas não são enviadas ao arquivo. A contagem vale só para essa página. Datas são do arquivo. O país não comprova idioma, veiculação atual, alcance ou cliques. Sem evidências independentes, não há redação. Mesmo com a agenda ligada, essa origem só permite rascunhos.

**Busca direta.** O [conector da Meta](../blog/src/lib/ads-post/meta-library.cjs) consulta a Biblioteca de Anúncios na versão v27.0, com `GET /ads_archive`, autorização no cabeçalho, termos da rodada, anúncios ativos, país e idioma. Pede a primeira página de até 20 anúncios por termo, no máximo quatro consultas por rodada, sem seguir links de paginação ou de peças. Desconsidera registros com declaração de financiamento em `bylines`. A seleção não exige conta em um intermediário de busca. O token precisa ter acesso à biblioteca e a utilização deve respeitar as condições da conta.

**Cobertura a confirmar.** A [Central de Ajuda da Meta](https://www.facebook.com/business/help/2405092116183307) menciona anúncios entregues no Brasil. A [referência de buscas da API](https://developers.facebook.com/docs/graph-api/reference/ads_archive/) ainda descreve restrições a anúncios sem alcance na União Europeia. Valide a cobertura das campanhas gráficas na sua conta antes de ativar a agenda. Busca vazia ou acesso negado interrompe o fluxo antes de gastar com IA. O JSON é um formato interno de troca. “Radar Ads BR” é o título do HTML de referência e não precisa ser instalado.

**Contexto opcional.** `YOUTUBE_API_KEY` habilita [consultas ao YouTube](https://developers.google.com/youtube/v3/docs/search/list) para vídeos com promoção declarada e vídeos gerais, conforme os interruptores. A consulta só ocorre depois que chegou um anúncio com texto. Os vídeos oferecem contexto editorial e não comprovam desempenho de anúncios.

<a id="importacao"></a>
**Como o gerador encontra a pesquisa.** Ele usa a primeira opção configurada, na ordem abaixo. Uma falha de consulta nunca dispara a leitura silenciosa de um arquivo antigo.

1. Somente para quem já usa uma integração própria, `ADS_PROVIDER_URL` seleciona um serviço HTTPS autorizado compatível com o formato abaixo. `ADS_PROVIDER_TOKEN` é opcional e segue no cabeçalho Bearer. Não use uma página de navegação da biblioteca como URL do serviço.
2. Com Meta habilitada e `META_AD_LIBRARY_TOKEN` definido, o gerador faz a consulta direta. `ADS_PROVIDER_URL` deve ficar ausente nesse caso. Os demais interruptores permitem a entrada de dados quando a integração escolhida os fornece.
3. Se já houver uma coleta privada, `ADS_RADAR_JSON` aceita o conteúdo em JSON v2 no ambiente ou nos segredos da Action. O nome foi mantido por compatibilidade. Esse valor é estático até ser atualizado pela origem dos dados.
4. No terminal, uma exportação existente em `.build/ads/pesquisa_BR.json` é encontrada automaticamente para o Brasil. O sufixo segue o mercado, por exemplo `pesquisa_PT.json`. A Action nunca procura esse arquivo no repositório.
5. Sem essas configurações, um GET público faz a pesquisa sem token. Uma falha ou recusa de uma fonte já escolhida nunca dispara troca de origem automática.

Na agenda, um lote salvo sem `validoAte` só permite revisão. Para permitir publicação recorrente, a coleta deve incluir uma validade futura com fuso, como `2030-06-05T21:00:00-03:00`. O gerador rejeita validade malformada ou vencida. Reutilizar uma pesquisa não atualiza os anúncios.

Só na integração própria, o [leitor de fontes](../blog/src/lib/ads-post/sources.cjs) solicita dados via POST JSON por padrão. Envia `pais`, `idioma`, `temas`, `fontes` e `limitePorFonte`. Com `ADS_PROVIDER_METHOD=GET`, repete `temas` e `fontes` na consulta. Os dois métodos exigem autorização da origem. Uma resposta HTTP pode omitir `versao` quando já vier com `lotes`. O formato de arquivo requer `versao: 2`.

O formato abaixo documenta a **resposta do serviço**, para quem mantém uma integração. O editor não precisa preparar esse arquivo.

```json
{
  "versao": 2,
  "pais": "BR",
  "idioma": "pt-BR",
  "lotes": [{
    "fonte": "meta",
    "tema": "Adesivo de vitrine",
    "origem": "amostra",
    "registros": [{
      "id": "101",
      "autor": "Gráfica de exemplo",
      "titulo": "Adesivo de vitrine aplicado por dentro",
      "metricas": { "pais": "BR", "inicio": "2030-05-01", "fim": "2030-05-31", "cliques": 25 }
    }]
  }]
}
```

Amostras são rejeitadas na geração. País e idioma podem vir no documento, no lote ou na peça. Divergências são excluídas. Dados legados sem marcação de região só são aceitos como BR e pt-BR. Métricas exigem país e período explícitos.

<a id="metricas"></a>
## Entender a seleção, as métricas e a capa

O [motor editorial](../blog/src/lib/ads-post/index.cjs) considera até quatro temas por rodada. O [leitor](../blog/src/lib/ads-post/sources-import.cjs) limita o lote da integração própria ou do arquivo a 5 MB e 5.000 registros. A [normalização](../blog/src/lib/ads-post/source-records.cjs) valida e reúne peças repetidas. O filtro aplica o tema explícito ou a rotação do dia antes de escolher até 12 anúncios de anunciantes variados e 10 itens de contexto. A redação recebe a promessa e a dúvida provável do leitor. A aplicação monta os links, o cabeçalho do artigo e o HTML.

- O [filtro](../blog/src/lib/ads-post/selection.cjs) retira vagas, outros setores, criativos repetidos e pautas próximas do acervo, inclusive rascunhos. Exige dois anunciantes alinhados ou um anunciante e uma consulta pertinente do Search Console.
- A IA compara até três candidatos. Aderência mínima de 20/30, correspondência de 15/25 e relevância de 75/100. Títulos automáticos exigem atratividade de 14/20. A nota final reserva até 50 pontos à relevância, 35 à atratividade e 15 ao impacto. Os pesos são uma escolha editorial. Uma sugestão malformada fica em `invalidChoices` apenas com índice e motivo. Entre versões válidas de um título repetido, vence a de maior nota.
- Os [indicadores](../blog/src/lib/ads-post/metrics.cjs) comparam contagens da mesma fonte, país, período e tipo. Cada valor é dividido pelo maior do grupo. Visitas, cliques, curtidas, visualizações e alcance estimado têm pesos 4, 3, 2, 1 e 1. Empates completos ou dados ausentes não geram vantagem.
- Para a Meta, o [campo `total_reach_by_location`](https://developers.facebook.com/docs/graph-api/reference/archived-ad/) só entra como **alcance estimado** se houver um valor inteiro inequívoco para BR ou UK e uma data de início válida. A comparação exige o mesmo dia de início e o mesmo dia de consulta em UTC. O total da UE não vale como audiência de Portugal. Sem esse dado, a seleção editorial pode gerar rascunho. A API não fornece ao conector cliques e curtidas de concorrentes.
- Posição na listagem e ordem por impressões não representam visitas, cliques ou vendas. Só os anúncios citados pela IA e confirmados pelo filtro podem justificar a publicação. Sem impacto comparável o artigo continua como rascunho.
- A [capa](../blog/src/lib/ads-post/cover.cjs) é um JPEG de 1200 × 630 com variação por tema e artigo, composto localmente com arte da escola e descrição alternativa. O build gera também o cartão social e o pôster do Story. A capa só entra no export quando há um artigo público que a utiliza.

A IA estima intenção e qualidade. Para conferir se a pauta ajudou o leitor, acompanhe depois as consultas e cliques reais no Search Console e revise os exemplos técnicos. O [Google recomenda conteúdo original e útil](https://developers.google.com/search/docs/fundamentals/using-gen-ai-content?hl=pt-br).

<a id="ativar"></a>
## Ativar o botão e publicar pela agenda

**Ordem recomendada**. Gere localmente, confira um rascunho pela Action e valide o primeiro ciclo com a publicação automática desligada. Só depois libere o modo público.

### 1. GitHub e Netlify

1. Confira se os destinos definidos no [workflow](../.github/workflows/ads-post.yml), na [Function](../netlify/functions/ads-post.mjs) e na [entrega](../.github/scripts/deliver-ads.cjs) correspondem à instalação. O repositório configurado é `milton-bolonha/ai-blog`. O workflow deve estar atualizado na branch padrão `master`. Ele lê os scripts e os conteúdos da `cmyk` e escreve somente nela. Subir o YAML apenas na `cmyk` não instala o relógio na branch padrão. Veja os [eventos das Actions](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule).
2. Em **GitHub → Settings → Secrets and variables → Actions**, configure os valores abaixo. Proteja alterações no workflow e nos scripts executados com credenciais. Restrinja os tokens ao repositório da escola.
3. Na Netlify, confirme que a [branch de produção](https://docs.netlify.com/deploy/deploy-types/production-deploy/) é a `cmyk` da escola, com deploys automáticos ativos. O [netlify.toml](../netlify.toml) usa `npm run build` e publica `.build/cmyk/landing-page/out`. Se a produção ainda apontar para outra edição, mantenha a automação pública desligada até corrigir o destino.
4. Para um primeiro teste no GitHub, execute **Actions → Ads Post CMYK → Run workflow** na `master`. Deixe o identificador vazio. Haverá cobrança conforme os provedores usados. Uma execução manual elegível cria um rascunho e sua capa na `cmyk`.

| Local | Nome | Quando usar |
| --- | --- | --- |
| GitHub, Secrets | `CHATGPT_API_KEY` | Análise e redação com o modelo de [ai.json](../content/settings/ai.json) |
| GitHub, Secrets | `META_AD_LIBRARY_TOKEN` | Para consultar diretamente a biblioteca oficial sem precisar de um arquivo ou serviço próprio |
| GitHub, Secrets | `ADS_RADAR_JSON` | Opcional, somente para uma pesquisa já coletada e sem integração de consulta |
| GitHub, Secrets | `CMYK_WRITE_TOKEN` | Token com acesso de leitura e escrita em Contents no repositório da escola. A proteção da branch precisa permitir a entrega |
| GitHub, Variables | `CMYK_ADS_ENABLED=true` | Libera geração no workflow, respeitando os interruptores do Decap |
| GitHub, Variables | `CMYK_ADS_AUTO_PUBLISH=true` | Libera publicação recorrente apenas quando também autorizada no Decap |
| GitHub, Secrets | `ADS_PROVIDER_URL`, `ADS_PROVIDER_TOKEN` | Opcional para uma integração própria, com prioridade sobre o acesso direto à Meta. O token só é necessário se a fonte exigir |
| GitHub, Variables | `ADS_PROVIDER_METHOD` | Só na integração própria. Use GET apenas se a integração exigir. O padrão é POST |
| GitHub, Secrets | `YOUTUBE_API_KEY` | Opcional, para ampliar o contexto |
| Netlify, Functions | `ADS_GITHUB_TOKEN` | Somente para o botão no Decap. Token distinto com acesso para consultar e disparar Actions |

### 2. Botão no Decap

O botão do Gateway requer Netlify Identity por convite e o papel `editor` ou `admin` em `app_metadata.roles`. A Function valida a origem, a sessão e o papel antes de consultar ou disparar a Action. Credenciais de coleta e redação ficam fora do navegador. Em instalações novas, veja a [opção de login pelo GitHub](marketing.md#cidades-e-decap). Esse modo oculta o botão e preserva o fluxo pelo terminal e Actions.

Use o [radar](radar.md) para comparar anunciantes do histórico e [Search Console](marketing.md) para revisar uma página existente ou produzir um rascunho independente por busca. São leituras separadas do gerador de anúncios.

Entre em **/blog/admin/ → Settings → Ads Post** e salve as preferências. Clique em **Gerar post por anúncios agora**. A [tela](../content/public/admin/ads-post.js) acompanha o pedido por ID e mostra **Abrir rascunho** quando confirma a gravação. Se perder a conexão, confira a execução antes de repetir. A agenda do GitHub funciona independentemente de uma sessão do Identity.

### 3. Frequência e publicação

Em **Settings → Ads Post**, habilite a agenda e confirme o horário de São Paulo. O relógio verifica a fila nos minutos 17 e 47, sujeito a atraso. O [pré-teste](../.github/scripts/ads-ready.cjs) cruza recibos e posts antes de instalar as dependências. A CLI confirma a janela usando o mesmo calendário.

| Frequência | Configuração no painel |
| --- | --- |
| Semanal | Escolha o dia. Padrão de segunda-feira às 08h17 |
| Diária | Escolha o horário e ajuste o limite mensal ao orçamento. Uma geração diária pode exigir 31 rodadas, além dos pedidos manuais |
| A cada X dias | Selecione uma data inicial e um intervalo de 1 a 365 dias. A contagem atravessa a virada de mês |

Habilite **Publicar automaticamente na agenda** e a variável `CMYK_ADS_AUTO_PUBLISH=true` apenas quando quiser artigos públicos. O modo de geração deve permitir a redação. O modo de títulos encerra após a análise.

- **Recorrência com publicação autorizada.** Além dos filtros editoriais, exige atratividade mínima de 14/20 e ao menos duas evidências comparáveis alinhadas ao título, com sinal de impacto positivo e suporte independente. A Action gera `draft: false`, compila a cópia com o artigo e confere o export, a rota, o JPEG e o Story antes da entrega. Falha de build impede a escrita.
- **Sem comparação suficiente ou com publicação desligada.** Um artigo elegível segue para revisão com `draft: true`. Sem anúncio válido ou título aprovado, não há artigo.
- **Exceções de calendário.** Em **Pautas por anúncios**, configure `generateAt`, estado `ready` e, se quiser, `publishAt` posterior. Uma pauta vencida tem precedência sobre a recorrência. Esse caminho preserva o rascunho para aprovação manual, assim como o botão. Se o título já estiver no acervo, a agenda registra a rodada sem consumo de IA e pode escolher a pauta seguinte na próxima verificação.
- **Entrega.** Um job isolado valida origem, SHA, destino, cabeçalho do Markdown e JPEG. O [commit atômico](https://docs.github.com/en/graphql/reference/commits#createcommitonbranch) adiciona `content/posts/<slug>.md` e `content/public/posts/capas/<slug>.jpg` juntos. Se a branch avançar ou um dos arquivos já existir, a operação para. A confirmação do commit é diferente da confirmação do deploy.
- **Conferência.** Depois do deploy, abra a URL `/blog/<slug>/`, confira título, imagem, canonical e presença no sitemap. Para pausar a publicação automática, desligue o controle no Decap ou a variável do GitHub. Para interromper também as consultas agendadas, desligue a agenda. Confira separadamente execuções em andamento e artigos já aprovados.
- **Publicação futura com aprovação humana.** Ao revisar, confira a data e desmarque o rascunho. Qualquer build posterior à data pode publicar o artigo. O [monitor opcional](../.github/workflows/publish-due.yml) pode solicitar um novo build para artigos aprovados vencidos nas últimas 72 horas. Ele usa `publishEnabled`, `CMYK_PUBLISH_DUE=true` e o segredo `CMYK_BUILD_HOOK`. São controles independentes da publicação recorrente.

<a id="resultado"></a>
## Limites, diagnóstico e testes

Os limites iniciais são duas rodadas de IA por dia e 12 por mês. A reserva antecede a primeira chamada de IA e permanece se a redação falhar. Recibos locais e cache do GitHub são independentes e podem ser apagados. Os limites valem por ambiente e não garantem um teto financeiro global. Confira limites de gasto na conta de IA, custos de eventuais integrações, execuções das Actions e builds da hospedagem.

| Situação | O que conferir |
| --- | --- |
| Falta de fonte ou acesso recusado | Confira o acesso do token da biblioteca no ambiente certo, o interruptor Meta e a ausência de `ADS_PROVIDER_URL` se quiser usar a Meta diretamente |
| OpenAI (429) na comparação ou redação | A consulta de anúncios terminou. Verifique a [causa do 429](https://developers.openai.com/api/docs/guides/error-codes/). Para limite de frequência, respeite a espera indicada. Para saldo ou limite de gastos, consulte o projeto da API. Sem indicação específica, o número sozinho não identifica o motivo. A tentativa mantém a reserva local e o CLI não repete a chamada automaticamente |
| Busca vazia | País, idioma e termos. Em `sources`, veja `foraDoMercado`, `amostrasIgnoradas` e o estado por fonte |
| Nenhum título aprovado | Consulte `skipped`, `invalidChoices` e `choices[].reason` no relatório local. Verifique temas, duplicatas e evidências independentes |
| Rascunho em vez de publicação | Tipo do pedido, recorrência, dois controles de publicação, métricas comparáveis e revisão editorial |
| A Action não entregou | Agenda, recibo da janela, limite mensal, versão na branch padrão, proteção da branch de destino e logs do build |
| Commit criado e artigo ausente | Confira `draft`, data, branch de produção e resultado do deploy. Um repositório público pode expor rascunhos mesmo quando o site os omite |

O relatório permanece no diretório de geração. A transferência entre jobs leva somente artigo e capa, com retenção de um dia. Uma falha de entrega não deve provocar nova cobrança automática em sequência. Confira o recibo e a branch antes de fazer outro pedido. O gerador antigo por prompt continua separado e depende de `CMYK_LEGACY_AI=true`.

**Validação do GET** — No Brasil, “programação web” trouxe 20 cartões, três anúncios utilizáveis e dois vídeos de contexto. Uma peça continha os dois termos e nenhuma passou no filtro da CMYK. “Impressão offset” trouxe quatro peças elegíveis. Consultas pontuais sem IA. O acervo muda ao longo do tempo.

**Validação local**. Com respostas controladas da coleta e da IA, o build isolado passou de 42 para 43 artigos e gerou o JPEG, o cartão social, o Story e o SEO para Portugal. A verificação encontrou 95 páginas no sitemap e todos os 43 Stories passaram na validação AMP. A entrega ao GitHub foi testada com respostas controladas. A validação com credenciais, Identity, execução remota e deploy fica para a ativação da escola.

No acervo original, o build final verificou 507 arquivos de texto, 94 páginas no sitemap, 42 artigos, 20 tutoriais, dois workshops e 42 Stories AMP válidos. Passaram o lint sem avisos, TypeScript, 160 testes locais e os testes de navegação no Chrome com larguras de celular e desktop. A auditoria de 32 combinações de rota e largura terminou sem alertas. Foram usadas as entradas dos scripts diretamente pelo Node 26.15.1. O Webpack manteve avisos de importação de JSON nas duas páginas de workshop.

Na revisão do Ads Post, o JSON original produziu 39 descartes de amostras e nenhum anúncio real. A consulta direta à Meta, os erros de acesso e cota, a redação, a capa e a entrega foram exercitados com respostas controladas. A cobertura comercial no Brasil e o formato retornado pelo acesso autorizado ainda precisam de confirmação real. A agenda e a publicação continuam desligadas.

As consultas públicas reais por “palmeiras fc” e “impressão offset” tiveram resposta dos cinco portais e exibiram dez e seis referências, respectivamente. O repertório muda conforme as publicações. Os testes automatizados usam respostas controladas para conferir filtros, indisponibilidade parcial, deduplicação, origem de links, sigilo das chaves e ausência de consumo de IA na consulta pública.

<a id="plano"></a>
## Diagnóstico original e plano de evolução

As dez seções a seguir registram a investigação anterior à implementação, na revisão `c33f68bfd5`, e as ideias para evolução. Os problemas antigos e propostas abaixo descrevem aquele momento. Para operar a versão atual, siga o [guia acima](#terminal). Entre as evoluções ainda abertas estão o painel de decisões editoriais, a análise semântica de todo o acervo, a aprovação por PR e a medição de resultado após a publicação.

1. [O que o editor poderá fazer](#editor)
2. [Checagem do código do Decap](#decap)
3. [Checagem das Actions e da publicação agendada](#actions)
4. [O que os dois arquivos de teste demonstram](#amostra)
5. [Fontes conectáveis e interruptores](#fontes)
6. [Como filtrar, comparar e escolher os títulos](#selecao)
   - [Como a IA escolhe o título mais atrativo e começa a escrever](#escolha-automatica)
7. [Como a IA prepara a pauta e o artigo](#redacao)
8. [Agenda, revisão e publicação na CMYK](#agenda)
9. [Custos, proteção e recuperação](#controle)
10. [Ordem de implementação e testes](#entrega)

<a id="editor"></a>
## 1. O que o editor poderá fazer

No [Decap do blog](https://arte.instituto.app/blog/admin/), criar uma coleção **Pautas por anúncios** ao lado de Posts e Prompts. Preservar a escrita manual e a agenda dos artigos comuns. O radar serve à equipe editorial. A exibição de banners e o AdSense do portal ficam independentes.

### Ação principal · Gerar post por anúncios agora

Na implementação proposta, o editor já autenticado abre o Decap e clica **Gerar post por anúncios agora**. **Não há título, tema, fonte ou data obrigatórios. Não há segundo clique em Salvar, escolha de título ou aprovação intermediária.** O sistema escolhe a pauta, prepara a publicação completa e devolve **Abrir rascunho**. A revisão final da publicação continua separada, como no gerador da escola. O modo avançado é opcional.

#### O que já existe e foi testado

1. Em **Settings → A.I. Settings → Generate New Post**, o [campo do Decap](../blog/src/lib/prompt-digestion/bin/decap.js) é um booleano. Ativá-lo e salvar escreve `newPost: true` em [ai.json](../content/settings/ai.json). O [monitor](../.github/workflows/watch-ai-settings.yml) verifica o pedido, redefine o campo na cópia de trabalho e chama `npm run autogpt`. O reset remoto depende de publicar a mudança.
2. [chatGPT-auto.js](../blog/src/lib/prompt-digestion/triggers/chatGPT-auto.js) passa `draftsPath: null` e modo automático. [prompts-to-post.js](../blog/src/lib/prompt-digestion/prompts-to-post.js) monta uma entrada sem arquivo. A geração escolhe uma URL de [autoPost.json](../content/settings/autoPost.json), hoje do Ghent Workgroup, tenta extrair o primeiro artigo e combina o material com as instruções editoriais, o perfil de autor e o formato esperado. O modelo escolhe título e texto.
3. **Simulação executada sem fornecer título.** Com a coleta, IA, imagens, upload e gravação substituídos por funções de teste, confirmei que a fonte escolhida, o trecho de teste, o perfil da escola, o autor e o contrato JSON chegaram ao prompt. A saída em memória recebeu título e `draft: true`. A seleção automática de autor funcionou com o único cadastro. Em teste separado, a seleção manual por nome não recuperou o mesmo perfil em [authorPrompt](../blog/src/lib/prompt-digestion/lib/prompts.js). Corrigir a resolução pelo identificador antes de compartilhar esse código.

#### Como reaproveitar em um clique real

- Manter **Generate New Post** para a rotina existente. Criar um [widget próprio do Decap](https://decapcms.org/docs/custom-widgets/) na tela de configurações editoriais, com botão de ação independente do salvamento. Incluir o script local no [HTML do admin](../content/public/admin/index.html) e na lista de arquivos do build. Não depender de manipulação de elementos internos da interface.
- O clique envia apenas um identificador único de solicitação e o modo `auto` para uma Function da escola, na mesma origem. A Function valida sessão e papel editorial no servidor, origem, proteção CSRF e limites. Com Identity, usar a [verificação server-side da Netlify](https://docs.netlify.com/manage/security/secure-access-to-sites/identity/use-identity-in-functions/) e testar a integração com a sessão real do widget. Se o backend mudar, trocar o verificador. Jamais autorizar só porque a página está aberta.
- A Function dispara [um workflow permitido por ID](https://docs.github.com/en/rest/actions/workflows#create-a-workflow-dispatch-event), com referência fixa e credencial de servidor limitada ao repositório. Responde imediatamente com protocolo. O navegador não recebe token, não escolhe repo, comando, branch ou URL. A Action continua se a aba fechar. Correlacionar a solicitação ao ID da execução. O endpoint de acompanhamento verifica o mesmo papel, devolve só o estado e os links previstos e recupera o resultado pelo protocolo. Uma caixa de seleção que ainda exige salvar não atende a este requisito.
- Consultar até quatro grupos do perfil salvo, priorizando lacunas e temas menos recentes. A IA [filtra e escolhe o título mais atrativo](#escolha-automatica) e escreve **um único artigo**. O sistema escolhe a imagem, prepara SEO e links, valida e entrega o Markdown. O editor pode consultar a justificativa depois, sem precisar escolher uma opção antes da redação.
- Exibir **Pesquisando → Escolhendo a pauta → Escrevendo → Conferindo → Abrir rascunho**. Desabilitar durante o envio, restaurar o estado ao reabrir o admin e usar consultas espaçadas até o término. Repetir uma requisição deve recuperar o mesmo resultado. Se nada passar, mostrar o motivo e os descartes, sem criar texto de preenchimento. Para um clique útil no Brasil, manter um estoque de referências autorizadas com validade controlada, além dos conectores com acesso. Reutilizar somente referências ainda válidas e permitidas.
- Para repetir automaticamente, salvar uma vez o modo **Automático sem título** e a frequência. O relógio executa a mesma função de geração do botão. A agenda desligada não bloqueia o botão intencional. Um desligamento geral de emergência bloqueia ambos.

### Outras formas de usar

| Entrada no Decap | Decisão esperada |
| --- | --- |
| **Tenho o título** | Preservar o texto exato, inclusive acentos e pontuação. A pesquisa procura problemas e exemplos que ajudem a respondê-lo. Mostrar alternativas em separado. Se o título não couber na escola ou já existir, sinalizar ao editor. |
| **Tenho o tema** | Comparar os termos, agrupar intenções e sugerir até três títulos diferentes. Mostrar evidências, motivo e possível conflito com um artigo existente. |
| **Descobrir oportunidades** | Rodar uma lista aprovada de temas da escola em rodízio. Apresentar pautas de lacunas, sugestões de atualização e descartes. Um tema recorrente não vira automaticamente um título repetido. |
| **Só escrever com título** | Continuar disponível como pauta editorial convencional, sem obrigar pesquisa comercial. Se a busca por anúncios falhar, só entrar nesse modo por escolha explícita. |

### Um pedido completo

- **Título fixo** — Adesivo de vitrine por dentro ou por fora? Como preparar a arte
- **Tema** — adesivo para vitrine, impressão espelhada, adesivo transparente, tinta branca
- **Público** — designer que vai enviar o arquivo à gráfica
- **Entrega** — um desenho do lado de leitura e um checklist para aprovar a prova
- **Pesquisar** — segunda-feira às 8h17, horário de São Paulo
- **Publicar** — quinta-feira às 10h17, somente se a versão final estiver aprovada

Na consulta detalhada, o editor vê o resultado em quatro grupos. **Criar** mostra a pergunta, o título recomendado, a utilidade e as referências. **Atualizar** aponta para um artigo existente. **Revisar** explica o que ainda falta. **Descartar** mostra motivos como vaga, outra área ou repetição. Pode aprovar, editar, adiar, dispensar um assunto por 90 dias ou desligar uma fonte. Uma edição posterior ao aceite exige nova aprovação.

Além do botão, usar formulários e listas nativos do Decap. No modo de sugestões, gravar apenas resumos próprios aptos a circular no repositório e deixar o editor mudar o estado pelo CMS. Um painel com filtros simultâneos e botões personalizados, inspirado no Radar, pode vir depois.

<a id="decap"></a>
## 2. Checagem do código do Decap

**A estrutura é aproveitável. Há incompatibilidades no contrato dos campos e no gerador de posts.** A página [admin](../content/public/admin/index.html) e o [YAML publicado](https://arte.instituto.app/blog/admin/config.yml) responderam 200 e coincidiram com o export local. O navegador carregou o Decap e exibiu o botão de entrada. O Identity ainda não foi configurado, conforme informado pelo proprietário. Essa etapa fica fora do diagnóstico de código. Login, salvamento real e upload não foram homologados.

**Onde alterar** — [triggers/build.js](../blog/src/lib/prompt-digestion/triggers/build.js) habilita o Decap, [lib/decap.js](../blog/src/lib/prompt-digestion/lib/decap.js) chama o template [bin/decap.js](../blog/src/lib/prompt-digestion/bin/decap.js) e grava o YAML na cópia de build. O [preparador da CMYK](../.workspace/scripts/cmyk-workspace.cjs) copia apenas o HTML de admin da origem. Alterar só `content/public/admin/config.yml` ou o antigo `lib/admin.js` não corrige a próxima compilação.

O YAML passou na leitura local. São cinco coleções, `post`, `pages`, `ai_drafts`, `ai_authors` e `settings`. O backend é `git-gateway`, a branch é `cmyk`, a gravação usa `publish_mode: simple` e os caminhos de mídia são `content/public/posts` e `/blog/posts`. Nesse modo, salvar no CMS pode gravar direto na branch. A segurança editorial depende do estado do conteúdo e da revisão.

| Prioridade | Evidência no código | Correção planejada e critério de aceite |
| --- | --- | --- |
| P0 | [Campos do post](../blog/src/lib/prompt-digestion/bin/decap.js) pedem `tag` no singular. Os 42 artigos têm `tags` e `authorType`. Nenhum tem `tag`. | Usar `tags` e mapear `authorType`. Preservar valores já salvos. Abrir e salvar cópia de um artigo sem perder lista, autoria, descrição, imagem, FAQ, slug nem corpo. |
| P0 | [Version](../blog/src/lib/prompt-digestion/bin/decap.js) aponta para `content/settings/json`, único arquivo declarado nas configurações que não existe. | Corrigir para [version.json](../content/settings/version.json). Verificar todos os caminhos ao gerar o YAML. |
| P0 | O campo de data usa `YYYY-MM-DD HH:mm:ss`, sem fuso. Os artigos de referência usam data ISO com deslocamento. O formulário inicia `draft` como falso e o FAQ é opcional. | Salvar o instante com fuso explícito, exibir em São Paulo, testar ida e volta em outro fuso. Novos rascunhos automáticos entram com `draft: true`. Exigir FAQ válido ao liberar, já que o [verificador do portal](../.workspace/scripts/verify-cmyk.cjs) exige pergunta e resposta visíveis e iguais ao JSON-LD. |
| P1 | A configuração de IA oferece um valor inicial `Off` ausente nas opções de modelo. `weeklyPostDay` é obrigatório mesmo com agenda desligada. O campo de fontes só mapeia `href`, embora a fonte atual também tenha `label`. | Separar ligar/desligar da seleção do modelo. Validar frequência, dia e hora de forma condicional. Preservar o nome da fonte. |
| P1 | O [HTML](../content/public/admin/index.html) fixa Decap 3.1.3. [\_app.js](../blog/src/pages/_app.js) tem código legado com destino `/admin/`, diferente de `/blog/admin/`. O admin é estático. | Testar atualização isolada contra as [versões do Decap](https://github.com/decaporg/decap-cms/releases), fixar a versão aprovada e conferir o retorno do login. Revisar se o trecho do Next é necessário. Validar `site_domain` com o backend escolhido, sem presumir que a URL com `/blog` está correta. |

O [verificador atual](../.workspace/scripts/verify-cmyk.cjs) pula o HTML do admin. Adicionar testes próprios para o YAML e as coleções. Separar qualquer troca futura de autenticação da entrega editorial. A [Netlify mantém o Git Gateway existente com manutenção limitada](https://docs.netlify.com/manage/security/secure-access-to-sites/git-gateway/). Se for necessária uma instalação nova, avaliar o [backend GitHub do Decap](https://decapcms.org/docs/github-backend/) em tarefa própria.

<a id="actions"></a>
## 3. Checagem das Actions e da publicação agendada

### O que realmente rodou

O [repositório público](https://github.com/milton-bolonha/ai-blog) tem `master` como branch padrão. O Decap da escola grava em `cmyk`. Na consulta, a [API de execuções de cmyk](https://api.github.com/repos/milton-bolonha/ai-blog/actions/runs?branch=cmyk&per_page=30) devolveu 14 registros, com nove falhas da verificação do site, quatro execuções editoriais puladas e uma falha editorial antiga no checkout. A [consulta por schedule](https://api.github.com/repos/milton-bolonha/ai-blog/actions/runs?event=schedule&per_page=1) devolveu zero registros disponíveis. Isso não demonstra que o agendamento nunca tenha funcionado.

- Na [última execução consultada](https://github.com/milton-bolonha/ai-blog/actions/runs/52283648455/job/161689707290) e na [anterior](https://github.com/milton-bolonha/ai-blog/actions/runs/52271754196/job/161650214564), a instalação passou e `npm audit --audit-level=high` saiu com código 1. O restante do CI foi pulado. Os metadados não identificam o pacote nem provam a causa. Obter o relatório em ambiente limpo, corrigir dependências e repetir sem enfraquecer a regra. Separar o job de auditoria do de build para obter os dois diagnósticos, mantendo ambos obrigatórios.
- O [monitor de páginas e posts](https://github.com/milton-bolonha/ai-blog/actions/runs/52271754111) foi pulado em `cmyk`. Os cinco workflows aparecem ativos no GitHub, mas os quatro monitores desta edição condicionam o job à branch padrão. O [publicador](../.github/scripts/publish-editorial.sh) envia ao destino fixo `HEAD:master`. Remover somente o teste da branch faria o fluxo tentar escrever no destino errado.
- A [master](https://github.com/milton-bolonha/ai-blog/tree/master/.github/workflows) tem versões diferentes dos quatro monitores, com push direto a `master`. Os monitores de IA também respondem à criação ou edição de etiquetas. Conferir ambas as versões antes de integrar. Nenhum disparo associado ao radar deve depender de etiqueta.
- O GitHub indicou que o runtime Node 20 das Actions fixadas foi forçado para 24. É separado do Node 26.15.1 usado pelos scripts. Atualizar [checkout](https://github.com/actions/checkout/releases) e [setup-node](https://github.com/actions/setup-node/releases) em alteração própria, testando compatibilidade e fixando o SHA completo conforme a [orientação do GitHub](https://docs.github.com/en/actions/reference/security/secure-use). O aviso não causou a interrupção observada.

### Quais caminhos reaproveitar

| Ação atual | Como funciona e onde intervir |
| --- | --- |
| [Verificar site](../.github/workflows/verify-site.yml) | Cobre PR e push em `master`, `main` e `cmyk`. Manter validações da edição e estender ao admin e à pauta. |
| [Gerar por prompt](../.github/workflows/watch-ai-drafts.yml) | `chatgpt` percorre a pasta inteira [em prompts-to-post.js](../blog/src/lib/prompt-digestion/prompts-to-post.js). A pasta `content/ai_drafts/` não existe nesta cópia. Tratar ausência e pasta vazia, processar apenas a pauta solicitada e preservar a entrada. |
| [Gerar sob demanda](../.github/workflows/watch-ai-settings.yml) | Lê `newPost` em [ai.json](../content/settings/ai.json). Mesmo com valor falso ainda há passos de instalação e regeneração. Retornar antes desses passos quando a intenção for somente salvar. |
| [Alterar frequência](../.github/workflows/watch-schedule-gpt-settings.yml) | [autoPost.json](../content/settings/autoPost.json) está em `Off`, com uma fonte do Ghent Workgroup. O job, quando elegível, chama `autogpt` antes de a frequência ser avaliada. Salvar “desligado” pode gerar conteúdo. Separar salvar, pesquisar e redigir. |
| [Agendar artigo pronto](../.github/workflows/watch-pages-posts.yml) | [sync-lib.js](../blog/src/lib/sync-lib.js) separa publicados, ocultos e futuros. O [update](../blog/src/lib/prompt-digestion/triggers/post-update.js) lê [cache anterior](../blog/src/lib/prompt-digestion/index.js) sem refazê-lo a partir do Markdown. A agenda versionada está vazia. Recalcular diretamente dos arquivos atuais. |

### Três testes que mudam o plano

1. **Fuso ignorado.** Pedi segunda-feira às 22h17 com São Paulo, UTC e Los Angeles. O [gerador](../blog/src/lib/prompt-digestion/lib/schedule-gpt.js) produziu o mesmo cron `17 6 * * 1` nos três casos. Fixa Los Angeles, converte só a hora e mantém o dia. A frequência `Once` usa a data da execução. A regra por dia do mês também não garante um intervalo contínuo de N dias.
2. **Segundo horário apaga o primeiro.** Gerei dois horários, 09h17 e 15h17 UTC, para 1º de junho de 2030. [schedule-post.js](../blog/src/lib/prompt-digestion/lib/schedule-post.js) deixou um arquivo com apenas 15h17. O cron tampouco tem ano. O [template](../blog/src/lib/prompt-digestion/lib/cron.js) roda um build isolado e tenta commitar pastas diferentes da saída. Sem mudança a commitar, não há garantia de novo deploy.
3. **Título, data e colisão.** Em diretório temporário, simulei as respostas da IA e de mídia. O título manual não entrou no prompt. O [gerador](../blog/src/lib/prompt-digestion/lib/generate-content.js) aceitou outro título, substituiu uma cópia homônima, apagou o prompt de teste, usou a hora atual e gravou `draft: true` sem FAQ. O antigo `process-pseudo-draft.js` começa com dados vazios e [sorteia uma fonte](../blog/src/lib/prompt-digestion/lib/generate-content.js). Esse caminho não garante o tema pedido. Os originais da escola permaneceram intactos.

**Consequência** — manter os leitores de Markdown, a política de rascunhos, os cards e a exportação. Criar uma entrada editorial explícita e um agendador estável. Não ligar o Radar diretamente ao `autogpt` atual.

<a id="amostra"></a>
## 4. O que os dois arquivos de teste demonstram

Li o HTML como referência de interface e recalculei os dados do JSON v2 em memória. Nenhum dos dois foi executado como aplicativo, importado no CMS ou enviado a uma IA externa.

O **Radar Ads BR** tem bons filtros por tema, fonte, título, texto e finalidade. Vale conservar a comparação entre temas, os estados de cada consulta, a pergunta do leitor e a entrega esperada. O HTML cria links de consulta, usa amostra e importa arquivos. No modo de servidor local, espera um `POST /api/busca`. Os anexos não fornecem os conectores desse servidor. Tampouco convém copiar o dicionário de termos de relógio de ponto para a escola.

| Recorte recalculado de `pesquisa_BR (1).json` | Quantidade | Uso no piloto |
| --- | ---: | --- |
| Temas × fontes | 2 × 8 | 16 lotes de amostra, 13 com resultados e 3 vazios |
| Registros distintos por fonte e ID | 39 | A origem é amostra, sem comprovação de atividade atual |
| Anúncios com texto | 26 | 23 anunciantes. Oito peças com título e 18 só com trecho |
| Anúncios só com metadados | 2 | Não inferir assunto pelo nome do anunciante |
| Outros materiais | 11 | Cinco promoções declaradas, quatro vídeos gerais e dois artigos patrocinados |
| Vagas entre os 26 | 4 | Sobram 22 anúncios antes do filtro do negócio |
| Registros com data da peça | 0 | A data do lote não informa início da veiculação |
| Candidatos da escola no teste de vocabulário | **0** | Resultado correto para essa amostra. Nenhuma chamada de redação |

As expressões completas “Relógio de ponto eletrônico” e “Escala 5x2” aparecem em zero títulos. Aparecem em um e sete textos, respectivamente. Uma busca exata só no título descartaria peças úteis em outro negócio. Na CMYK apliquei uma triagem local sem acentos nos títulos e trechos dos 22, com termos como arte-final, impressão, gráfica, offset, encadernação, sangria, imposição, lombada, CMYK, PDF, verniz, adesivos e rótulos. Esse teste negativo valida o descarte. Ainda precisamos de um lote autorizado do setor gráfico para calibrar acertos.

<a id="fontes"></a>
## 5. Fontes conectáveis e interruptores

**Deixar todas as fontes disponíveis e selecionadas de início.** Cada uma terá um interruptor próprio e poderá ser desmarcada globalmente ou por pauta. A configuração mais restritiva vence. Não exigir uma variável de ambiente por interruptor. Credencial é diferente de preferência editorial.

Se faltar credencial, a pesquisa automática dessa fonte fica pendente, sem interromper as outras. A tela deve distinguir **automática**, **importação**, **consulta manual**, **aguarda acesso**, **sem resultados**, **falhou**, **limite atingido** e **desligada**. Mostrar data da última consulta bem-sucedida, resultados úteis e motivo de bloqueio. Uma fonte desativada não gera requisições, atalhos de busca, uso de cache nem envio de textos ao modelo em novas rodadas.

| Fonte | O que fazer no Brasil | Evidência e limite |
| --- | --- | --- |
| **Meta Ad Library** | Criar [consulta por palavra e país](https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=BR) e admitir importação autorizada. Habilitar API somente para cobertura permitida. | A [API Ads Archive](https://developers.facebook.com/docs/graph-api/reference/ads_archive/) restringe anúncios sem alcance na UE a temas sociais, políticos e eleitorais. Não contar com coleta comercial exclusivamente brasileira por essa API. |
| **Google Ads Transparency Center** | [Consultar anunciante ou domínio](https://adstransparency.google.com/?region=BR) e importar seleção autorizada. Separar o domínio pesquisado do domínio da escola. | O [Google](https://support.google.com/adspolicy/answer/13733850?hl=pt-BR) documenta acesso por API para anúncios exibidos no EEE e exceções específicas fora dele. Uma chave comum do Google Ads não dá esse acesso geral. |
| **LinkedIn Ad Library** | [Busca manual](https://www.linkedin.com/ad-library/) e importação. Candidata a busca programada com acesso autorizado. | A [API externa requer solicitação](https://www.linkedin.com/blog/engineering/trust-and-safety/enhancing-transparency-with-linkedins-ad-library). Testar finalidade, campos e cobertura BR antes de habilitar a coleta automática. |
| **TikTok Commercial Content** | [Pesquisa de anúncios](https://developers.tiktok.com/docs/en/commercial-content-api-query-ads) e [detalhe](https://developers.tiktok.com/docs/en/commercial-content-api-get-ad-details) se o acesso for aprovado para este uso. Senão, consulta manual. | A [lista técnica](https://developers.tiktok.com/docs/en/commercial-content-api-supported-countries) inclui BR, mas a [página de acesso](https://developers.tiktok.com/products/commercial-content-api/) ainda menciona UE. Exigir validação real antes de contar com BR. |
| **TikTok Top Ads** | Atalho ao [Creative Center](https://ads.tiktok.com/business/creativecenter/inspiration/topads/pc/pt) e seleção manual. | Guardar como inspiração identificada, sem presumir amostra representativa ou API disponível. |
| **YouTube com promoção declarada** | Com chave autorizada, usar [search.list](https://developers.google.com/youtube/v3/docs/search/list) com `type=video`, `regionCode=BR`, `relevanceLanguage=pt` e `videoPaidProductPlacement=true`. | Classificar como promoção declarada. Região de consulta não comprova veiculação de campanha ou segmentação no Brasil. |
| **YouTube geral** | Busca independente na mesma API. Unificar pelo ID de vídeo e preservar a indicação de promoção se vier nas duas. | Evidência de pauta e linguagem. Não entra na contagem de anúncios. |
| **Portais e entidades gráficas** | RSS, APIs ou arquivos autorizados de fontes pré-aprovadas. Priorizar documentação técnica do [Ghent Workgroup](https://gwg.org/), já cadastrado, quando pertinente. | Distinguir matéria técnica, patrocínio explícito e informação institucional. Sem varredura livre dos links de propaganda. |
| **Search Console da escola** | [Search Analytics](https://developers.google.com/webmaster-tools/v1/searchanalytics) em leitura, se autorizado, por consulta, país e página nos últimos 28 dias, comparando com o período anterior. | Ajuda a encontrar perguntas e páginas já posicionadas. Omite parte das consultas. Ausência de impressão não prova falta de interesse. |
| **Planejador de palavras-chave** | [Ideias de termos](https://developers.google.com/google-ads/api/docs/keyword-planning/generate-keyword-ideas), se houver acesso, Brasil e português. | Medida auxiliar de busca, separada do texto de anúncios. Evitar estimar volume quando indisponível. |

**Como manter o clique único no Brasil** — primeiro usar conectores autorizados disponíveis e resumos recentes já aprovados. A importação é feita uma vez por lote, fora da geração de cada post. O editor não precisa escolher uma fonte a cada clique. Se todas as fontes publicitárias estiverem indisponíveis ou o acervo vencer, informar “Sem anúncios válidos para esta rodada”. Os dados auxiliares podem sugerir uma pauta comum, sem se passarem por anúncio.

Para cobrir anúncios comerciais brasileiros de forma automática onde as APIs oficiais não atendem, prever um conector opcional para um fornecedor licenciado. Só contratar após validar amostra, cobertura, licença de processamento por IA, retenção e custo. Não assumir assinatura nem substituir uma consulta vazia por amostra. Não automatizar sessões pessoais, captchas ou endpoints privados.

### Contrato do coletor

- Cada conector informa capacidades, limites, países, finalidade permitida e método. Recebe termos, domínios opcionais, país, intervalo e cursor. Retorna um lote por tema e fonte, inclusive em falha. Um erro não é um resultado vazio.
- Aceitar o JSON v2 de `lotes[].registros[]`, CSV e TSV. Adaptar `titulo`, `texto`, `autor`, `data`, `categoria`, `tipo`, `campo`, `url` e `id`. IDs longos são strings. Recalcular sumários, ignorar placares importados e preservar `origem: amostra` exclusivamente em testes.
- Separar data da coleta, início e fim quando informados. Preservar a proveniência de associações a vários temas. Remover parâmetros de rastreamento, contatos pessoais e dados desnecessários antes de qualquer análise. Somente abrir links conhecidos de biblioteca na revisão.
- O repositório é público. Arquivos brutos ficam fora do Git, do diretório público, do CMS e dos artefatos de CI. No piloto, processar a importação localmente e enviar à fila apenas resumos e referências autorizados e publicáveis. Uma coleta automática pode ser processada em memória pelo runner quando os termos permitirem.

<a id="selecao"></a>
## 6. Como filtrar, comparar e escolher os títulos

### Perfil por edição

Construir o perfil a partir de [business.json](../content/settings/business.json), do [plano editorial](../content/plano-editorial-arte-final.md), dos Markdown, [categorias](../blog/src/lib/category-groups.cjs), [trilha](../content/trilha-arte-final.json), workshops, aplicativos e catálogo. O editor poderá ajustar sinônimos, termos negativos, serviços, públicos e perguntas. Nunca misturar registros de edições distintas.

| Família | Termos de busca | Pergunta que vale investigar | Recurso da escola quando útil |
| --- | --- | --- | --- |
| Livros | capa dura, guardas, lombada, encadernação | O que medir antes de fechar a capa? | [Workshop de capa dura](workshop.md#capa-dura) e app Livro |
| Embalagem | faca, vinco, adesivo, rótulo | Como indicar corte e dobra no arquivo? | Modelagem e manual |
| Pré-impressão | PDF/X, perfil ICC, sangria, fontes | Qual conferência evita devolver o arquivo? | [Workshop de PDF](workshop.md#pdf) e Preflight demonstrativo |
| Produção | tiragem, imposição, perdas, prova | Que dados mudam o orçamento? | OP, Imposição e ficha técnica |

### Ordem das decisões

1. **Normalizar e deduplicar.** Comparar minúsculas sem acentos, pontuação, variantes e sinônimos, preservando os originais. Usar plataforma + ID e, sem ID, impressão digital de anunciante, texto normalizado e destino canônico. Agrupar variações do mesmo criativo. Dez variações de uma empresa não são dez sinais independentes.
2. **Eliminar ruído sem IA.** Separar anúncios com texto, só metadados, vídeos, matérias e promoções. Excluir vagas, spam e outros setores. “Impressão” em campanha de marketing e “ponto” isolado são ambíguos. Exigir pelo menos uma combinação de produto/processo gráfico e contexto pertinente, ou enviar para revisão. Ausência de título permite analisar o trecho. Não inventar título original.
3. **Comparar com o pedido.** Usar o título escolhido, tema, termos obrigatórios e exclusões. Combinar frase exata, cobertura de termos, sinônimos e intenção. Selecionar primeiro por texto local. A IA recebe somente os melhores grupos e precisa apontar quais registros justificam o vínculo.
4. **Comparar com a escola.** Indexar título, slug, descrição, H2, tags e perguntas dos artigos, aulas, rascunhos, agendados e pautas abertas. Título ou slug idêntico bloqueia criação. Mesma pergunta e mesma solução sugerem atualização. Um uso diferente e demonstrável permite outra pauta. Atualização requer autorização específica e apresenta diferenças para revisão.
5. **Ordenar e justificar.** Usar a régua abaixo como hipótese inicial. O programa calcula a soma. O modelo devolve classificação, evidências e explicação. Revisar pesos após as primeiras 20 decisões humanas.

| Critério | Pontos | Como interpretar |
| --- | ---: | --- |
| Aderência à escola | 0–30 | Público, peça e processo reconhecidos |
| Correspondência ao título ou tema | 0–25 | Mesma pergunta vale mais que uma palavra coincidente |
| Novidade | 0–20 | Lacuna concreta em relação ao acervo e à fila |
| Utilidade | 0–15 | Ensina uma decisão com exemplo, conta ou procedimento verificável |
| Evidência independente | 0–10 | Até 5 por diversidade de anunciantes, até 5 por demanda complementar. Sem dado, zero nessa parcela. |

**Regras propostas.** Exigir no mínimo 20 de aderência, 15 de correspondência e um anúncio com texto autorizado. Quando o pedido vier vazio, a referência de correspondência é o tema do perfil que originou a busca. Para redação automática, exigir também dois anunciantes independentes ou um anunciante e uma consulta pertinente do próprio site. Com 75 ou mais, a pauta entra na seleção automática. Entre 55 e 74, guardar para revisão. Abaixo disso, descartar. Uma duplicata sempre prevalece sobre a nota. Sem anúncio elegível, não acionar redação por anúncios. Se o editor quiser usar material técnico sem anúncios, oferecer uma pauta comum em separado.

<a id="escolha-automatica"></a>
### Como a IA escolhe o título mais atrativo e começa a escrever

**O clique e a agenda têm o mesmo comportamento.** O filtro técnico decide quais evidências podem ser usadas. A IA decide qual pergunta o leitor mais vai querer resolver e qual título apresenta melhor essa pergunta. Ela devolve a escolha junto com a análise das peças. A próxima etapa já escreve o artigo vencedor.

1. **Ler os títulos e trechos dos anúncios aprovados.** Selecionar os que revelam uma dificuldade, decisão, dúvida ou benefício útil ao público da escola. Quando só houver trecho, extrair a necessidade sem atribuir ao anunciante um título que ele não usou.
2. **Criar de um a três títulos editoriais próprios.** Testar ângulos diferentes, como evitar um erro, comparar alternativas ou executar uma tarefa. Podem ser de temas diferentes na descoberta automática. Com tema informado, todos devem responder a ele. Se houver só uma boa ideia, avaliá-la sozinha. Não completar a lista à força.
3. **Filtrar novamente.** Descartar títulos já cobertos, cópias de slogans, promessas sem prova e títulos genéricos sem entrega concreta. Verificar o título final contra o acervo e a fila, inclusive quando as palavras mudam e a pergunta é a mesma.
4. **Comparar o apelo para o leitor.** A IA atribui de 0 a 5 em quatro critérios e explica sua escolha em uma frase. Somar os pontos de cada título sobrevivente. Usar a nota da pauta apenas como desempate, depois preferir maior novidade e por fim o identificador estável. O programa confere as somas e se o vencedor pertence à lista elegível.
5. **Redigir sem nova interação.** Com 14 de 20 pontos ou mais, enviar apenas o vencedor, sua promessa de leitura e as evidências ao redator. Fixar o título escolhido nessa passagem. Se o primeiro falhar na validação local, tentar o próximo elegível já classificado antes de gastar com redação. Se nenhum passar, encerrar sem gerar. O modo de título fixo preserva o texto do editor e pula a disputa. Só o modo opcional de sugestões para na lista.

| Título proposto pela IA em um teste fictício | Problema reconhecível | Ganho de leitura | Clareza e precisão | Curiosidade sem exagero | Resultado |
| --- | ---: | ---: | ---: | ---: | --- |
| Adesivo de vitrine por dentro ou por fora? Como preparar a arte | 5 | 5 | 5 | 4 | **19/20 · escolhido** |
| Como conferir a prova de um adesivo transparente | 4 | 5 | 5 | 3 | 17/20 · alternativa |
| Dicas para escolher adesivos | 2 | 1 | 2 | 1 | 6/20 · descartar |

A primeira opção vence porque dá nome à dúvida que pode fazer a arte ficar invertida e promete uma decisão antes da impressão. O artigo abre com a posição do observador, inclui um desenho de leitura e fecha com perguntas para enviar à gráfica. O título genérico também seria barrado pela regra de especificidade. As notas são critérios editoriais para calibrar no piloto, não previsões de cliques ou vendas.

**Contrato da seleção** — cada candidato carrega `id`, `titulo`, `tema`, `evidencias`, `promessa`, quatro notas, decisão e motivo. A resposta inclui `vencedorId` ou um motivo para a ausência de vencedor. O relatório registra a decisão final e os descartes. Não publicar essa avaliação no artigo. Não gerar três textos para só então escolher um.

### Exemplo de devolutiva ao editor

Cenários ilustrativos, sem atribuir anúncios reais a empresas.

| Sinal | Resultado |
| --- | --- |
| Duas gráficas anunciam adesivo de vitrine para aplicação interna. O comprador quer ler a arte pelo lado externo. | **Criar** o título fixo da seção 1. Exemplo de nota 30 + 25 + 20 + 15 + 5 = 95. Mostrar o desenho dos dois lados e perguntar à gráfica sobre material e processo. |
| “Como calcular a lombada de um livro” | **Atualizar** [o artigo existente](../content/posts/calcular-lombada-de-livro.md). Propor apenas a lacuna identificada. |
| “Capa dura com virada e canaleta” | **Revisar** o [gabarito publicado](../content/posts/capa-dura-virada-e-canaleta.md) e a aula de revestimento antes de abrir outro artigo. |
| Vaga de impressor ou anúncio de controle de ponto | **Descartar** por recrutamento ou tema incompatível. |

<a id="redacao"></a>
## 7. Como a IA prepara a pauta e o artigo

**Primeira etapa, leitura das peças.** Após a filtragem local, enviar pequenos grupos de registros permitidos, com IDs e campos identificados. Cada resposta estruturada deve distinguir o produto anunciado, oferta, público provável, problema, benefício alegado, chamada para ação, interesse provável, dúvidas que o leitor teria, evidências, incerteza e finalidade editorial. Uma categoria de interesse efetivamente entregue pela plataforma fica em campo próprio. Inferências sobre o público recebem rótulo de hipótese. Sem dados, manter o campo vazio. Frequência de anúncio não comprova vendas, retorno, segmentação ou volume de buscas.

Exemplo de saída simulada para o tema da vitrine, fora do Markdown público.

```json
{
  "evidencias": ["amostra-grafica-01", "amostra-grafica-02"],
  "ofertaObservada": "Adesivo para aplicação pelo lado interno da vitrine",
  "interessesInformadosPelaPlataforma": [],
  "interesseProvavel": "Evitar que a leitura fique invertida do lado de fora",
  "pergunta": "De qual lado o cliente deverá ler a arte?",
  "tituloSugerido": "Adesivo de vitrine por dentro ou por fora? Como preparar a arte",
  "formato": "tutorial",
  "categoria": "Pré-impressão",
  "entrega": "Esquema de leitura e roteiro para aprovar a prova",
  "confirmar": ["Lado da aplicação", "Material", "Processo de impressão"]
}
```

**Segunda etapa, redação.** Só a melhor pauta elegível segue para o redator no modo de um clique. Reaproveitar o texto editorial e as instruções de Markdown de [ai.json](../content/settings/ai.json). Resolver o autor cadastrado antes de montar o prompt. Usar por padrão a Redação Arte-Final como organização, sem inventar autoria pessoal. O [prompt legado](../blog/src/lib/prompt-digestion/lib/prompts.js) pode pedir o idioma da fonte enquanto o cadastro exige português. Fixar pt-BR no contrato do novo modo e validar o resultado.

> Use a peça publicitária para reconhecer uma dúvida. Escreva uma resposta original para quem prepara, compra ou aprova o impresso. Abra com a decisão prática. Mostre o que conferir, um exemplo, uma falha comum e como pedir uma prova. Diferencie condições do fornecedor de regras gerais. Cite apenas material técnico efetivamente consultado. Se faltarem dados, sinalize o que precisa ser confirmado. Preserve o título fixo, se houver. Não copie chamadas, não invente números, clientes, preços ou resultados.

**Montagem pelo código.** Validar o JSON por esquema com campos permitidos. O programa decide o título definitivo, slug, autor, imagem, flags e datas. Rejeitar resposta incompleta, fontes inexistentes e links fora da lista. Seguir o [formato dos artigos da escola](../content/posts/acabamentos-corte-vinco-dobra-laminacao.md).

- Em `content/posts/<slug>.md`, preencher `title`, `description`, `date` ISO com fuso, `author`, `authorType`, `categories`, `tags`, `layout: post`, `image`, `imageAlt` quando informativa, `featuredPost: false`, `draft: true` e `faq` com pergunta e resposta. Corpo sem H1 duplicado e com subtítulos que funcionem nos Stories. Manter evidências de seleção e notas fora do corpo.
- Categoria editorial permitida. Fundamentos, Pré-impressão, Produção gráfica, Acabamento ou Imposição. As duas últimas também aparecem em Fundamentos. Confirmar presença na [página agregadora](../blog/src/lib/category-groups.cjs). A [trilha](../blog/src/lib/reading-trail.cjs) continua sob curadoria. Um tutorial só entra no diretório após ter exercício, posição, relacionados e recursos aprovados. Os [testes atuais](../blog/tests/reading-trail.test.cjs) fixam 42 leituras e 20 tutoriais.
- Ligar a leituras complementares e, quando útil, ao aplicativo, workshop, manual, kit ou serviço existente. Uma chamada principal coerente. Exemplo da vitrine, indicar a ordem de produção e o workshop de PDF na etapa de prova. Referências comerciais externas não viram recomendação.
- Usar primeiro imagens próprias e pertinentes. Verificar o [caminho de mídia](../blog/src/lib/post-image.cjs) e o resultado dos [cards](../.workspace/scripts/generate-editorial-cards.cjs), cujo acervo local é limitado. Sem imagem adequada, sinalizar na revisão. Não republicar o criativo de terceiros. O [gerador atual](../blog/src/lib/prompt-digestion/services/dalle-images.js) usa `dall-e-3`, listado pela [OpenAI como encerrado](https://developers.openai.com/api/docs/deprecations). Desacoplar imagem e upload da geração textual.
- Verificar canonical, Article, FAQ visível, Open Graph, pôster vertical, RSS, Atom, sitemaps, Stories AMP e links internos com o build existente. Proibir FAQ na home do blog. Antes da liberação, nenhum dado do rascunho deve aparecer no export. Exigir contribuição original conforme as [orientações do Google para conteúdo gerado por IA](https://developers.google.com/search/docs/fundamentals/using-gen-ai-content).

<a id="agenda"></a>
## 8. Agenda, revisão e publicação na CMYK

### Um motor para o botão e o relógio

O arquivo abaixo é **exemplo de configuração futura**. Manter os padrões do negócio em `content/settings/business.json`. O novo `content/settings/adsPost.json` guarda preferências editoriais públicas. Os controles de geração manual e agenda são separados. Nada começa por salvar os padrões.

```json
{
  "manualEnabled": true,
  "scheduleEnabled": false,
  "timezone": "America/Sao_Paulo",
  "frequency": "weekly",
  "weekday": "monday",
  "time": "08:17",
  "mode": "auto",
  "title": null,
  "theme": null,
  "market": "BR",
  "language": "pt-BR",
  "maxThemes": 4,
  "maxCandidates": 3,
  "maxDraftsPerRun": 1,
  "output": "draft",
  "sources": {
    "meta": true, "google": true, "linkedin": true, "tiktok": true,
    "tiktokTop": true, "youtube": true, "youtubeGeral": true, "portais": true,
    "searchConsole": true, "keywordPlanner": true
  }
}
```

Cada exceção da fila `content/ads-pautas/<id>.json` pode ter `mode`, `title`, `theme`, `requiredTerms`, `excludedTerms`, `sourcesDisabled`, `generateAt`, `publishAt` e estado. Em `auto`, a fila pode estar vazia. Em `fixedTitle`, exigir o título e preservar os caracteres após aparar espaços externos. Em `theme`, exigir tema. `suggestOnly` interrompe antes da redação. A mesma pauta com título fixo só gera um artigo, mesmo que o calendário se repita.

| Etapa | Responsabilidade e proteção |
| --- | --- |
| Disparo | Workflow estável, proposto `.github/workflows/ads-post.yml`, registrado em `master` para `schedule` e `workflow_dispatch`. Enviar o mínimo necessário à branch padrão. Rodar a versão revisada da automação, ler a edição `cmyk` em diretório próprio, fixar o SHA lido e validar a identidade da escola. Nenhuma escrita editorial em `master`. |
| Pesquisa | Resolver pauta e fontes habilitadas, reusar pesquisas permitidas e recentes, filtrar, comparar e aplicar limites. Sem segredos de escrita. Registrar contagens e motivos. |
| Redação | Usar contrato da seção 7. Sem acesso a Git de escrita ou deploy. Simular a página futura em cópia isolada para validar o artigo completo, além de provar que o rascunho real fica fora do export. |
| Entrega | Um passo isolado recebe apenas dados validados. Criar arquivo novo por operação de criação exclusiva. Verificar de novo colisão e revisão do conteúdo de origem. Devolver ao editor título, fontes válidas, motivo e link para abrir o rascunho. |
| Revisão | Salvar pelo Decap, mantendo `draft: true` até revisão. Para agendar, aprovar a versão exata com data futura e retirar o estado de rascunho. Uma nova edição deve invalidar o aceite e voltar a rascunho antes de poder entrar no build. |
| Publicação | Um monitor independente relê os Markdown aprovados e identifica datas já vencidas. Se o site ainda não contém a versão esperada, solicitar um único build da branch da escola. Conferir URL, título e sitemap após o deploy, antes de marcar como publicado. |

**Onde fica o rascunho.** Para abrir diretamente no Decap em modo simples, o publicador limitado cria somente o novo Markdown com `draft: true` em `cmyk`, se a política da branch permitir. Se for obrigatório passar por PR, criar uma branch de trabalho e abrir PR com **base cmyk**, devolvendo **Revisar rascunho** no PR até a integração. Nunca alterar a proteção da branch para viabilizar o botão. Uma escrita do robô não pode acionar novamente o radar. Com PR de automação, considerar o [comportamento do GITHUB_TOKEN](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow) e a aprovação do CI.

**Privacidade.** Por ser público o repositório, qualquer Markdown enviado ao Git, inclusive em PR, fica legível fora do site. Rascunho excluído do export não é sigilo. Gerar no Git apenas conteúdo próprio apto a ser visto. Se houver embargo ou pesquisa confidencial, bloquear gravação pública e usar uma origem privada antes do piloto. Não presumir que a prévia protegida altera a visibilidade do Git.

**Relógio.** Começar com um único disparo em minutos 17 e 47, apenas se essa precisão for necessária. Para uma rotina semanal sem publicações pendentes, preferir o cron semanal correspondente. Usar `timezone: America/Sao_Paulo` e guardar instantes em UTC. Calcular vencimento por `agora >= data`, inclusive após atraso. Para “uma vez”, guardar conclusão por ID e ano. Para “a cada N dias”, contar desde a data inicial. Os [limites do GitHub Actions](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule) incluem execução na branch padrão, possíveis atrasos e suspensão após inatividade em repositório público. Informar janela prevista ao editor, sem garantir o minuto exato.

**Agendamento nativo e anúncios.** Uma vez aprovado, o artigo usa a regra comum de [publicação por data](../blog/src/lib/read-editorial-files.mjs). Uma recompilação por qualquer motivo pode torná-lo visível após o horário. Por isso a aprovação precisa estar garantida no conteúdo consumido pelo build, não só no histórico da Action. Com data vencida antes da revisão, pedir nova data ou liberação explícita. Não liberar por expiração de revisão.

**Entrega efetiva.** Se o deploy normal já publicou o conteúdo, encerrar. Para o caso de data futura sem novo commit, preparar [Build Hook da Netlify](https://docs.netlify.com/build/configure-builds/build-hooks/) vinculado à `cmyk`, protegido em segredo e chamado só quando necessário. Agrupar vencidos no mesmo build e aguardar o resultado antes de repetir. Desligar pesquisa não cancela publicações aprovadas. Oferecer uma pausa própria para a liberação e voltar o conteúdo a rascunho se for preciso impedir publicação por outro build.

<a id="controle"></a>
## 9. Custos, proteção e recuperação

- **Economia.** Limites iniciais propostos, até quatro temas, 20 registros por fonte por rodada antes da deduplicação, 12 evidências selecionadas, uma análise em lote e no máximo uma redação. Reutilização por até 24 h quando permitida. Sem imagem paga por padrão. Configurar teto de custo por dia e mês, cotas de API e limite de tempo. Sem teto definido, executar apenas simulação. Sem evidência, zero chamadas de redação e zero builds por conteúdo.
- **Credenciais.** Manter configurações públicas sem chaves. Reaproveitar o segredo de IA da própria edição apenas se válido. Isolar leitura de fontes, geração, escrita e deploy em jobs separados. Token curto de [GitHub App](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/generating-an-installation-access-token-for-a-github-app) para disparar, com `Actions: write` no repo certo. O endpoint não aceita o nome do workflow vindo do usuário. Publicador com o mínimo para conteúdo e PR, sem permissão para editar workflows. Não executar código retirado da pauta com credenciais presentes.
- **Entradas.** Tratar anúncios, títulos, arquivos e instruções de páginas como dados não confiáveis. Limitar arquivos a 5 MB e rejeitar estruturas inválidas, HTML ativo e links de destino não autorizados. Usar parâmetros tipados, nunca interpolar texto em shell, cron, caminhos ou YAML. Autorizar hosts e redirecionamentos conhecidos e impor limites de rede, tamanho e tempo. IA sem ferramentas de escrita ou publicação.
- **Repetição.** Usar chave persistente por edição + solicitação ou edição + pauta + instante previsto. Reservar antes do gasto, verificar de novo antes de gravar e serializar por edição. A concorrência do GitHub sozinha não substitui uma fila. Reprocessar itens pendentes de forma ordenada. Após timeout do navegador, consultar o protocolo existente. Mesma impressão digital de assunto em outra rodada exige nova análise de duplicidade.
- **Falhas.** Erro de acesso pede configuração, cota esgotada aguarda janela, indisponibilidade temporária permite até duas novas tentativas com espera. Não repetir cobrança de IA se o resultado já foi aceito. Sem prova de conclusão após uma falha ambígua, encaminhar para conferência. Nunca excluir a pauta original. Cancelamento impede novos gastos e escrita pendente.
- **Métricas.** Registrar duração, código de erro, contagens por etapa, descarte, pauta aprovada, artigo atualizado, custo por rascunho e URL confirmada. Excluir textos brutos, segredos e dados pessoais dos logs. Se disponível, comparar impressões, cliques e consultas por URL após 28 dias. Um clique no CTA não comprova venda.
- **Desligamento.** Pausar agenda e botão, cancelar pendências, revogar credenciais específicas se necessário e reverter somente o novo workflow e o widget. Manter posts, histórico de aprovação e agenda editorial convencional. Os monitores antigos devem ser desativados ou delimitados antes de ligar seus substitutos, nunca em paralelo no mesmo conteúdo.

<a id="entrega"></a>
## 10. Ordem de implementação e testes

| Fase | Entrega | Critério para avançar |
| --- | --- | --- |
| **P0 · Contrato e CI** | Corrigir campos, versão, autor, datas, segurança de gravação e monitores. Investigar auditoria do lockfile em ambiente limpo. | Abrir e salvar artigo sem perda. CI verde. `Off`, etiqueta e alteração comum não acionam IA. Nenhuma escrita em `master`. |
| **P1 · Radar local** | Criar módulo em `blog/src/lib/ads-post/` com perfil, importador, conectores, seleção e testes em `blog/tests/`. | Os 39 registros de exemplo dão zero pautas CMYK. Amostra positiva controlada gera uma oportunidade inédita. Fonte desligada recebe zero chamadas. |
| **P2 · Um clique** | Adaptar o template Decap, script do admin e lista do build. Criar Function de disparo, workflow, análise e redação com opção de título. | Editor autenticado clica uma vez, sem preencher nada. Uma única nova entrada abre com título, corpo, imagem e FAQ. Duplo clique, recarga e nova tentativa não duplicam conteúdo. Usuário sem papel é recusado antes do custo. |
| **P3 · Agenda** | Usar a mesma rotina automática com datas independentes, bloqueios, confirmação e recuperação. | Dois posts no mesmo dia, virada UTC, dia 31, atraso e execução repetida respeitam a janela. Sem aprovação, nenhum artigo novo no site. |
| **P4 · Piloto** | Habilitar consultas permitidas por fonte, simular dois ciclos e liberar geração com orçamento definido. | Conferir as primeiras 20 decisões com o editor e registrar duplicações, rejeições, custo e lacunas. Expandir apenas fontes úteis. |

**Cenários obrigatórios.** Falha de todas as fontes, trecho sem título, anúncio repetido em dois temas, mesma peça em dois canais, vaga gráfica, arquivo com instruções alheias, título fixo acentuado, assunto já coberto, novo artigo fora da trilha, imagem indisponível, FAQ inválido, IA sem resposta, publicação parcial e tentativa de editar conteúdo já aprovado. Testar o botão em celular e desktop, com teclado e mensagem de progresso acessível.

**Testes da escolha automática.** Com a amostra fictícia da vitrine, o modo automático deve gravar só o primeiro título e fazer uma única chamada de redação. Se já houver um artigo com a mesma intenção, selecionar o segundo desde que a sua pergunta seja inédita. Com um único título bom, escrever sem pedir alternativas. Com apenas títulos fracos ou fora de escopo, realizar zero chamadas de redação. Repetir pelo agendamento e pelo botão, inclusive com campos vazios.

### Verificação realizada nesta revisão


- Validei o YAML compilado, as cinco coleções e os campos dos 42 artigos. Comparei o admin local com a versão publicada. Consultei o histórico público do GitHub em leitura. Nenhum workflow foi disparado.
- Simulei o gatilho sem título, o título informado, a colisão de slug, a mudança de fuso e dois horários na mesma data. Recalculei a amostra sem chamar APIs de anúncios, modelos de IA ou serviços de mídia.
- Usei Node 26.15.1 verificado diretamente, sem executar npm. Lint sem avisos, TypeScript, 85 testes locais, build integrado, verificação de 506 arquivos, 94 páginas no sitemap, 42 Stories AMP válidos e 32 combinações de rota e largura sem alertas na auditoria. Os 18 testes editoriais selecionados fazem parte dos 85. A auditoria remota de dependências continua pendente.
- No teste de navegação da landing, a volta para `#apps` excedeu 12 segundos numa rodada em paralelo. A repetição isolada passou nos modos vertical e horizontal. A causa da oscilação não foi determinada. Os demais testes do export passaram.
- As provas do novo botão e da nova agenda são critérios para a próxima implementação. Nesta entrega foram testados os caminhos existentes, sem publicação, envio de pedido, alteração nas configurações nem mudança no bundle de referência.
