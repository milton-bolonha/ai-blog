# Funil de contatos e vendas da escola

## Sumário

- [Gerar o relatório](#gerar-o-relatório)
- [Preparar os contatos](#preparar-os-contatos)
- [Registrar vendas](#registrar-vendas)
- [Ler as métricas](#ler-as-métricas)
- [Privacidade e validação](#privacidade-e-validação)

## Gerar o relatório

Na raiz do projeto, execute `npm run funil`. O comando usa os arquivos locais da pasta `.build/marketing/` e o GA4 salvo para o período, se disponível. Para selecionar um mês encerrado, use um comando como `npm run funil -- --mes 2026-11`. Aguarde pelo menos três dias depois do último dia do mês.

Abra `.build/marketing/<início>_<fim>/funil.md` ou `funil.json` na mesma pasta. Para relacionar os resultados às métricas do Search Console, use `npm run marketing`. Para buscar eventos do GA4, siga a [configuração de marketing](marketing.md) e use `npm run funil -- --sync` somente com acesso autorizado. Os CSVs são processados localmente.

## Preparar os contatos

1. No Netlify Forms, abra o formulário de contato e selecione **Verified submissions**. Baixe o CSV de envios verificados.
2. Mantenha apenas as colunas abaixo em uma cópia UTF-8 chamada `.build/marketing/contatos.csv`. O separador pode ser vírgula ou ponto e vírgula. O leitor entende campos entre aspas, inclusive com quebra de linha.
3. Confira se as linhas cobrem o período estudado. Para ligar uma venda ao contato, guarde o `lead_id` original no controle interno de pedidos.

| Coluna | Origem |
| --- | --- |
| `created_at` | Obrigatória. Data ISO da entrada do formulário. Preserve o fuso do export. |
| `lead_id` | Obrigatória. UUID v4 criado pelo formulário para cada envio. |
| `source_path` | Página de origem. A análise filtra URLs externas, caminhos de administração e parâmetros. |
| `article_slug` | Referência do artigo, usada como alternativa quando a origem estiver ausente ou inválida. |
| `product_id`, `city_id`, `service_id` | Identificadores do pedido. Só valores do cadastro da edição entram nos recortes. |
| `placement` | Posição da chamada mais recente. Use esse recorte para identificar de onde vieram pedidos e vendas, como o rodapé ou o corpo de um artigo. `direct` indica ausência de posição registrada. |

Envios antigos sem o identificador não têm ligação automática com vendas. Evite preencher esse campo com telefone, nome ou e-mail. Cada contato conta uma vez por UUID válido. Linhas contraditórias para a mesma chave ficam de fora. Os campos de campanha vêm do navegador e servem para análise. A verificação do contato continua dependendo da equipe.

## Registrar vendas

Crie `.build/marketing/vendas.csv` com este cabeçalho.

```csv
lead_id;transaction_id;status;value
```

| Campo | Como registrar |
| --- | --- |
| `lead_id` | Copie do contato verificado que originou o pedido. |
| `transaction_id` | Identificador único do pedido no controle de vendas. Use até 128 letras sem acento, números, pontos, hífens, dois-pontos ou sublinhados. |
| `status` | Contam `confirmada`, `confirmado`, `paga`, `pago`, `paid` e `confirmed`. |
| `value` | Valor total da venda em reais, por exemplo `129,90` ou `129.90`, sem separador de milhar. |

Use uma linha por venda e mantenha o estado final do pedido. Vendas pendentes não contam. A repetição da mesma transação paga com o mesmo valor e contato conta uma vez. Valores ou contatos conflitantes excluem a transação. Um cancelamento, estorno ou reembolso integral registrado com o mesmo identificador também a exclui. Para estorno parcial, informe o valor líquido revisado em uma única linha confirmada.

## Ler as métricas

O funil agrupa **os contatos recebidos no período**, conforme o fuso de São Paulo. A venda entra no período do contato mesmo quando fechada depois. Se a equipe fechar hoje um pedido de novembro, atualize o CSV e gere novembro novamente. O total representa vendas atribuídas a esses contatos e pode diferir do faturamento contábil do mês.

- **Eventos** contam ações registradas no GA4, incluindo visualizações, leituras, cliques, inícios de formulário e envios. Um clique em WhatsApp ou e-mail não comprova conversa, envio ou venda. A dimensão de origem é `source_path`.
- **Contatos** contam UUIDs únicos no arquivo de verificados. Um mesmo comprador pode preencher mais de um formulário. As contagens de envios do GA4 e contatos verificados não se somam.
- **Vendas e receita** contam transações confirmadas associadas aos contatos do período. Um contato pode originar mais de uma venda. O produto reflete o interesse no envio, que pode diferir do item comprado.
- **Produto, cidade e serviço** são recortes dos mesmos totais. Não some tabelas. Contatos sem página válida entram no total geral e nos recortes identificáveis. O valor `outra` preserva a escolha de localidade fora da lista sem mostrar texto livre.

O traço `—` e o valor JSON `null` indicam fonte ausente ou sem as colunas necessárias. Zero indica que a fonte carregada não apresentou registros elegíveis. Confira avisos de descarte, cobertura do período e configuração das tags antes de concluir que não houve conversão. A propriedade do GA4, a escola e o Search Console podem usar fusos diferentes.

## Privacidade e validação

Os identificadores individuais, nomes, mensagens, endereços de e-mail, telefones e IPs do CSV não entram nas tabelas. Restrinja o acesso aos arquivos de entrada e remova as cópias quando deixarem de ser necessárias. Cada CSV aceita até 32 MB e 100 mil linhas de dados.

A [implementação do funil](../.workspace/scripts/marketing/funnel.cjs) usa o [cadastro de cidades e serviços](../landing-page/content/cities.json) e os [eventos do site](../content/measurement/events.cjs). Os [testes locais](../blog/tests/funnel.test.cjs) verificam fontes ausentes, diferença entre eventos e contatos, filtro por fuso, linhas duplicadas, estornos, conflitos e exclusão de campos pessoais. A validação local não depende de contas de produção.
