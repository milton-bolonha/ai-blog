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
| Ensinar a partir de um artigo existente | **Imagens para redes** no artigo ou Story | PNG ou sequência em ZIP feita no navegador |
| Gerar os formatos de um acervo local | `npm run multicanal:imagens` após o build | Pacotes privados em `.build/multicanal/` |
| Escrever um artigo usando anúncios como pesquisa | [Ads Post](ads-post.md) | Artigo e capa, com uso de IA conforme a configuração |

O editor de anúncios usa a oferta e as imagens da própria empresa. Nenhum dos dois modos Ads → Ads grava um post, compra mídia, envia dados para uma rede social ou solicita geração paga por IA. O comando de pesquisa externa opcional consulta a fonte configurada, que pode ter custo.

## Criar pelo navegador

1. Na CMYK, execute `npm run crm:inteligencia` na raiz. Abra o segundo link completo impresso no terminal. Ele leva a `/dashboard/ads` em uma porta temporária de `127.0.0.1`. A chave some do endereço depois do acesso. Evite compartilhar a URL inicial. Ctrl+C encerra o servidor.
2. Outra entrada fica em **Centro de Inteligência → Segmentos**. Escolha uma ficha e clique em **Ads → Ads · Criar anúncio**. Em um CRM já integrado a rota usa a sessão da equipe.
3. Escolha um dos seis públicos e o argumento A ou B. Ajuste título, texto e chamada. Veja o destino do produto e confira a arte em **Feed** (1080 × 1350), **Quadrado** (1080 × 1080) ou **Story** (1080 × 1920).
4. Use **Baixar PNG** e **Baixar legenda**. O dispositivo faz a composição a pedido. Trocar o público, trocar a pesquisa ou sair da página descarta as alterações. Para preservar uma versão, baixe os dois arquivos antes de mudar.
5. A versão local lê os sinais do radar ao abrir. Se fizer uma pesquisa com a página aberta, recarregue ou selecione o arquivo atualizado em **Radar**. No CRM de outro ambiente, abra **Usar pesquisa do radar** e selecione `.build/radar/BR/sinais.json` do mesmo negócio. O navegador valida domínio, país e segmentos e trabalha em memória. Nunca use o relatório bruto.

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
