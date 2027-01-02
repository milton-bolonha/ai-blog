# Ads → Ads

## Sumário

- [Qual opção usar](#qual-opção-usar)
- [Criar pelo navegador](#criar-pelo-navegador)
- [Criar pelo terminal](#criar-pelo-terminal)
- [Como o radar orienta a oferta](#como-o-radar-orienta-a-oferta)
- [Transferir e testar](#transferir-e-testar)

## Qual opção usar

| Objetivo | Entrada | Saída |
| --- | --- | --- |
| Promover um kit, um serviço ou o manual | Ads → Ads na área privada ou `npm run ads:ads` | Criativo comercial e legenda com link do produto |
| Ensinar a partir de um artigo existente | [Imagens para redes no CRM](multicanal.md#imagens) | PNG ou sequência em ZIP feita no navegador |
| Gerar os formatos de um acervo local | `npm run multicanal:imagens` após o build | Pacotes privados em `.build/multicanal/` |
| Escrever um artigo usando anúncios como pesquisa | [Ads Post](ads-post.md) | Artigo e capa, com uso de IA conforme a configuração |

O editor de anúncios usa a oferta e as imagens da própria empresa. Nenhum dos dois modos Ads → Ads grava um post, compra mídia, envia dados para uma rede social ou solicita geração paga por IA. O comando de pesquisa externa opcional consulta a fonte configurada, que pode ter custo.

## Criar pelo navegador

1. Abra [Anúncios no CRM local](http://localhost:3000/dashboard/ads/) com o ambiente de desenvolvimento iniciado. Em produção, entre em `/login` e escolha **Anúncios** no menu da equipe. Veja a [ativação da escola](../crm/README.md). Não existe rota pública de campanhas no blog.
2. A última pesquisa abre sozinha. Clique em um termo de **Pesquisas recentes** para reabrir a coleta sem consultar a fonte. **Ver todas** mostra até 20 pesquisas distintas. As coletas antigas sem identificação de marca recebem um aviso.
3. Para uma nova busca, digite de 3 a 100 caracteres e clique em **Pesquisar**. O servidor consulta uma página do Ad Repository, com até 20 peças. O termo e o país vão para essa fonte externa. Use apenas temas comerciais. A busca respeita os controles da edição em [adsPost.json](../content/settings/adsPost.json). Notícias e métricas de desempenho ficam fora. A lista distingue resultados com todos os termos e outras referências. Uma falha da fonte preserva o histórico.
4. Clique em **Gerar meu anúncio** no cartão desejado. O editor compara as palavras da referência e da busca com os públicos e argumentos cadastrados. A sugestão é formada com os textos e materiais da marca. Quando não há relação clara, o editor informa que usou a ordem do cadastro. Confira a oferta e escolha outro público se necessário.
5. Para começar sem referência, use **Meu anúncio** ou escolha uma ficha no [Centro de Inteligência](http://localhost:3000/dashboard/inteligencia) e clique em **Ads → Ads · Criar anúncio**. Escolha um argumento, edite título, texto e chamada. Veja o destino e confira a arte em **Feed** (1080 × 1350), **Quadrado** (1080 × 1080) ou **Story** (1080 × 1920).
6. Use **Baixar PNG** e **Baixar legenda**. Alternar entre pesquisa e editor preserva as edições nesta tela. Baixe antes de mudar de público, remover a referência, gerar outra sugestão, atualizar ou sair.

### Onde as buscas são guardadas

- Na prévia, o CRM lê automaticamente as rodadas compatíveis em `.build/ads/<país>/` e mantém um histórico próprio nessa área ignorada pelo Git. Os sinais agregados do radar local são opcionais e lidos automaticamente quando disponíveis.
- Na publicação, o servidor lê e grava as pesquisas da equipe na coleção `crm_ad_searches` do banco da edição. O servidor não tem acesso aos relatórios no computador. Nenhum arquivo local é enviado automaticamente.
- A consulta nova exige uma ação e aceita até seis tentativas por minuto por equipe ou por processo local. O histórico não consome essa cota. A geração usa regras da marca e composição no dispositivo, sem chamadas pagas de IA. Uma referência não comprova vendas nem representa um anúncio ativo.
- Os relatórios em arquivo continuam disponíveis para a rotina de terminal. O painel funciona sem escolher arquivos ou executar comandos de campanha.

## Criar pelo terminal

Na raiz, com as dependências instaladas, use uma opção por vez. O modo local consulta o histórico do radar sem pedir token, modelo de IA, título nem JSON.

```sh
npm run ads:ads
npm run ads:ads -- --segmento "Gráficas"
```

O comando escolhe o segmento com maior número de referências quando o público é omitido. Cada rodada ganha uma pasta própria em `.build/ads-criativos/`. Abra `variacao-1/` ou `variacao-2/`. Cada opção reúne três PNGs e um `legenda.txt`. Esses arquivos permanecem fora do Git e da pasta publicada. O site pode ser compilado sem nunca executar esses comandos.

Para uma **nova consulta externa autorizada**, use `npm run ads:ads -- --search "impressão offset" --segmento "Gráficas"`. A seleção considera apenas as correspondências dessa busca. Quando não há evidência suficiente, uma busca externa não deve reciclar resultados de outra consulta como se fossem novos.

## Como o radar orienta a oferta

`npm run radar` produz um resumo com data, edição, mercado e contagens por segmento. Uma peça distinta com correspondência completa conta uma vez em cada público pertinente. O mesmo anúncio pode servir a mais de um público. Não some os totais para estimar o tamanho do mercado.

Os termos e as duas propostas de cada segmento ficam em `segments[].creative` no [cadastro de mercado](../content/settings/marketResearch.json). As menções dos argumentos ordenam as variações. Sem evidência, vale a ordem editorial. Por exemplo, no recorte testado para gráficas, cinco das onze referências mencionaram rapidez e três mencionaram qualidade. Isso sugere qual hipótese testar primeiro. Cliques, conversão e vendas dependem de medição da sua campanha.

O link contém `utm_source=social`, `utm_medium=paid_social`, o produto em `utm_campaign` e o argumento em `utm_content`. Use o destino da legenda no campo de URL da plataforma. Uma imagem baixada não carrega um botão clicável. Confira oferta, destino, contraste e área de corte no posicionamento escolhido antes de distribuir.

## Transferir e testar

- Leve os comandos e dependências da raiz, `.workspace/scripts/ads-criativos.cjs`, `ads-to-ads.cjs`, o radar e as fontes do [Centro](../crm/inteligencia/). `arte.ts` desenha nos dois modos. `sinais.ts` valida os agregados e ordena os textos.
- Para cada segmento do destino, preencha `terms`, `product`, `path`, `cta`, `artwork` e `variants`. Use duas propostas originais com argumentos distintos, título de até 48 caracteres, corpo de até 105 e chamada de até 25. Os argumentos disponíveis são rapidez, qualidade, experiência, personalização, suporte e garantia. Revise as alegações da oferta.
- Confira caminhos permitidos e imagens da landing em ambos os ambientes. Atualize os limites de acesso às imagens no servidor local e no CLI se mudar a convenção de arquivos. Adapte cores e fontes em `arte.ts`. Não copie histórico, perfis ou ofertas de outra empresa.
- Preserve a autenticação de `/dashboard/ads` e a recusa de `/api/inteligencia` sem sessão. Mantenha a rota fora de sitemaps, descoberta pública, ferramentas para visitantes e rastreamento. Veja o [roteiro de janeiro](update-01-2027.md#centro-de-inteligência-e-limites-de-acesso).
- Teste `npm run test:local`, `npm run test:inteligencia` e uma rodada local do CLI. Confira acesso direto, celular, desktop, edição, sinais ausentes ou de outra origem, URL e formatos. Use `npm run test:campanhas` apenas para o lote de artes dos artigos.
