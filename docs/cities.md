# Cidades e serviços da escola

## Sumário

- [Consulta por destino](#consulta-por-destino)
- [Edição no Decap](#edição-no-decap)
- [Indexação](#indexação)
- [Verificação](#verificação)

## Consulta por destino

Em `/cities/`, escolha uma cidade ou região e o assunto da consulta. Também é possível começar por **Serviços → Consultar serviços na sua cidade**. O cadastro inicial oferece sete assuntos em cada um dos 28 destinos. A escola confirma as condições antes de qualquer pedido.

| Serviço | Assunto no contato |
| --- | --- |
| Envio do livro impresso | Arte-Final para Designers |
| Kit Completo | Kit Completo |
| Kit Premium | Kit Premium |
| Kits para equipes, treinamento, consultoria ou protocolos técnicos | Empresarial |

Em `/cities/ribeirao-preto/?servico=consultoria`, por exemplo, a opção **Consultoria de produção gráfica** abre o formulário com **Empresarial** selecionado e uma mensagem editável que identifica a cidade e o serviço específico. O atalho de e-mail inclui esses dados no assunto e na mensagem. Nenhum desses atalhos envia um pedido automaticamente.

Para um destino fora do cadastro, selecione **Outra cidade ou região**. Informe apenas a localidade. A consulta transporta esse texto pela URL até o formulário, portanto deixe dados pessoais para os campos de contato.

## Edição no Decap

Abra **Settings → Cidades e serviços da escola**. O Decap edita [landing-page/content/cities.json](../landing-page/content/cities.json). O mesmo arquivo abastece o site e o sitemap.

1. Em **Serviços para consulta**, cadastre o identificador, o nome, a descrição e o assunto correspondente. O seletor oferece o manual e os planos cadastrados. Para um serviço novo, salve, aguarde a compilação e recarregue o editor antes de restringi-lo por destino.
2. Em **Cidades e regiões**, use um identificador único com letras minúsculas sem acentos, números e hífens. Preserve os identificadores publicados, inclusive `saopaulo`, `poa` e `cali`. O valor `outra` é reservado.
3. Deixe **Restringir serviços nesta cidade** vazio para incluir todos os assuntos, inclusive novos. Para mostrar somente alguns, selecione os desejados. Antes de excluir um serviço, retire suas referências dos destinos.
4. Preencha **Informação local verificada** quando houver condições específicas confirmadas. O texto fica visível na página. Revise os dados com a equipe antes de publicar.

## Indexação

O diretório `/cities/` entra no sitemap. Cada destino tem uma URL própria em `/cities/<id>/`. A seleção de serviço usa `?servico=<id>` sem criar páginas indexáveis adicionais. Links antigos com `?cidade=Ribeirão%20Preto` continuam preenchendo o destino e `/cities/<id>/design-arte-finalista/` redireciona para a página correspondente.

Os destinos genéricos começam com `noindex, follow`. Ative **Incluir página da cidade no sitemap e permitir indexação** somente se houver informação local útil e confirmada. A [regra compartilhada](../landing-page/src/lib/city-directory.cjs) exige a aprovação e descarta texto em branco ou repetido após normalização e remoção do nome do destino. A revisão editorial continua necessária para confirmar a veracidade e a utilidade do conteúdo. A lista de cidades, por si só, não comprova presença física, entrega garantida ou atendimento presencial.

## Verificação

- `npm run test:local` valida o arquivo gerado do Decap, os vínculos entre destinos e ofertas, os parâmetros de contato e os critérios de indexação. Para conferir apenas essa parte, use `node --test landing-page/tests/city-services.test.cjs` na raiz.
- Após `npm run build`, use `npm run test:export` para verificar os destinos, os endereços antigos, os links dos cartões e o sitemap. O teste de compra percorre a consulta em 390 e 1440 px e compara o e-mail com a mensagem do formulário sem enviar pedidos reais.
