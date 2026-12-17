export const graphicApps = [
  { slug: 'imposicao', name: 'Imposição', description: 'Distribua peças na folha e ajuste formatos, frações, sangria e aproveitamento.', number: '01' },
  { slug: 'op', name: 'Ordem de Produção', description: 'Preencha as especificações do trabalho e explore seu fluxo de produção.', number: '02' },
  { slug: 'modelagem', name: 'Modelagem', description: 'Visualize corte, sangria e área segura da peça. Exporte o modelo em JSON.', number: '03' },
  { slug: 'preflight', name: 'Preflight', description: 'Explore o protótipo de diagnóstico de arquivos, com resultados simulados.', number: '04' },
  { slug: 'livro', name: 'Lombada e dimensões de livro', description: 'Calcule as medidas da capa e da lombada e exporte as especificações em PDF.', number: '05' },
] as const;

export type GraphicAppSlug = typeof graphicApps[number]['slug'];
