# Google Analytics e Search Console da escola

## Sumário

- [Qual dado vai aonde](#qual-dado-vai-aonde)
- [1. Coletar no GA4](#1-coletar-no-ga4)
- [2. Verificar o Search Console](#2-verificar-o-search-console)
- [3. Autorizar relatórios locais](#3-autorizar-relatórios-locais)
- [4. Sincronizar e interpretar](#4-sincronizar-e-interpretar)
- [Alternativa com Tag Manager](#alternativa-com-tag-manager)
- [Diagnóstico](#diagnóstico)

## Qual dado vai aonde

Para ver os primeiros eventos no Google Analytics basta a primeira etapa, a publicação da versão configurada e uma visita com consentimento. A segunda etapa mede a presença na pesquisa orgânica. As etapas 3 e 4 servem para trazer os dados para as ferramentas do projeto.

| Dado | Onde encontrar | Onde usar |
| --- | --- | --- |
| `G-…` | GA4, fluxo de dados Web | Decap em **Analytics ID** ou `googleIntegration.gaID` no [JSON de integrações](../content/settings/integrations.json). Mesmo registro para landing, blog e páginas de SEO. |
| `GTM-…`, opcional | [Tag Manager](https://tagmanager.google.com/), cabeçalho do contêiner Web | **Google Tag Manager** ou `googleIntegration.gtmID`. Só se for administrar as tags pelo GTM. O destino `G-…` é configurado dentro dele. |
| Verificação do Search Console | Assistente de verificação da propriedade | Registro TXT no provedor de DNS autoritativo. Se escolheu outro método para prefixo, siga o assistente. |
| `GA4_PROPERTY_ID` | GA4, **Detalhes da propriedade**, somente dígitos | `blog/.env.local` ou variável da sessão para `funil -- --sync`. É diferente do número do fluxo. |
| `GSC_SITE` | Nome exato da propriedade no Search Console | Opcional em `blog/.env.local` ou no terminal. O padrão já corresponde ao prefixo HTTPS desta edição. |
| Cliente OAuth Google | Google Cloud, **Google Auth Platform → Clientes** | Somente na ferramenta do Google usada para autorizar a leitura. |
| `GOOGLE_ACCESS_TOKEN` | Resultado da autorização Google | Somente na sessão do terminal durante `--sync`. Não persista nem compartilhe. |
| OAuth GitHub do Decap | GitHub, **Developer settings → OAuth Apps** | Provedor GitHub na Netlify. Procedimento separado no [guia do Decap](decap.md). |

Não é necessário cadastrar chaves privadas do Google na Netlify. Se preferir gerir os IDs públicos no ambiente de **build**, use `NEXT_PUBLIC_GA_ID` ou `NEXT_PUBLIC_GTM_ID` como alternativa ao respectivo campo. Confira o contexto de produção e o histórico de injeção de snippets do site. Um GTM válido, inclusive no ambiente, ganha prioridade. Evite duplicar o script em componentes, plugins ou no painel de hospedagem.

## 1. Coletar no GA4

1. Entre em [Google Analytics](https://analytics.google.com/). Selecione a conta da escola e a propriedade que já usa para `arte.instituto.app`. Se não existir, crie uma propriedade GA4, confirme o fuso, a moeda e crie um fluxo **Web** para `https://arte.instituto.app`. Use um fluxo para os dois aplicativos que compartilham o domínio.
2. Em **Administrador → Coleta e modificação de dados → Fluxos de dados → Web**, abra o fluxo e copie o [ID de medição](https://support.google.com/analytics/answer/12270356?hl=pt-BR). Em **Medição otimizada**, prefira desativar a coleta automática. Em especial, evite eventos de formulário e histórico em duplicidade. Consulte [o que cada evento mede](mensuracao.md#eventos-e-interpretação).
3. No editor `/blog/admin/`, abra **Settings → Third-Party Integrations → Google → Analytics ID**. Cole apenas o valor `G-…`. Deixe **Google Tag Manager** vazio para a integração direta. Com o Decap ainda fora do ar, edite o mesmo campo no JSON. Preserve o restante do arquivo. Salvar pelo Decap pode gravar na branch configurada.
4. Antes do primeiro teste, em **Administrador → Exibição de dados → Definições personalizadas → Criar dimensão personalizada**, escolha um nome como **Origem do atendimento**, escopo **Evento** e parâmetro exato `source_path`. Salve. A consulta do funil usa `customEvent:source_path`. Registre também os parâmetros que pretende analisar, por exemplo `placement`, `article_slug`, `channel`, `product_id`, `city_id` e `service_id`. Não envie dados pessoais ou `lead_id` ao Google. Preveja [24 a 48 horas para disponibilização](https://support.google.com/analytics/answer/14239696?hl=pt-BR) e considere os dados a partir do cadastro.
5. Gere o build e publique pelo seu fluxo habitual. Abra uma janela limpa, aceite a medição, entre num artigo, leia por pelo menos 10 segundos, role até 75% do texto e clique em uma chamada para o catálogo. Acompanhe [Relatórios → Tempo real](https://support.google.com/analytics/answer/9271392?hl=pt-BR). Espere `page_view`, `article_view`, `article_read`, `article_cta_click` e `catalog_view` conforme o percurso. Verifique uma visita com recusa em outra janela. O carregamento é condicionado à permissão e às preferências de privacidade.
6. Em **Administrador → Exibição de dados → Eventos**, marque a estrela de `generate_lead` quando aparecer, ou [cadastre o evento principal](https://support.google.com/analytics/answer/9267568?hl=pt-BR) com esse nome. O site o emite após resposta de sucesso do formulário. `whatsapp_click` e `email_click` indicam intenção. Confirme vendas no atendimento. Não faça pedidos de teste em produção sem autorização.

## 2. Verificar o Search Console

1. Entre no [Search Console](https://search.google.com/search-console/) e confira o seletor de propriedades. Reutilize a propriedade já verificada. Se precisar criar, **Adicionar propriedade → Prefixo do URL** com `https://arte.instituto.app/` delimita a escola exatamente como o leitor local espera. **Domínio** com `arte.instituto.app` abrange protocolos e subdomínios. Confira a [diferença entre propriedades](https://support.google.com/webmasters/answer/34592?hl=pt-BR).
2. Para [verificar por DNS](https://support.google.com/webmasters/answer/9008080?hl=pt-BR), copie o TXT fornecido, crie um registro adicional no painel que controla a zona, aguarde a propagação e clique em **Verificar**. Para o subdomínio na zona `instituto.app` o nome costuma ser `arte`. Confira o nome final antes de salvar. Mantenha o registro. Não substitua registros de e-mail ou outros TXT existentes.
3. Em [Indexação → Sitemaps](https://support.google.com/webmasters/answer/7451001?hl=pt-BR), envie [sitemap.xml da landing](https://arte.instituto.app/sitemap.xml) e [blog/sitemaps.xml do blog](https://arte.instituto.app/blog/sitemaps.xml). Se o campo já exibir o prefixo, informe só a parte que falta. Inspecione a home, um artigo e o catálogo. Confira o canônico escolhido e a data da leitura.
4. Opcionalmente, no GA4 vá a **Administrador → Vinculações de produtos → Search Console**. Escolha a propriedade verificada e o mesmo fluxo web. [A vinculação](https://support.google.com/analytics/answer/10737381?hl=pt-BR) requer editor na propriedade do GA e proprietário verificado no Search Console. A autorização dos comandos locais é independente.

## 3. Autorizar relatórios locais

Faça isto só quando quiser consultar o Google pela linha de comando. Você pode começar apenas com o Search Console.

1. No GA4, abra **Administrador → Propriedade → Detalhes da propriedade** e copie o [ID numérico da propriedade](https://developers.google.com/analytics/devguides/reporting/data/v1/property-id). Acrescente ao arquivo local existente `blog/.env.local` somente as linhas necessárias. Substitua o número de exemplo. O terminal tem precedência. Para o prefixo HTTPS padrão, omita `GSC_SITE`.

```dotenv
GA4_PROPERTY_ID=123456789
# Somente se você verificou a propriedade do tipo Domínio correspondente
# GSC_SITE=sc-domain:arte.instituto.app
```

Se a propriedade verificada for o domínio pai, use `sc-domain:instituto.app`. O leitor filtra a origem exata da escola. Na edição seguinte, confira `siteUrl` em [business.json](../content/settings/business.json). O ID do GA4 deve corresponder à mesma edição. Evite cruzar propriedades que compartilham caminhos.

2. No [Google Cloud](https://console.cloud.google.com/), selecione ou crie o projeto administrativo. Em **APIs e serviços → Biblioteca**, ative **Google Search Console API** e **Google Analytics Data API**, conforme o relatório desejado. Conceda leitura das respectivas propriedades à conta que fará a consulta. Acesso ao Cloud sozinho não dá acesso aos relatórios.
3. Em **Google Auth Platform**, configure a [tela de consentimento](https://developers.google.com/workspace/guides/configure-oauth-consent), nome, contato e público. Se o aplicativo for externo em teste, inclua seu e-mail nos usuários de teste. Em **Acesso a dados**, selecione apenas os escopos de leitura necessários.
4. Em **Clientes → Criar cliente → Aplicativo da Web**, cadastre como URI de redirecionamento autorizada `https://developers.google.com/oauthplayground`, exatamente sem barra final. Guarde o ID e o segredo do cliente fora do repositório.
5. Abra o [OAuth 2.0 Playground do Google](https://developers.google.com/oauthplayground/). Na engrenagem ative **Use your own OAuth credentials** e informe esse cliente. Use o fluxo de servidor e acesso **Online** para uma consulta pontual. Em **Step 1**, escolha os escopos abaixo conforme a necessidade. Se usar o campo manual, separe-os por espaço.

| Relatório | Escopo |
| --- | --- |
| [Pesquisa](https://developers.google.com/webmaster-tools/v1/how-tos/authorizing) | `https://www.googleapis.com/auth/webmasters.readonly` |
| [Funil GA4](https://developers.google.com/analytics/devguides/reporting/data/v1/rest/v1beta/properties/runReport) | `https://www.googleapis.com/auth/analytics.readonly` |

6. Clique **Authorize APIs**, selecione a conta autorizada e aceite. Em **Step 2 → Exchange authorization code for tokens**, copie somente **Access token**, sem `Bearer`. Não copie o código de autorização, o segredo ou o token de renovação para o site. Não compartilhe links do Playground com credenciais.

## 4. Sincronizar e interpretar

Na raiz, abra o **PowerShell 7**. Quem usa o Prompt de Comando pode entrar nele com `pwsh` se instalado. O exemplo oculta o token e o descarta ao finalizar. Se autorizou apenas uma API, troque o comando central por `npm run seo -- --sync` ou `npm run funil -- --sync`.

```powershell
$env:GOOGLE_ACCESS_TOKEN = Read-Host "Access token temporário" -MaskInput
try {
  npm run marketing -- --sync
} finally {
  Remove-Item Env:GOOGLE_ACCESS_TOKEN -ErrorAction SilentlyContinue
}
```

- `npm run marketing` reabre o período local. `npm run seo` também verifica links do acervo, metadados e temas, mesmo antes da primeira coleta. `npm run radar` processa as pesquisas de anúncios já feitas. As leituras sem `--sync` não chamam o Google.
- Compare impressões, cliques, CTR e posição no [relatório de oportunidades](marketing.md). A API de busca pode omitir termos. Não some as linhas de consultas para substituir os totais das páginas. `npm run marketing -- --sync --mes 2026-11` seleciona um mês específico. Escolha um mês encerrado há pelo menos três dias. Reabra com o mesmo `--mes`.
- A saída fica em `.build/marketing/`. O [funil](funil.md) agrupa eventos por origem e cruza os arquivos privados de atendimento e vendas. Nenhuma conversão comprovada é inferida do simples clique. Os resultados podem diferir entre ferramentas devido a fuso, consentimento, bloqueios e cobertura.
- Para repetir após a expiração do token, renove a autorização no Google. Nunca envie o valor em um print, relatório ou mensagem.

## Alternativa com Tag Manager

Use esta modalidade se já mantém um contêiner ou precisa administrar outras tags por lá. Apenas inserir `GTM-…` instala o contêiner após aceite. Os eventos precisam de encaminhamento.

1. No contêiner Web, configure a tag do Google com destino `G-…` e `send_page_view=false`. Inicialize-a antes do encaminhamento. Mantenha a medição otimizada desativada. Use os campos tratados de localização e referência. Consulte as [visualizações manuais](https://developers.google.com/analytics/devguides/collection/ga4/views?hl=pt-br).
2. Crie [variáveis de camada de dados](https://developers.google.com/tag-platform/devguides/datalayer) para `source_path`, `page_path`, `page_location`, `page_referrer`, `placement` e os demais parâmetros permitidos na [tabela de eventos](mensuracao.md#eventos-e-interpretação). Não encaminhe a camada inteira, campos de formulário ou URLs brutas. Confira os valores por evento para evitar carregar um produto anterior.
3. Crie um acionador de **Evento personalizado** com correspondência por expressão regular. Restrinja-o aos nomes encaminhados pelo projeto.

```text
^(page_view|article_view|article_read|article_cta_click|cta_click|catalog_view|select_item|view_item|app_view|app_used|story_view|story_complete|workshop_view|workshop_start|workshop_complete|email_click|whatsapp_click|form_start|generate_lead)$
```

4. Crie uma tag de evento GA4 com esse acionador, o ID do fluxo e `{{Event}}` como nome do evento. Mapeie os parâmetros permitidos, inclusive `source_path`. Teste na prévia do GTM com Tag Assistant, confira um único disparo por ação e só então publique o contêiner.
5. Verifique também o comportamento com recusa e revogação. O domínio `googletagmanager.com` pode servir tanto `gtag/js` quanto `gtm.js`. O primeiro, sozinho, não comprova que existe contêiner.

## Diagnóstico

| Sinal | Conferência |
| --- | --- |
| Nada em tempo real | Fluxo correto, build publicado, consentimento, bloqueadores, preferência de privacidade, variáveis de produção e eventual GTM sem tags. |
| Eventos repetidos | Duas instalações, eventos automáticos de histórico ou formulário, acionadores redundantes no GTM. |
| Dados no GA e erro na consulta | ID numérico, dimensão de evento `source_path` e tempo de processamento. Verifique o acesso à propriedade. |
| HTTP 401 ou 403 | Gere outra autorização, revise conta, escopos, APIs habilitadas e propriedade exata. |
| HTTP 429 | Aguarde a cota e use os dados locais. |
| Search Console vazio | Confira propriedade, prefixo HTTPS, datas e inspeção de URL. O relatório usa dados finalizados. Não confunda falta de coleta com zero cliques. |

