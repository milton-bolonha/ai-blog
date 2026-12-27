# Edição CMYK

## Sumário

- [Contexto](#contexto)
- [Validação](#validação)

## Contexto

Leia [I/O Guidance](docs/guidance.md) e [a integração da escola](docs/update.md). Esta edição vende o manual Arte-Final para Designers e os kits da Escola de Artes Gráficas e Design. O cadastro público é `content/settings/business.json`. Consulte `npm run guidance -- listar` e os guias em `.agents/skills/`.

Preserve os caminhos públicos e a identidade da escola. Faça mudanças nas fontes. Mantenha o bundle de referência fora de qualquer build, teste de limpeza, alteração ou commit de saída gerada. Não traga contas, variáveis privadas ou dados de outras edições. Não faça pedidos, publicações ou operações remotas sem autorização.

## Validação

Rode `npm run lint -- --max-warnings=0`, `npm run test:local` e `npm run build` pela raiz. Use `npm run test:export` e `npm run stories:check -- --build` depois da compilação. O [README](README.md) lista requisitos e caminhos. Atualize as orientações e os resultados quando mudar um fluxo. Mantenha o sumário da documentação.
