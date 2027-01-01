# Blog da Escola de Artes Gráficas e Design

## Sumário

- [Pesquisa e pautas](#pesquisa-e-pautas)
- [Revisão editorial](#revisão-editorial)
- [Orientações do Next.js](#this-is-not-the-nextjs-you-know)

## Pesquisa e pautas

Siga o [AGENTS da raiz](../AGENTS.md) e execute os comandos a partir da raiz do projeto. Em um novo negócio, consulte o [roteiro de concorrência](../docs/guidance.md#concorrencia) e use o [modelo de relatório](../docs/modelo-concorrencia.md). Se já existir um relatório para a oferta e o mercado, confira a data e atualize apenas as evidências necessárias.

- Para descobrir dúvidas e ofertas, use `npm run ads -- --search "termo do cliente" --sem-ia` com a pesquisa autorizada. Leia `matches`, `other` e `skipped`. O filtro da escola pode recusar anúncios úteis a outra edição.
- Para cada pauta, indique a dúvida do leitor, a fonte, a intenção de busca, uma demonstração própria e o próximo passo. Procure primeiro um artigo que já responda à pergunta. Prefira atualizar esse texto quando a intenção coincidir.
- Para comparar títulos ou redigir, siga a [tabela de comandos](README.md#pesquisa). Use IA com custo somente quando autorizada. O gerador envia trechos das peças para comparar pautas. Não acrescente dados de clientes, credenciais ou relatórios completos à chamada. Escreva exemplos próprios e confirme cada promessa da empresa.

## Revisão editorial

Siga o [fluxo de edição](README.md#edicao). Preserve os slugs publicados, a cobertura das categorias, os links da trilha e as origens dos Stories. Revise exemplos, imagens, metadados e destinos comerciais. Só associe um app, workshop ou produto que ajude o leitor naquela tarefa. Confira o rascunho e a saída pública separadamente. Não ative publicação, agenda ou integração remota por ter concluído a pesquisa.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
