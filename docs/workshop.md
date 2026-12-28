# Workshop de fechamento de PDF para impressão

## Sumário

1. [Acesso e programa](#programa)
2. [Participação e privacidade](#participacao)
3. [Manutenção e testes](#testes)

<a id="programa"></a>
## Acesso e programa

Abra o [workshop](http://localhost:3001/blog/workshop/) pela home do blog, pela trilha, pelos tutoriais ou pelo rodapé. A pessoa prepara um convite de livraria com frente e verso. Precisa de um editor que exporte PDF para impressão. As especificações fazem parte do exercício e devem ser confirmadas com a gráfica em trabalhos reais.

| Aula | Resultado esperado |
| --- | --- |
| 1. Pedido | Ordem de produção e documento editável para 300 convites |
| 2. Corte | Conferência de formato, sangria e área de segurança |
| 3. Foto | Resolução efetiva na medida de impressão |
| 4. Cor | Definição do responsável pela conversão e do perfil de saída |
| 5. Fontes | Revisão do texto e da incorporação dos caracteres |
| 6. PDF/X-4 | Arquivo de duas páginas na ordem combinada |
| 7. Preflight | Registro de problemas, correções e nova conferência |
| 8. Entrega | Prova aprovada, arquivo identificado e mensagem de envio |

<a id="participacao"></a>
## Participação e privacidade

O participante faz a atividade localmente, marca a confirmação e responde a uma questão. Uma resposta incorreta traz uma explicação e permite tentar de novo. A primeira aula pendente orienta o avanço. Os materiais ficam legíveis mesmo sem JavaScript. As questões e o certificado usam JavaScript.

A conclusão guarda apenas os identificadores das aulas em `escola:workshop:pdf:v1`, separados da trilha. Com armazenamento bloqueado, o progresso permanece em memória até recarregar ou sair. Apagar os dados do site apaga o progresso.

Ao concluir todas as aulas, informe o nome e escolha **Gerar certificado**. Em **Imprimir ou salvar em PDF**, use A4 horizontal. Salve antes de sair. O nome fica na memória da página e é descartado ao recarregar. O navegador insere a data local. A emissão é uma declaração de participação com exercícios autodeclarados, sem verificação externa de identidade, correção de arquivos ou registro de diploma.

<a id="testes"></a>
## Manutenção e testes

- Edite [lessons.json](../blog/src/workshop/lessons.json). Mantenha slugs únicos e estáveis, `correctIndex` entre 0 e 2, três alternativas e uma leitura publicada por aula. Mude a versão da chave de progresso apenas se o novo programa exigir refazer o percurso.
- A [página](../blog/src/pages/workshop.js) usa o cadastro da escola e o mesmo programa para HTML e dados estruturados `Course`. A canônica é `/blog/workshop/`. Cada aula tem uma âncora. As âncoras não viram páginas extras no sitemap.
- O [certificado](../blog/src/workshop/Certificate.js) usa a impressão nativa. Confira acentos e nomes longos e mantenha a prévia fora da impressão.
- Em ambiente confiável, rode a [verificação da raiz](../README.md#verificacao). O [teste de navegador](../blog/tests/workshop-cmyk.cjs) percorre as oito aulas nas duas larguras, erra e repete uma questão, recarrega o progresso e confere a emissão e o PDF em memória. Os testes dispensam impressão física e serviços externos.
