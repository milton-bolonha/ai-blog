# Documentação da Escola de Artes Gráficas e Design

## Sumário

- [Como manter a escola](#como-manter-a-escola)
- [Histórico da integração](#histórico-da-integração)

## Como manter a escola

| Preciso de… | Onde encontrar |
| --- | --- |
| Preparar um ambiente e testar a loja | [README do projeto](../README.md) |
| Alterar uma oferta, página, imagem ou artigo | [I/O Guidance](guidance.md) |
| Conhecer o blog, editar um artigo e conferir o rascunho | [README do blog](../blog/README.md) |
| Estudar um negócio e seus concorrentes antes de criar a oferta | [Roteiro de pesquisa](guidance.md#concorrencia) e [modelo de relatório](modelo-concorrencia.md) |
| Localizar a sequência de leitura e os tutoriais | [Plano editorial](../content/plano-editorial-arte-final.md) e [ordem dos artigos](../content/trilha-arte-final.json) |
| Gerar um artigo com `npm run ads`, escolher o país e configurar a publicação automática | [Ads Post e diagnóstico das Actions](ads-post.md) |
| Levar o Ads Post para outra branch ou negócio | [Plano de transferência de 30/12](update-30-12.md) |
| Conferir a geração do AMP | [Stories e categorias](stories.md) |
| Editar os workshops, o simulador ou os certificados | [Capa dura e fechamento de PDF](workshop.md) |

Estas instruções são internas. O [blog local](http://localhost:3001/blog/) destaca o workshop de capa dura e mantém o de PDF ao lado da trilha e dos tutoriais. A pasta `docs/` não entra no diretório de publicação.

## Histórico da integração

O [plano original da CMYK](update-cmyk-historico.md) registra os objetivos. O [relatório de integração](update.md) reúne o comparativo, a validação e as decisões da escola. A cópia local do Git mantém os documentos de transferência da Ponto. Para consultar o texto integral daquela edição sem mudar de branch, use na raiz um dos comandos abaixo.

```sh
git show 950ed91:docs/update.md
git show 950ed91:docs/entrega-ponto.md
git show 950ed91:docs/integracao-ponto.md
```

Os relatórios de origem tratam de outra empresa. Para configurar a escola, use os caminhos da edição atual e o [cadastro da escola](../content/settings/business.json).
