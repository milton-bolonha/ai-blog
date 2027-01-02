# Blog da Escola de Artes Gráficas e Design

## Sumário

- [Pesquisa e pautas](#pesquisa-e-pautas)
- [Revisão por oportunidades de busca](#revisão-por-oportunidades-de-busca)
- [Revisão editorial](#revisão-editorial)
- [Divulgação do artigo](#divulgação-do-artigo)
- [Passagem para a Ponto e o Boiler](#passagem-para-a-ponto-e-o-boiler)
- [Orientações do Next.js](#this-is-not-the-nextjs-you-know)

## Pesquisa e pautas

Para pautas de equipamento, confira o modelo exato, a ficha do fabricante e a oferta do vendedor em separado. Compare por tarefa e sinalize campos sem evidência. Reserve “não” para ausência comprovada. Em cada segmento, investigue também compradores e parceiros. Exemplo para esta edição é oferecer à gráfica um exercício com o kit para treinar a pré-impressão.

Siga o [AGENTS da raiz](../AGENTS.md) e execute os comandos a partir da raiz do projeto. Em um novo negócio, consulte o [roteiro de concorrência](../docs/guidance.md#concorrencia) e use o [modelo de relatório](../docs/modelo-concorrencia.md). Se já existir um relatório para a oferta e o mercado, confira a data e atualize apenas as evidências necessárias.

- Para descobrir dúvidas e ofertas, use `npm run ads:post -- --search "termo do cliente" --sem-ia` com a pesquisa autorizada. Leia `matches`, `other` e `skipped`. O filtro da escola pode recusar anúncios úteis a outra edição.
- Para cada pauta, indique a dúvida do leitor, a fonte, a intenção de busca, uma demonstração própria e o próximo passo. Procure primeiro um artigo que já responda à pergunta. Prefira atualizar esse texto quando a intenção coincidir.
- Para comparar títulos ou redigir, siga a [tabela de comandos](README.md#pesquisa). Use IA com custo somente quando autorizada. O gerador envia trechos das peças para comparar pautas. Não acrescente dados de clientes, credenciais ou relatórios completos à chamada. Escreva exemplos próprios e confirme cada promessa da empresa.

## Revisão por oportunidades de busca

1. Rode `npm run marketing` na raiz. Para detalhar uma oportunidade, compare `npm run seo`, `npm run radar` e `npm run funil` conforme o [guia de marketing](../docs/marketing.md). Registre mês, dados disponíveis e o que ainda falta medir. `--sync` requer leitura autorizada das respectivas contas. O material local não demonstra volume de busca.
2. Compare a consulta com título, abertura, exemplos, respostas, categoria, trilha e oferta do artigo. Quando URLs disputam a mesma intenção, revise a página mais útil e as ligações entre elas. Se o texto já gera vendas confirmadas, preserve a oferta e os links durante o teste.
3. Para uma pauta identificada como **criar**, confira o termo e o acervo antes de usar `npm run seo -- --gerar ID`. A redação com IA exige autorização de custo. Assim como em `npm run ads:post`, a geração local validada inclui o artigo e a capa no acervo com `reviewed: false`, sem exigir aprovação manual. Para salvar apenas a versão privada, acrescente `--rascunho`. Mantenha fontes brutas e registros de execução em `.build/`.
4. Se o pedido for de proposta, descreva uma mudança por hipótese, a URL e a métrica de sucesso. Sem dados do Google, explicite que a recomendação se baseia em conteúdo e evidências disponíveis. Não invente impressões, posição ou taxa de conversão.

## Revisão editorial

Siga o [fluxo de edição](README.md#edicao). Preserve os slugs publicados, a cobertura das categorias, os links da trilha e as origens dos Stories. Revise exemplos, imagens, metadados e destinos comerciais. Só associe um app, workshop ou produto que ajude o leitor naquela tarefa. Confira o rascunho e a saída pública separadamente. Não ative publicação, agenda ou integração remota por ter concluído a pesquisa.

Confira o artigo uma única vez no `llms.txt` público, com título e descrição úteis, depois da publicação prevista. Na trilha e nos tutoriais, a consulta WebMCP `localizar_leitura` segue os critérios da página. Um artigo fora da trilha pode aparecer em **Outras leituras** no diretório público, mas não participa da sequência até a equipe incluí-lo em `content/trilha-arte-final.json`.

## Divulgação do artigo

Use `storyHighlights` com os subtítulos exatos e uma explicação que faça sentido fora do artigo. Teste o formato vertical e o quadrado com o maior título. Mantenha o lote de campanhas fora de `npm run build`, da Netlify e da CI. Para uma leitura específica, use `npm run multicanal:imagens -- SLUG` na raiz com o export atualizado. Para o acervo inteiro, rode `npm run multicanal:imagens` e depois `npm run test:campanhas`. O teste valida o manifesto, todos os ZIPs, legendas e PNGs. Confira carrossel, quadrado, Story e resumo. Os arquivos de `.build/multicanal/` ficam fora do export público.

Para campanhas diretas, use [Ads → Ads](../docs/ads-ads.md), `npm run ads:ads` ou o editor privado `/dashboard/ads`. Mantenha esse fluxo fora da geração de artigos e da publicação automática.

A equipe cria artes no CRM em [Imagens para redes](http://localhost:3000/dashboard/redes) ou em `/dashboard/redes/<slug>`. Teste PNG, sequência em ZIP, cópia da legenda com link e compartilhamento opcional pelo aparelho. Preserve o download mesmo sem suporte nativo. No blog, mantenha o compartilhamento de links, os Stories e a compatibilidade do AMP. Deixe o editor e os atalhos do CRM fora dos artigos, do leitor de Stories e do `llms.txt`. Não crie `/blog/ads`.

Ao preparar material de campanha para uma leitura pública, rode `npm run multicanal -- SLUG` e abra `.build/multicanal/SLUG/`. Confira `newsletter.html`, `newsletter.txt` e `canais.md`. O [guia multicanal](../docs/multicanal.md) explica como usar `canais.json` para integrar uma ferramenta de edição.

- Revise assunto, prévia, abertura, destaques, pergunta respondida e chamada. A newsletter deve ajudar o leitor a resolver uma etapa e convidá-lo para o artigo completo.
- Adapte a mensagem a LinkedIn, Instagram, WhatsApp, Facebook, YouTube Shorts e Pinterest. Confira links, hashtags e direitos das imagens. Use as artes para o carrossel e reserve tempo para a gravação ou montagem dos vídeos.
- Não envie e-mails, acione redes sociais nem importe contatos por consequência da geração. Em uma avaliação posterior, relate separadamente visitas, pedidos recebidos e vendas conforme [mensuração](../docs/mensuracao.md) e [funil](../docs/funil.md).

## Passagem para a Ponto e o Boiler

Registre também as entregas editoriais no [diário da edição](../docs/update-02-01.md#registro), seguindo o [AGENTS da raiz](../AGENTS.md#registro-de-mudanças). Use um registro por entrega, inclusive para lotes. Confira `npm run updates` antes de transferir e registre o aceite no destino. Preserve o texto dos rascunhos e os relatórios nas áreas privadas.

Siga o [roteiro de transferência](../docs/guidance.md#transferencia) primeiro na Ponto e depois no Boiler. Em cada edição, compare os termos de busca do negócio com os artigos existentes. O [Ads Post](../docs/ads-post.md) e o [radar](../docs/radar.md) ajudam a propor assuntos. A equipe pode usar o **Centro de Inteligência** privado para escolher a dúvida do segmento e a demonstração. No blog, publique apenas as informações verificadas que ajudam o leitor. Mantenha estratégia comercial, lista de empresas pesquisadas, mensagens de prospecção e origens privadas fora de artigos, Stories, legendas e dados estruturados.

Reconfigure logotipo, tipografia, cores, endereço nas artes, links comerciais, categorias, trilha e oficinas. Leve o compositor, o leitor de dados dos Stories, o índice público de títulos e slugs em `/blog/amp/indice-social.json`, a tela privada `crm/inteligencia/Redes.tsx` e os comandos separados de geração e validação do lote. Teste o download no CRM sem lote prévio. Confira um artigo público do próprio destino e verifique se itens privados e futuros ficaram de fora.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
