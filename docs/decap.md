# Decap CMS da escola

O painel da CMYK fica em [arte.instituto.app/blog/admin/](https://arte.instituto.app/blog/admin/). Para uma equipe que já edita o repositório, use **GitHub com OAuth intermediado pela Netlify**. O GitHub identifica cada editor e aplica as permissões dele. Essa opção dispensa o Git Gateway e o Netlify Identity para editar o blog. O botão de geração imediata do Ads Post tem uma autorização separada.

## Sumário

- [Escolher o acesso](#escolher-o-acesso)
- [Configurar GitHub e Netlify](#configurar-github-e-netlify)
- [Conferir sem publicar conteúdo](#conferir-sem-publicar-conteúdo)
- [Editar conteúdo e mídia](#editar-conteúdo-e-mídia)
- [Operar o Ads Post](#operar-o-ads-post)
- [Diagnosticar e voltar ao Gateway](#diagnosticar-e-voltar-ao-gateway)

## Escolher o acesso

| Decisão | GitHub OAuth | Git Gateway já instalado |
| --- | --- | --- |
| Quem edita | Colaboradores autorizados a gravar no repositório | Pessoas autorizadas via Identity e Gateway |
| Variável de compilação | `DECAP_GITHUB_REPO=proprietario/repositorio` | Deixar `DECAP_GITHUB_REPO` ausente |
| Destino | Repositório indicado, branch `cmyk` | Repositório ligado ao projeto Netlify, branch `cmyk` |
| Pautas e preferências de anúncios | Disponíveis | Disponíveis |
| Botão **Gerar agora** | Oculto | Depende da função, do papel editorial e do workflow |

O [backend GitHub do Decap](https://decapcms.org/docs/github-backend/) exige acesso de escrita. Concedê-lo pode permitir alterações no código e nas automações, além dos artigos. Reserve esse caminho a colaboradores de confiança. Para editores sem acesso direto ao código, avalie preservar um [Gateway já habilitado](https://docs.netlify.com/manage/security/secure-access-to-sites/git-gateway/). A Netlify desaconselha novas instalações do Gateway e limita a manutenção.

## Configurar GitHub e Netlify

1. **Confirme o destino.** No projeto Netlify da escola, confira o repositório ligado ao deploy e a branch de produção. No GitHub, abra a branch `cmyk` e confirme que ela contém `content/posts` e `landing-page/content/cities.json`. Verifique as permissões dos editores e as regras da branch. O CMS usa `publish_mode: simple`, que grava diretamente. Se houver exigência de pull request, planeje um fluxo de revisão compatível antes de permitir gravações.
2. **Cadastre um aplicativo OAuth no GitHub.** Abra [Settings → Developer settings → OAuth Apps](https://github.com/settings/developers), clique em **New OAuth App** ou **Register a new application** e use o nome público da escola. Em **Homepage URL**, informe `https://arte.instituto.app`. Em **Authorization callback URL**, informe exatamente `https://api.netlify.com/auth/done`. A [documentação do GitHub](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/creating-an-oauth-app) descreve o cadastro. O retorno é processado pela Netlify.
3. **Vincule o aplicativo.** No GitHub, copie o **Client ID** e use **Generate a new client secret**. No projeto correto da Netlify, abra [Project configuration → Security → OAuth](https://docs.netlify.com/manage/security/secure-access-to-sites/oauth-provider-tokens/). Em **Authentication Providers → Install provider**, escolha **GitHub**, cadastre os dois valores e salve. A tela **Identity → External providers** atende outro fluxo. Mantenha o segredo fora do Decap, da configuração pública, do repositório e dos arquivos `.env` do site.
4. **Selecione o backend.** Na Netlify, abra **Project configuration → Environment variables** e crie apenas a variável pública `DECAP_GITHUB_REPO` com o nome exato no formato `proprietario/repositorio`, sem URL ou sufixo `.git`. Inclua o escopo **Builds** e o contexto de produção da escola. A variável entra na compilação. O campo legado **GitHub Repository** do atualizador não muda o destino do Decap.
5. **Confira o resultado e faça seu deploy.** O [gerador de configuração](../blog/src/lib/prompt-digestion/bin/decap.js) obtém o domínio de [business.json](../content/settings/business.json). Mantenha o Gateway existente disponível até terminar a verificação. A mudança de variável requer nova compilação.

As credenciais OAuth do GitHub se destinam ao CMS. O [acesso aos relatórios do Google](marketing.md#configurar-as-leituras-do-google) usa outra autorização. Nenhum token do Google ou do GitHub deve ser colado nos campos editoriais.

## Conferir sem publicar conteúdo

Na raiz, para simular o destino no PowerShell em uma janela local, substitua o valor de exemplo pelo repositório correto. Use o procedimento em um terminal sem outra variável `DECAP_GITHUB_REPO` definida. Fechar a janela descarta a variável local.

```powershell
$env:DECAP_GITHUB_REPO = "proprietario/repositorio"
npm run build
npm run test:export
Get-Content .build/cmyk/landing-page/out/blog/admin/config.yml -TotalCount 1
```

Confira os campos do bloco `backend` antes de qualquer gravação. O gerador usa JSON em uma linha dentro do YAML, equivalente ao exemplo abaixo.

```yaml
backend:
  name: github
  repo: proprietario/repositorio
  branch: cmyk
  site_domain: arte.instituto.app
```

Depois que você publicar, confira o [YAML servido](https://arte.instituto.app/blog/admin/config.yml). Em uma janela privada, abra o [editor](https://arte.instituto.app/blog/admin/), permita a janela de autenticação e confira as permissões solicitadas pelo GitHub. Abra um artigo, o cadastro de cidades, o radar e a biblioteca de mídia. Saia sem salvar. Isso testa o login e a leitura. Para comprovar a escrita será preciso autorizar uma alteração editorial real, que poderá disparar um deploy. Um build local não testa as permissões remotas.

## Editar conteúdo e mídia

| Área do Decap | Onde fica | Cuidado ao salvar |
| --- | --- | --- |
| **Posts** | `content/posts` | Confira data e fuso, autor, categoria, tags, descrição, perguntas, capa e texto alternativo. Novos artigos começam com **Draft Mode** ligado. |
| **Settings → Cidades e serviços da escola** | [cities.json](../landing-page/content/cities.json) | Preserve identificadores. Ao criar um serviço, aguarde o build e reabra o editor antes de vinculá-lo à cidade. Veja [Cidades](cities.md). |
| **Settings → Radar de concorrentes** | [competitors.json](../content/settings/competitors.json) | Identifique empresas verificadas e alternativas. O cadastro por si só não consulta anúncios. Veja [Radar](radar.md). |
| **Settings → Third-Party Integrations → Google** | [integrations.json](../content/settings/integrations.json) | Use **Analytics ID** para `G-…` ou **Google Tag Manager** para `GTM-…`. Um contêiner válido tem prioridade. Confira as [tags e os eventos](mensuracao.md). |
| **Settings → Third-Party Integrations → Cloudinary** | Mesmo arquivo | Use apenas **Cloud Name** e **API Key** pública. Proteja o **API Secret**. |

O [Cloudinary no Decap](https://decapcms.org/docs/cloudinary/) precisa dos dois campos públicos e pode pedir login próprio. O gerador preserva a chave como texto. Para usar a biblioteca do repositório, deixe ambos em branco. Se faltar um dos valores, o build usa a biblioteca local em `content/public/posts`, publicada em `/blog/posts/`. Revise as imagens antigas antes de mudar o serviço. A troca não migra arquivos existentes.

**Draft Mode** impede que o artigo apareça no export público. Um rascunho salvo continua no repositório e arquivos comuns de mídia podem ficar públicos. Reserve a subpasta `capas` aos arquivos do Ads Post, filtrados conforme os artigos publicados.

## Operar o Ads Post

Nos dois modos, **Settings → Ads Post** controla [preferências e agenda](../content/settings/adsPost.json). Em **Pautas por anúncios**, uma pauta criada em `content/ads-pautas` recebe identificador e começa pausada. O widget de identificação permanece disponível com GitHub. O processamento agendado depende do [workflow](../.github/workflows/ads-post.yml) habilitado e das [condições editoriais](ads-post.md).

- **Com GitHub OAuth**, use o terminal ou a execução manual do workflow **Ads Post CMYK** no GitHub, se configurado. Para pesquisar sem IA, use `npm run ads:post -- --search "impressão offset" --sem-ia`. Para gerar apenas um rascunho com IA, use `npm run ads:post -- --rascunho` considerando o custo do provedor. O token do editor GitHub não autoriza a função do botão.
- **Com Gateway**, a [função do botão](../netlify/functions/ads-post.mjs) exige origem da escola, sessão válida do Netlify Identity, papel `editor` ou `admin` em `app_metadata.roles`, geração habilitada e manual permitida. Ela usa `ADS_GITHUB_TOKEN` no servidor, no escopo de Functions, para consultar e disparar a Action. Esse segredo atende apenas à integração do botão.
- **Ao replicar**, confira primeiro o destino da automação. O código atual da função e o workflow usam `milton-bolonha/ai-blog`, com `master` como branch padrão de disparo, `CMYK_ADS_ENABLED=true` como condição e `cmyk` para leitura e gravação editorial. Alterar `DECAP_GITHUB_REPO` afeta somente o CMS. Antes de ativar o agendamento em outra edição, revise esses destinos, permissões e limites.

## Diagnosticar e voltar ao Gateway

| Sintoma | Conferência |
| --- | --- |
| O login ainda pede Identity | Confira o YAML publicado, o contexto de build e a data do deploy. Tente uma janela privada para excluir sessão antiga. |
| A janela OAuth abre e falha | Revise o aplicativo GitHub, a URL de retorno, o provedor no projeto da escola, o domínio do YAML e o bloqueio de pop-ups. |
| A conta entra e não consegue gravar | Confira acesso de escrita, autorização da organização para o aplicativo e regras da branch. Não enfraqueça proteções da branch para testar. |
| O botão de geração sumiu | Com `backend.name: github`, esse comportamento está previsto. As pautas continuam disponíveis. |
| A biblioteca não abre | Verifique os campos públicos, o acesso ao Cloudinary e o resultado do build. |

Para restaurar um Gateway previamente funcional, confirme a vinculação do repositório e os acessos do Identity, remova `DECAP_GITHUB_REPO` do contexto de build e publique novamente. Verifique `backend.name: git-gateway` no YAML e teste a leitura com uma conta autorizada. Remover a variável não provisiona o Gateway. Edite sempre as fontes do projeto, pois o build recria o YAML e a cópia do painel.
