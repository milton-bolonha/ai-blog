# Workshops de arte-final e encadernação

## Sumário

1. [Acesso e programas](#programa)
2. [Capa dura e simulador](#capa-dura)
3. [Fechamento de PDF](#pdf)
4. [Participação e privacidade](#participacao)
5. [Manutenção e testes](#testes)

<a id="programa"></a>
## Acesso e programas

Abra a [home do blog](http://localhost:3001/blog/). A chamada ilustrada de capa dura aparece antes do primeiro grupo de artigos. O workshop de PDF fica ao lado da trilha e dos tutoriais. As páginas da trilha e dos tutoriais e o rodapé também dão acesso aos dois cursos. Cada um tem oito aulas e um certificado próprio. É possível começar por qualquer um deles.

<a id="capa-dura"></a>
## Capa dura e simulador

Em [Capa dura, do gabarito ao livro pronto](http://localhost:3001/blog/workshop/capa-dura/), o participante prepara o livro de receitas **Caderno de família**. Use papel, papelão, régua e um editor de arte-final com exportação em PDF. As medidas são exemplos de duas encomendas. Em trabalhos reais, peça o gabarito da encadernadora.

| Aula | Resultado esperado |
| --- | --- |
| 1. Ordem de produção | Pedido e desenho das peças, distinguindo a altura do miolo da altura das placas |
| 2. Lombada | Registro das medições e da largura aprovada |
| 3. Guardas | Modelo dobrado e comparação com a reserva de cola da brochura |
| 4. Revestimento | Gabarito com guias, áreas de dobra e conteúdo visível |
| 5. Fio | Dois planos de corte com o sentido da fibra identificado |
| 6. PDF | Arte para imprimir e cópia cotada para conferência |
| 7. Montagem | Ensaio das quinas e avaliação da cobertura do papelão |
| 8. Aprovação | Parecer sobre o boneco e pendências antes da tiragem |

Abra a [aula 4](http://localhost:3001/blog/workshop/capa-dura/#gabarito-e-viradas) para comparar as fichas. As placas medem 160 × 236 mm e a lombada aprovada mede 20 mm em ambos os casos. O simulador soma as duas placas, as duas charneiras e a lombada. Depois acrescenta a virada em cada borda e, quando solicitada, a sangria externa. As guias partem da borda do arquivo completo.

| Ficha | Cada charneira | Virada por lado | Sangria extra por lado | Sem viradas | Com viradas | Arquivo final |
| --- | --- | --- | --- | --- | --- | --- |
| A | 11 mm | 18 mm | 0 mm | 362 × 236 mm | 398 × 272 mm | 398 × 272 mm |
| B | 5 mm | 20 mm | 3 mm | 350 × 236 mm | 390 × 276 mm | 396 × 282 mm |

**Usar ficha B** carrega o segundo conjunto. **Restaurar exemplo** repõe a ficha A. O desenho mostra as larguras das faixas. Use os números das guias para montar o arquivo no editor. O simulador não envia medidas nem gera um arquivo de impressão.

<a id="pdf"></a>
## Fechamento de PDF

Em [Fechamento de PDF para impressão](http://localhost:3001/blog/workshop/), a pessoa prepara um convite de livraria com frente e verso. Precisa de um editor que exporte PDF para impressão. As especificações fazem parte do exercício e devem ser confirmadas com a gráfica em trabalhos reais.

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

A conclusão guarda apenas os identificadores das aulas em `escola:workshop:pdf:v1` ou `escola:workshop:capa-dura:v1`, separados da trilha. Com armazenamento bloqueado, o progresso permanece em memória até recarregar ou sair. Apagar os dados do site apaga o progresso.

Ao concluir todas as aulas, informe o nome e escolha **Gerar certificado**. Em **Imprimir ou salvar em PDF**, use A4 horizontal. Salve antes de sair. O nome fica na memória da página e é descartado ao recarregar. O navegador insere a data local. A emissão é uma declaração de participação com exercícios autodeclarados, sem verificação externa de identidade, correção de arquivos ou registro de diploma.

<a id="testes"></a>
## Manutenção e testes

- Edite [as aulas de PDF](../blog/src/workshop/lessons.json) ou [as de capa dura](../blog/src/workshop/capa-dura.json). Mantenha slugs únicos e estáveis, `correctIndex` entre 0 e 2, três alternativas e uma leitura publicada por aula. Mude a versão da chave de progresso apenas se o novo programa exigir refazer o percurso.
- A [página comum](../blog/src/workshop/Workshop.js) recebe o curso e suas aulas. Cada curso tem URL canônica própria, marcação `Course`, uma âncora por aula, entrada nos dois sitemaps e no `llms.txt`. A [ficha do workshop de capa dura](../blog/src/workshop/cover.json) fornece o título da chamada da home e da imagem social de 1200 × 630 px.
- A [rota de capa dura](../blog/src/pages/workshop/capa-dura.js) associa o simulador à aula `gabarito-e-viradas`. Ao mudar as medidas de exemplo, ajuste [os cálculos](../blog/src/workshop/cover-template.cjs), o conteúdo e os testes juntos.
- O [certificado](../blog/src/workshop/Certificate.js) usa a impressão nativa. Confira acentos e nomes longos e mantenha a prévia fora da impressão.
- Em ambiente confiável, rode a [verificação da raiz](../README.md#verificacao). O [teste de navegador](../blog/tests/workshop-cmyk.cjs) alterna a ordem dos cursos em 390 e 1440 px, percorre as 16 aulas, testa o simulador, erra e repete uma questão, recarrega o progresso e confere os dois PDFs em memória. Os testes dispensam impressão física e serviços externos.
