# Documentação da Escola de Artes Gráficas e Design

## Sumário

- [Como manter a escola](#como-manter-a-escola)
- [Histórico da integração](#histórico-da-integração)

## Como manter a escola

| Preciso de… | Onde encontrar |
| --- | --- |
| Preparar um ambiente e testar a loja | [README do projeto](../README.md) |
| Alterar uma oferta, página, imagem ou artigo | [I/O Guidance](guidance.md) |
| Localizar a sequência de leitura e os tutoriais | [Plano editorial](../content/plano-editorial-arte-final.md) e [ordem dos artigos](../content/trilha-arte-final.json) |
| Conferir a geração do AMP | [Stories e categorias](stories.md) |
| Editar as aulas, os exercícios ou o certificado | [Workshop de PDF](workshop.md) |

Estas instruções são internas. A página pública do [workshop local](http://localhost:3001/blog/workshop/) fica no blog, ao lado da trilha e dos tutoriais. A pasta `docs/` não entra no diretório de publicação.

## Histórico da integração

O [plano original da CMYK](update-cmyk-historico.md) registra os objetivos. O [relatório de integração](update.md) reúne o comparativo, a validação e as decisões da escola. A cópia local do Git mantém os documentos de transferência da Ponto. Para consultar o texto integral daquela edição sem mudar de branch, use na raiz um dos comandos abaixo.

```sh
git show 950ed91:docs/update.md
git show 950ed91:docs/entrega-ponto.md
git show 950ed91:docs/integracao-ponto.md
```

Os relatórios de origem tratam de outra empresa. Para configurar a escola, use os caminhos da edição atual e o [cadastro da escola](../content/settings/business.json).
