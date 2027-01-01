# Marketing da escola · da pesquisa à venda

## Sumário

- [Por onde começar](#por-onde-começar)
- [Cidades e Decap](#cidades-e-decap)
- [Configurar as leituras do Google](#configurar-as-leituras-do-google)
- [Revisar uma página ou propor um artigo](#revisar-uma-página-ou-propor-um-artigo)
- [Medir o que gerou atendimento](#medir-o-que-gerou-atendimento)
- [Rotina editorial e privacidade](#rotina-editorial-e-privacidade)

## Por onde começar

Rode os comandos na raiz. A consulta local funciona sem contas conectadas. Nada disso publica no site, altera permissões de usuários ou envia e-mails.

| Objetivo | Comando | Resultado |
| --- | --- | --- |
| Ver a situação com os dados disponíveis | `npm run marketing` | Resumo de busca, radar e funil. Identifica fontes ausentes. |
| Revisar buscas reais e páginas da escola | `npm run seo -- --sync` | Consulta Search Console e cria a lista de oportunidades. |
| Reabrir o estudo sem gastar cota | `npm run seo` | Lê o período local e compara com o radar. |
| Incluir um artigo no acervo local | `npm run seo -- --gerar ID` | Usa IA e a cota editorial. Requer um ID com ação **criar**. Para manter só a cópia privada, acrescente `--rascunho`. |
| Comparar ofertas já coletadas | `npm run radar` | Agrupa o histórico do país, separando peças parciais. |
| Analisar cliques, pedidos e vendas | `npm run funil` ou `npm run funil -- --sync` | O segundo consulta o GA4. Ambos conciliam os CSVs locais. |
| Preparar a distribuição do acervo | `npm run multicanal` | Gera newsletter e sugestões para outros canais, para revisão. |

`--sync` em **marketing** consulta as duas APIs. Comece com os comandos individuais se só uma conta estiver pronta. Em caso de falha de uma API, uma leitura anterior da outra pode já ter sido salva. Para interpretar números de um mês específico, use o mesmo `--mes AAAA-MM` em todas as etapas, inclusive na geração.

## Cidades e Decap

Em `/blog/admin/`, confira **Settings → Cidades e serviços da escola** e **Radar de concorrentes**. Consulte [como editar as cidades](cities.md) e [como cadastrar e comparar empresas](radar.md). O fluxo padrão conserva a branch `cmyk` e `publish_mode: simple`. Salvar no CMS pode gravar nessa branch. O cadastro de versão legado da escola não decide o repositório do editor.

- **Git Gateway já ativado**. Deixe `DECAP_GITHUB_REPO` ausente. O projeto vinculado à Netlify resolve o destino. A [Netlify mantém os acessos existentes com manutenção limitada](https://docs.netlify.com/manage/security/secure-access-to-sites/git-gateway/).
- **Sem Gateway**. Use o [backend GitHub do Decap](https://decapcms.org/docs/github-backend/). Confirme o repositório correto e o acesso de escrita dos editores. Configure o [provedor OAuth GitHub na Netlify](https://docs.netlify.com/manage/security/secure-access-to-sites/oauth-provider-tokens/) com retorno para `https://api.netlify.com/auth/done`. Cadastre os segredos apenas no provedor. Na compilação, defina **apenas para essa opção** `DECAP_GITHUB_REPO=proprietario/repositorio`, sem URL ou sufixo `.git`. A configuração gerada usa o hostname da escola e a mesma branch. Revise o YAML antes de publicar.
- **Ads Post**. O botão de geração usa autorização própria do Netlify Identity, com papel `editor` ou `admin`. O login GitHub do CMS não emite esse comprovante. No modo GitHub, o botão fica oculto. As configurações, pautas e o fluxo pelo terminal ou Actions continuam disponíveis. Não envie um token GitHub para a Function.

## Configurar as leituras do Google

O [guia do Google](google.md) mostra onde encontrar cada ID, como configurar o fluxo da escola e como obter a autorização temporária. Você pode deixar `GA4_PROPERTY_ID` e, se necessário, `GSC_SITE` em `blog/.env.local`. O terminal tem prioridade. O token fica somente na sessão. A autenticação de editores tem um [guia próprio](decap.md).

Antes de sincronizar, rode `npm run radar` e `npm run seo`. O diagnóstico local examina publicações, cobertura de temas, metadados, ligações entre textos e destinos de SEO local. Os [resultados da escola](concorrencia/escola-arte-final-br-2027-01-01.md) mostram como transformar os achados em hipóteses para validar.

1. Para começar a **coletar no site**, coloque o ID público `G-…` no campo `googleIntegration.gaID` de [integrations.json](../content/settings/integrations.json), ou use um único contêiner GTM conforme [mensuração e consentimento](mensuracao.md). Um novo build é necessário. Sem o ID, o formulário e a busca orgânica continuam independentes.
2. Para **ler a busca**, confirme a propriedade desta edição no Search Console e habilite a [Search Console API](https://developers.google.com/webmaster-tools/v1/searchanalytics/query) no projeto Google Cloud usado para leitura. Por padrão é o prefixo HTTPS de `content/settings/business.json` com uma barra final. Para propriedade de domínio, defina `GSC_SITE` como `sc-domain:dominio-verificado`. Mesmo em domínio pai, entram apenas páginas da origem exata da escola. A coleta usa busca web finalizada, sem filtro de país. O país das pesquisas de anúncios é independente.
3. Para **ler eventos**, habilite a [Google Analytics Data API](https://developers.google.com/analytics/devguides/reporting/data/v1/rest/v1beta/properties/runReport) e informe no terminal `GA4_PROPERTY_ID`, o número da propriedade. Crie em Administração → Definições personalizadas uma dimensão de evento para o parâmetro **source_path**. A [consulta usa customEvent:source_path](https://developers.google.com/analytics/devguides/reporting/data/v1/api-schema). Confira a coleta a partir da criação da dimensão. Considere marcar `generate_lead` como evento principal.
4. Para sincronizar, use um token OAuth temporário de uma conta com leitura das propriedades. Solicite somente `https://www.googleapis.com/auth/webmasters.readonly` e/ou `https://www.googleapis.com/auth/analytics.readonly` no [fluxo OAuth do Google](https://developers.google.com/identity/protocols/oauth2). Disponibilize-o como `GOOGLE_ACCESS_TOKEN` exclusivamente no processo local autorizado. Não coloque esse token no Decap, em variáveis públicas ou em arquivos de conteúdo. Renove o token se expirar.
5. No PowerShell 7, um exemplo para consultar somente a busca com a credencial já obtida é

```powershell
$env:GOOGLE_ACCESS_TOKEN = Read-Host "Token temporário" -MaskInput
try {
  npm run seo -- --sync
} finally {
  Remove-Item Env:GOOGLE_ACCESS_TOKEN
}
```

O ID da tag, o número da propriedade e o token têm funções diferentes. Nunca use uma chave de API ou o ID do contêiner como autorização de leitura. Em HTTP 401 ou 403, confira a validade, o escopo e a propriedade. Em 429, aguarde a renovação da cota e consulte o relatório salvo.

## Revisar uma página ou propor um artigo

Os comandos usam os 28 dias encerrados três dias atrás e os 28 anteriores. O corte segue o calendário do Search Console no Pacífico. Com `--mes`, comparam meses civis completos, que podem ter durações diferentes. O GA4 usa o fuso da propriedade e os pedidos usam São Paulo. O dia pode divergir nas bordas. Cada período tem uma pasta em `.build/marketing/INÍCIO_FIM/` com JSON e Markdown. A janela móvel muda diariamente. Use um mês fechado para revisitar a mesma coleta depois.

- O relatório de páginas usa cliques e impressões agrupados por URL. A CTR geral divide os dois totais. Posição é a média fornecida pelo Google. Uma página com 100 ou mais impressões e CTR abaixo da média da edição, ou nenhum clique, recebe prioridade para revisar título e descrição. Entre as posições 4 e 15, a partir de 30 impressões, confira a primeira resposta, exemplos e links internos. Quedas acima de 20% com pelo menos cinco cliques anteriores pedem investigação. São critérios editoriais ajustáveis, sem garantia de resultado.
- O Google pode omitir buscas, limitar resultados e aplicar limiares. Cada leitura traz até quatro lotes de 25 mil linhas. Examine os avisos de corte. A tabela de consultas considera até 300 termos por impressões somadas entre URLs. Evite somá-la com os totais por página.
- Se o termo já chega a um artigo ou coincide com um título existente, priorize melhorar esse texto. Havendo várias URLs, verifique intenção e sobreposição. Para uma oportunidade de criação, exigimos uma consulta do setor com ao menos dez impressões, dois termos úteis, sem título equivalente e com um único destino observado. A proximidade com anúncios indica apenas palavras em comum no histórico disponível.
- Antes de gerar, confira se a pergunta é pública, pertinente e livre de dados pessoais. Use `npm run seo -- --gerar ID` somente se quiser consumir créditos de IA. Esse comando envia o assunto selecionado e o perfil editorial ao redator configurado. Não envia CSVs, relatórios completos ou credenciais do Google. Respeita a autorização manual, a fonte Search Console e os limites locais do Ads Post. Uma tentativa pode consumir a reserva mesmo se o provedor falhar.
- O resultado em `.build/marketing/rascunhos/<slug>/` conserva o Markdown com `draft: true`, a capa JPG e a origem privada. A geração explícita no terminal local também grava o texto validado em `content/posts/` e a capa em `content/public/posts/capas/`, sem sobrescrever arquivos. A versão do acervo usa `draft: false` e `reviewed: false`. A revisão é informativa e a data determina a entrada no build. Para guardar somente o rascunho, use `npm run seo -- --gerar ID --rascunho`. Nenhuma operação remota de publicação é executada.

## Medir o que gerou atendimento

O [funil](funil.md) aceita contatos verificados em `.build/marketing/contatos.csv` e vendas em `.build/marketing/vendas.csv`. A relação depende de `lead_id`. Contatos antigos sem essa chave, conversas abertas fora do formulário e cliques em WhatsApp não demonstram vendas. O GA4 registra eventos de visitantes que aceitaram medição. Ele não recebe o identificador privado do pedido.

Depois de importar os dados, rode `npm run marketing` e abra `marketing.md` dentro da pasta do período. Compare consultas, leituras, cliques e pedidos pela página. Se há leitura sem cliques, teste uma chamada mais específica. Se há cliques e nenhum pedido em uma base completa, valide a passagem para o formulário antes de trocar a oferta. Preserve o caminho das páginas que vendem. Esse cruzamento é agregado por URL e não identifica qual busca individual originou uma venda.

## Rotina editorial e privacidade

Em cada revisão, escolha uma página e uma hipótese, registre a mudança e compare períodos equivalentes depois. Consulte o [radar](radar.md) para entender a linguagem das ofertas e o [gerador multicanal](multicanal.md) para oferecer uma leitura útil aos assinantes. A distribuição e a publicação continuam com a equipe.

`.build/` é local, ignorada pelo Git e descartável. Guarde a base de vendas e as cópias necessárias em local privado separado. Não distribua a pasta de trabalho como artefato de publicação. Revise consultas antes de compartilhar relatórios. O filtro rejeita vários padrões de contato, mas não reconhece todos os nomes pessoais.
