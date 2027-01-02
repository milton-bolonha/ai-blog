# Atualização de 2 de janeiro de 2027 · Entregas entre edições

Comece com `npm run updates -- ponto`. O comando mostra as mudanças previstas para a Ponto e a última confirmação que existe nesta cópia do projeto. A próxima edição é o Boiler. A CMYK continua independente.

## Sumário

1. [Qual documento consultar](#documentos)
2. [Como registrar uma mudança](#registro)
3. [Como levar uma mudança para outra edição](#transferencia)
4. [Proposta de arquitetura](#arquitetura)
5. [O que foi verificado](#verificacao)

<a id="documentos"></a>
## Qual documento consultar

| Para fazer o quê | Referência |
| --- | --- |
| Entender de onde veio a escola | [Plano histórico](update-cmyk-historico.md) e [integração CMYK](update.md) |
| Levar apenas o gerador de artigos por anúncios | [Kit Ads Post](update-30-12.md#kit) |
| Integrar marketing, CRM e campanhas | [Inventário técnico](update-01-2027.md#inventário-técnico) e [aceite por edição](update-01-2027.md#aceite-por-edição) |
| Ver o que entrou, onde testar e o que falta em cada edição | [Diário por edição](../.workspace/updates/) e `npm run updates` |

O diário começa com uma seleção das entregas de dezembro e janeiro que ainda interessam aos próximos projetos. As medições antigas permanecem nos roteiros originais. Abra um novo documento de planejamento quando mudar a arquitetura ou quando a implementação exigir uma sequência de etapas. Para uma mudança pontual, registre a entrega e atualize o guia afetado.

<a id="registro"></a>
## Como registrar uma mudança

O agente que entrega uma alteração cria um JSON em UTF-8 com extensão `.log`. O histórico é versionável. Cada registro trata de uma mudança que pode ser transferida de forma independente. Uma alteração no texto de um produto, por exemplo, pode ter `destinos: []`. Testes repetidos, leituras do repositório e builds sem mudança não abrem registros.

O caminho segue `.workspace/updates/<edicao>/AAAA-MM-DD-NN-assunto.log`. Use a data local, uma sequência livre entre 01 e 99 por edição e dia e um assunto curto sem acentos. O ID é o caminho depois de `updates/` sem a extensão. Veja o [registro do CRM](../.workspace/updates/cmyk/2027-01-02-01-crm-anuncios.log).

| Campo | O que registrar |
| --- | --- |
| `versao` | `1` identifica o formato do diário. |
| `resumo` e `modulos` | Resultado da entrega e partes envolvidas. |
| `arquivos` | Caminhos relativos relevantes para revisar a integração, inclusive testes. Nunca usar caminhos do computador. |
| `testes` | O que foi conferido e o resultado. Distinguir execução local, simulação e validação em produção. Se algo não foi executado, explicar o motivo. |
| `pendencias` | O que precisa de decisão, adaptação ou validação. Usar lista vazia quando não houver. |
| `destinos` | Edições candidatas a receber a mudança. A própria edição fica de fora. |
| `origem` e `estado` | Exclusivos do recibo. Informar o ID da mudança e um dos estados `pendente`, `aplicado` ou `dispensado`. |

**Exemplo fictício de recibo** para `.workspace/updates/ponto/2027-01-03-01-pesquisa.log`. Ele ilustra como explicar uma pendência. Nenhuma integração na Ponto foi executada nesta rodada.

```json
{
  "versao": 1,
  "origem": "cmyk/2027-01-02-01-crm-anuncios",
  "estado": "pendente",
  "resumo": "As rotas de anúncios aguardam integração com o CRM existente.",
  "modulos": ["crm", "ads-ads"],
  "arquivos": ["netlify.toml", "crm/server/handler.ts"],
  "testes": ["Somente comparação das rotas. A interface ainda não foi testada."],
  "pendencias": ["Testar histórico com sessão autorizada e recusa sem sessão."],
  "destinos": []
}
```

Preserve o arquivo de origem. Registre o próximo resultado em outro recibo. A maior data e sequência daquele destino prevalece para cada ID. Use `dispensado` com a justificativa quando uma função não se aplicar. Se a adaptação gerar uma melhoria reutilizável, crie uma nova entrega da edição que a desenvolveu.

`npm run updates` valida estrutura, datas, sequência, caminhos e vínculo dos recibos. `npm run test:guidance` exercita o leitor. A revisão humana ou do agente ainda precisa conferir a exatidão dos textos. Registre apenas informação técnica que possa circular entre os projetos. Não inclua dados de clientes, tokens, consultas privadas, relatórios brutos, caminhos pessoais ou credenciais. Quem tiver acesso ao repositório poderá ler o diário.

<a id="transferencia"></a>
## Como levar uma mudança para outra edição

1. Na origem, consulte `npm run updates`. Guarde as fontes e a versão de referência. Para a primeira instalação em outro repositório, mescle `.workspace/updates/`, [o leitor](../.workspace/guidance/updates.cjs), o script `updates` da raiz, a exceção de `.gitignore`, os testes e as instruções internas. Compare com o que já existe no destino. Inclua a origem de cada recibo. Os registros não contêm o código da mudança.
2. No destino, rode `npm run updates -- ponto`. **Sem recibo** indica que a cópia local ainda não tem confirmação. Verifique se a funcionalidade já existe antes de aplicar qualquer alteração. Se houver duas entregas diferentes com a mesma sequência, resolva a colisão antes de integrar e mantenha as referências dos recibos consistentes.
3. Confira a base efetivamente publicada, os módulos e as dependências. Para a Ponto, preserve o catálogo unificado, o atendimento e o login. Para o Boiler, preserve as demonstrações, a aquisição e o conteúdo da mentoria. Siga o [roteiro de cada edição](update-01-2027.md#transferência-para-ponto-e-boiler).
4. Adapte e teste um grupo de cada vez. Registre os resultados no destino. Um recibo `aplicado` significa que a alteração foi integrada e testada naquela base. Publicação, ativação de contas e validação online são etapas distintas.
5. Reúna os recibos e as novas entregas na próxima cópia do diário, sem apagar registros. Confira novamente a Ponto antes de seguir com `npm run updates -- boiler`. A leitura é local. Não há sincronização entre repositórios, acesso remoto ou alteração automática de branches.

<a id="arquitetura"></a>
## Proposta de arquitetura

**Recomendação para a próxima etapa** — manter um núcleo versionado, com módulos opcionais, componentes de interface e temas próprios. Cada site continua com implantação e dados próprios. Uma correção comum sai em uma versão do núcleo. Cada projeto escolhe quando testá-la e publicar.

| Camada proposta | Responsabilidade | Primeiro ponto de separação |
| --- | --- | --- |
| Perfil da edição | Domínio, canais, catálogo, rotas, recursos habilitados e referências a conteúdo | Manter `content/settings/business.json` como fonte do cadastro público. Extrair do [preparador](../.workspace/scripts/cmyk-workspace.cjs) os caminhos de saída e da trilha. Validar campos obrigatórios antes de montar a edição. |
| Tema e componentes | Cores, fontes, logotipo, imagens e composição das páginas | Componentes de botão, navegação, cards, tabelas e formulários recebem dados, estilos e ações. A ordem das seções e as animações pertencem ao tema. |
| Módulos | Blog, Stories, workshops, catálogo, CRM, campanhas e radar | Cada módulo declara recursos, rotas, dependências e testes. Um módulo desativado sai da navegação, das rotas, do sitemap e das ferramentas de descoberta. |
| Backend | Login, permissões, operações de CRM, limites de consulta e histórico | Reutilizar a implementação das Functions. Manter banco, chaves, origem, convites e projeto Netlify próprios de cada edição. |
| Aplicação de cada marca | Seleção de módulos, conteúdo, regras comerciais e publicação | A CMYK oferece kits e apps. A Ponto trabalha com orçamento. O Boiler apresenta demonstrações e treinamento. |

**Exemplo de separação.** O botão de uma oferta recebe título e ação. A CMYK abre o pedido do kit com o produto escolhido. A Ponto abre o orçamento do serviço. O componente compartilhado cuida do foco, do estado de envio e da medição. O adaptador de cada projeto escolhe o formulário e o destino.

**Ordem sugerida**

1. Extrair primeiro o compositor de artes e os contratos de perfil. Usar a mesma implementação com dois perfis de teste e conferir que cores, links, domínio e textos nunca cruzam marcas. Manter artigos e imagens em seus projetos.
2. Separar os componentes visuais da seleção das páginas. Gerar SEO, Stories, `llms.txt` e WebMCP apenas para os módulos públicos ativos. Falhar no build se duas extensões disputarem a mesma rota.
3. Quando os projetos estiverem separados, distribuir o código comum em pacotes versionados com versões fixadas no lockfile. Validar cada versão em CMYK, Ponto e Boiler antes de promovê-la. Para reverter, restaurar a versão anterior do pacote e do lockfile e verificar compatibilidade dos dados.
4. Compartilhar a implementação do CRM mantendo a execução por site. O [histórico atual](../crm/server/ads-history.ts) centraliza a cota e as buscas da equipe em um documento por banco. Um banco comum exigiria alterar esse modelo, isolar organizações em todas as operações e comprovar recuperação independente. Reavaliar essa etapa somente se houver necessidade de administrar várias marcas na mesma sessão.

<a id="verificacao"></a>
## O que foi verificado

- Os quatro documentos anteriores foram revisados. Os exemplos de pesquisa usam `--sem-ia` e o primeiro rascunho usa `--rascunho`. O kit neutro inclui o campo `siteUrl` vazio. O inventário inclui as entradas das Functions e as dependências do CRM.
- O [verificador do export](../.workspace/scripts/verify-public-export.cjs) recusa `.workspace`, arquivos `.log` e roteiros `update-*.md`, inclusive em outros diretórios. O diário não é fonte para o site, o `llms.txt` ou o WebMCP.
- Na CMYK, lint e build passaram, com avisos de cache do Next e diretivas do Lucide no build. Foram aprovados 241 testes do repositório e 60 do CRM. O export conferiu 96 páginas no sitemap, 44 artigos, 21 tutoriais, dois workshops, cinco apps e dois kits. A auditoria de 32 combinações de página e largura terminou sem alertas. Todos os 44 Stories passaram no validador AMP.
- A verificação de CI agora usa `setup:all` para instalar também o CRM antes dos testes. A execução na infraestrutura do GitHub e a publicação continuam a cargo do responsável. Nenhum tema, banco ou backend foi migrado.
