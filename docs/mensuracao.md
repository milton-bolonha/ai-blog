# Mensuração da escola CMYK

## Sumário

- [Ativação](#ativação)
- [Consentimento](#consentimento)
- [Eventos e interpretação](#eventos-e-interpretação)
- [Origem e pedidos](#origem-e-pedidos)
- [Validação](#validação)

## Ativação

Consulte [as telas do GA4 e do Search Console](google.md) para localizar os IDs, medir diretamente, encaminhar pelo GTM ou autorizar as consultas locais.

O blog e a landing leem o mesmo cadastro em [integrations.json](../content/settings/integrations.json), grupo `googleIntegration`. Os IDs estão em branco nesta entrega. Sem um ID válido não há tag, aviso nem medição. O formulário funciona de maneira independente.

1. Para a configuração mais simples, preencha **gaID** com o ID do fluxo web do GA4 (`G-…`). Deixe **gtmID** em branco. A alternativa é configurar **gtmID** (`GTM-…`) e administrar as tags pelo contêiner. Os IDs são públicos. Nunca use um segredo de API.
2. Verifique também `NEXT_PUBLIC_GA_ID` e `NEXT_PUBLIC_GTM_ID` no ambiente de compilação. Servem como alternativas aos respectivos campos vazios ou inválidos. Um contêiner válido tem prioridade sobre GA direto, inclusive se vier do ambiente. Para desativar, esvazie os dois campos e as duas variáveis e gere outro build.
3. No GA4, revise **Fluxos de dados → Web → Medição otimizada**. Desative interações de formulário e mudanças de página por histórico. Para evitar capturas de campos, consultas, links externos e outras medições não previstas, prefira deixar a medição otimizada desativada. A aplicação envia as visualizações e os eventos manualmente.
4. Se usar GTM, configure a tag do Google com `send_page_view=false`. Encaminhe apenas os eventos da tabela abaixo por acionadores de evento personalizado e variáveis da camada de dados. Use os campos tratados `page_location` e `page_referrer` inclusive na configuração da tag. Não use a URL bruta, variáveis de formulário, captura automática de dados do usuário ou gatilhos adicionais de histórico. Revise as tags e permissões do contêiner antes da publicação.
5. Em **Definições personalizadas**, cadastre as dimensões de escopo de evento que usará no relatório. Comece por `source_path`, `article_slug`, `product_id`, `placement`, `channel`, `city_id` e `service_id`. Marque `generate_lead` como evento principal. Clique no WhatsApp é uma intenção de contato. Uma venda exige confirmação comercial.

Referências do Google sobre [visualizações manuais](https://developers.google.com/analytics/devguides/collection/ga4/views) e [camada de dados](https://developers.google.com/tag-platform/devguides/datalayer).

## Consentimento

Quando há um ID válido, o visitante pode aceitar, recusar e rever a escolha em **Preferências de medição** no rodapé. A implementação respeita GPC e Do Not Track. O código de medição funciona sem Clerk. As rotas administrativas e privadas ficam fora do fluxo de eventos. O visualizador de stories do blog é medido dentro da página, sem alterar as páginas AMP.

- `localStorage` guarda a escolha em `escola:medicao:v1`. O site carrega o script do Google somente após aceite. A recusa não aciona o Google. Uma revogação após o aceite limpa a atribuição e recarrega a página para interromper o script. Salve textos em edição antes de revogar.
- Somente com aceite, `sessionStorage` guarda a origem na própria aba por até 30 minutos desde a última atualização. Em uma entrada direta, sem referência interna, a origem começa de novo. Se o navegador bloquear o armazenamento, a persistência entre carregamentos pode se perder.
- O código próprio não grava cookies de marketing. Tags aceitas podem criar cookies próprios. Revogar interrompe o carregamento futuro e não apaga dados já recebidos pelo provedor. Cookies antigos podem ser removidos pelo navegador.

## Eventos e interpretação

| Evento | Critério |
| --- | --- |
| `page_view` | Uma vez por mudança de caminho público, inclusive páginas de SEO, sem consulta ou fragmento. Nesta métrica, `source_path` é a página vista. |
| `article_view`, `article_read` | Artigo aberto e, depois, pelo menos 10 segundos com a aba visível e 75% do corpo alcançado. É uma aproximação de leitura. |
| `article_cta_click`, `cta_click` | Clique em chamada interna de uma postagem ou de outra página. A posição pode identificar o rodapé, o topo ou os recursos de leitura. |
| `catalog_view`, `select_item`, `view_item` | Catálogo, escolha de produto e abertura de detalhe. Os dois últimos incluem `items` com `item_id` quando disponível. |
| `app_view`, `app_used` | Abertura do app e primeira interação em campo ou botão da ferramenta. Parâmetro `app_id`. |
| `story_view`, `story_complete` | Primeiro slide exibido e chegada ao fim depois de exibir todos os slides no visualizador. Parâmetro `story_slug`. |
| `workshop_view`, `workshop_start`, `workshop_complete` | Página do curso ou aula, primeira aula validada e conclusão de todas as aulas. Parâmetro `course_id` com `pdf` ou `capa-dura`. |
| `email_click`, `whatsapp_click` | Abertura de e-mail ou acionamento do envio para o WhatsApp. Não comprovam entrega. |
| `form_start`, `generate_lead` | Primeira edição no formulário de contato e confirmação HTTP bem-sucedida do POST. Bloqueio pelo honeypot e falha de envio não contam como sucesso. |

## Origem e pedidos

O campo `page_path` identifica a página da ação. Para conversões, `source_path` preserva o artigo de origem ou a página comercial que encaminhou o contato. `placement` identifica a posição da chamada mais recente. `channel` pode ser `site`, `form`, `whatsapp` ou `email`. Sem autorização para medir, permanecem apenas os dados da página e da solicitação atual no POST.

O [formulário estático](../landing-page/public/__forms.html) declara os campos para a Netlify. O [envio](../landing-page/src/lib/submit-contact.ts) usa o mesmo contrato na alternativa JSON de mesma origem. Ambos levam os dados do contato e os campos abaixo.

| Campo | Utilidade |
| --- | --- |
| `lead_id` | UUID do pedido gerado no navegador quando a API está disponível. Use-o na planilha privada para conciliar a venda. Nunca configure esse campo no GA. |
| `source_path`, `article_slug` | Caminho e artigo de origem, se identificado. |
| `product_id`, `city_id`, `service_id` | Produto escolhido e identificadores da consulta local quando aplicáveis. |
| `placement`, `channel` | Posição da chamada e canal `form`. |

Nenhum texto de mensagem, nome, e-mail, telefone, código do pedido ou parâmetro livre de URL integra a lista de parâmetros de analytics. Dados recebidos pelo formulário podem ser alterados pelo remetente. Confirme entradas válidas no destino e registre vendas apenas com comprovação. Reenvios podem gerar novos IDs. A contagem de leads do GA pode ser menor que a do atendimento por recusa, bloqueadores ou problemas de rede.

## Validação

Na raiz, execute `node --test landing-page/tests/contact.test.cjs landing-page/tests/measurement.test.cjs`. Os testes cobrem o contrato, o honeypot, erros, seleção do destino, ausência de consentimento, transição artigo → contato, filtragem de campos e deduplicação.

Depois de um build local, rode `node landing-page/tests/cmyk-measurement.cjs`. O ensaio usa Chrome no celular emulado e no desktop. Quando o export traz o componente ativo, usa a própria página. Com IDs vazios, monta o componente real em memória e simula o roteador. O teste intercepta a tag, bloqueia chamadas externas e verifica recusa, reabertura, uma única visualização, cookie simulado e revogação. Não envia formulários e não valida a configuração externa do GA ou do GTM.

Após configurar o ID e publicar, confirme no DebugView ou na prévia do GTM que cada ação gera o evento uma vez. Verifique também uma visita com recusa. Confira no primeiro pedido autorizado se a Netlify reconheceu todos os novos campos.
