# CRM da Escola de Artes Gráficas e Design

## Sumário

- [Painel e ferramentas](#painel-e-ferramentas)
- [Requisitos](#requisitos)
- [Ativação da escola](#ativação-da-escola)
- [Operação](#operação)
- [Verificação](#verificação)

## Painel e ferramentas

Com `npm run dev` na raiz, use estes atalhos no computador que está executando o servidor. No celular, abra **Menu principal**. No desktop, o botão no fim da barra lateral mostra o nome dos itens.

| Atalho local | O que fazer |
| --- | --- |
| [Meu dia](http://localhost:3000/dashboard/) | Conferir novas entradas, próximos retornos e funil. O menu leva a Entradas, Oportunidades e Minha conta |
| [Centro de Inteligência](http://localhost:3000/dashboard/inteligencia/) | Conhecer públicos, empresas, equipamentos e ofertas |
| [Anúncios](http://localhost:3000/dashboard/ads/) | Pesquisar anúncios, abrir uma busca salva, gerar sua peça e baixar PNG e legenda |
| [Imagens para redes](http://localhost:3000/dashboard/redes/) | Buscar um artigo publicado e baixar PNG ou ZIP com legenda |
| [Exemplo de artigo](http://localhost:3000/dashboard/redes/o-que-e-arte-final/) | Gerar carrossel, quadrado, Story ou resumo |

A prévia executa a interface original com indicadores vazios, sem Atlas ou contas da equipe. As ferramentas de marketing usam os materiais reais da escola. O atalho encaminha a uma porta temporária local e dispensa copiar códigos. Salve o endereço da porta 3000. Se parar o servidor, reabra pelo atalho após reiniciá-lo. `npm run crm:inteligencia` inicia a prévia avulsa usando o último acervo preparado. Execute `npm run dev` ou `npm run build` antes para ter os Stories.

**Quem pode abrir a prévia?** O atalho de desenvolvimento aceita navegação local e entrega ao navegador uma chave temporária para o servidor em `127.0.0.1`. Qualquer pessoa usando este computador pode abrir o atalho e consultar o histórico local enquanto o servidor estiver ligado. Evite expor o servidor em túneis públicos e encerre-o com `Ctrl+C` ao terminar. A chave da prévia não autoriza acesso à API publicada.

**Quem pode entrar online?** A API da escola exige uma sessão válida inclusive para ler o histórico e pesquisar anúncios. Sem sessão, o painel encaminha para `/login`. O primeiro acesso exige uma conta convidada no Netlify Identity, vínculo ativo no CRM da escola, código de ativação e cadastro da passkey. Nos próximos acessos, a pessoa confirma a passkey após se identificar.

`npm run crm` na porta 3002 apenas encaminha ao login publicado do domínio da escola. A demonstração opcional `npm run crm:demo` usa uma base de teste temporária na porta 3003 com dados fictícios, sem acesso ao Centro. Não faz parte de `npm run dev`.

## Requisitos

Siga os [requisitos da raiz](../README.md). O CRM tem um pacote separado em `crm/` com React, Vite e lockfile próprios. Em uma instalação nova, execute `npm run setup:all`. Para instalar apenas as dependências do painel, use `npm run setup:crm`. Encerre os servidores antes de reinstalar as dependências.

O comando `npm run build` da raiz compila blog, landing e CRM. A Netlify usa a raiz do projeto e publica `.build/cmyk/landing-page/out`. As Functions de entrada ficam em `netlify/functions`. Um servidor de arquivos estáticos sozinho não executa o backend.

## Ativação da escola

1. Confira a origem em [business.json](../content/settings/business.json). No projeto Netlify da escola, copie o **Project ID**, habilite Identity e limite o cadastro a convites. Convide a gestão e obtenha o UUID da pessoa no Identity. E-mail e senha funcionam pelo convite. Google e GitHub só aparecem se habilitados. O acesso ao CMS por si só não concede acesso ao CRM.
2. Reserve um banco MongoDB vazio com suporte a transações, usuário limitado a esse banco e conectividade para as Functions. Inclua o nome do banco na URI e use TLS. Preserve os dados da Ponto. O marcador desta edição é `io-cmyk-crm`.
3. Copie [o exemplo](.env.example) para `crm/.env.cmyk.local`. Preencha as duas variáveis da CLI. O arquivo `crm/.env.local` de outra edição não é lido. As variáveis do terminal têm prioridade. Confira a origem antes de executar comandos de banco. Nunca registre credenciais em arquivos públicos ou no Decap.
4. Cadastre os valores abaixo em **Production** da Netlify. Restrinja os segredos às Functions se disponível e mantenha ambientes de teste sem credenciais reais.

| Variável | Valor | Onde |
| --- | --- | --- |
| `MONGODB_URI` | Conexão completa com usuário e banco próprios da escola | CLI local e Functions |
| `CRM_SITE_ID` | Project ID da escola | CLI local e Functions |
| `CRM_ORIGIN` | `https://arte.instituto.app` enquanto for a origem cadastrada | Functions |
| `CRM_ENABLED` | `true` na publicação principal | Functions |
| `NEXT_PUBLIC_NETLIFY_FUNCTION_URL` | `/receber/contato` quando optar pela entrega direta | Build da landing |

A plataforma fornece `SITE_ID`. A passkey usa o domínio da origem. Não é necessário configurar outro identificador para ela ou uma segunda variável para o nome do banco.

5. Após confirmar o destino, rode `npm run db:init` na raiz para preparar coleções, validadores e índices. Em uma base da escola criada antes da pesquisa no painel, repita a inicialização uma vez com o código atualizado para acrescentar `crm_ad_searches`. A operação preserva os dados compatíveis. Se o banco contiver dados inesperados, investigue o destino e preserve os dados. Publique a versão configurada quando estiver pronto.
6. Substitua os exemplos da sequência abaixo. A criação do primeiro perfil vincula o banco ao projeto. O comando retorna o UUID interno do CRM e um código de uso único válido por 15 minutos. `db:check` verifica o vínculo em modo leitura.

```sh
npm run crm:user -- create UUID_DO_IDENTITY manager "Nome da gestão" operador-01
npm run db:check
```

7. Complete o convite e entre pelo domínio da escola. Após a identificação, informe o código inicial e cadastre a passkey. Em **Minha conta**, cadastre uma chave de reserva. Valide a saída e a recusa de acesso sem sessão.
8. Para receber **Solicitar retorno** direto no CRM, configure o endpoint de build da tabela e publique a alteração. Sem ele e sem outro endpoint personalizado, o formulário segue o fluxo existente do Netlify Forms. WhatsApp e e-mail permanecem independentes. Verifique um envio autorizado em **Entradas**. Não há importação automática. A importação de CSV exige campos compatíveis, incluindo WhatsApp.

## Operação

Assuma um pedido em **Entradas**, abra a ficha, registre a conversa e marque o próximo retorno. Use **Oportunidades** para acompanhar propostas, ganhos e perdas. A gestão pode alternar a visão da equipe.

Em [Anúncios](../docs/ads-ads.md), use uma pesquisa recente ou procure um tema. Clique em **Gerar meu anúncio** na referência escolhida ou comece por **Meu anúncio**. A prévia lê as coletas locais compatíveis e guarda as novas no computador. Em produção, a equipe compartilha as 20 buscas mais recentes do CRM no MongoDB. Não há envio do acervo local para a nuvem. Os [formatos para redes](../docs/multicanal.md) são montados no navegador. A publicação recebe só o índice com títulos e slugs dos Stories públicos, o código e os materiais do site. Os arquivos gerados em lote continuam locais.

Para administrar usuários, use o UUID do Identity em `create` e o UUID **interno do CRM** nas operações seguintes. Exemplos independentes, cada um para a situação indicada.

| Operação | Comando na raiz |
| --- | --- |
| Criar atendente | `npm run crm:user -- create UUID_DO_IDENTITY agent "Nome" operador-01` |
| Renovar código de uma conta pendente | `npm run crm:user -- initial UUID_INTERNO operador-01` |
| Autorizar recuperação de acesso | `npm run crm:user -- recovery UUID_INTERNO operador-01` |
| Alterar função | `npm run crm:user -- role UUID_INTERNO agent operador-01` |
| Revogar sessões | `npm run crm:user -- revoke UUID_INTERNO operador-01` |
| Bloquear conta | `npm run crm:user -- block UUID_INTERNO operador-01` |

Confirme a identidade da pessoa antes de renovar ou recuperar acessos. Para suspender o CRM, restaure o canal anterior do formulário, defina `CRM_ENABLED=false` e publique a configuração. Preserve o banco.

## Verificação

- `npm run check:crm` verifica tipos. `npm run test:local` exercita o site e os contratos simulados. `npm run test:inteligencia` testa a prévia no Chrome.
- `npm run test:crm` inclui uma réplica MongoDB de teste isolada e pode baixar o binário se ausente.
- `npm run build` seguido de `npm run test:export` valida o site integrado, os editores e o login simulado. `npm run stories:check -- --build` confere os Stories.
- Sem sessão, `/api/me` responde 401 quando ativo. Para 404, confira o contexto publicado, domínio, projeto e ativação das Functions. Consulte a referência do erro nos logs sem compartilhar URI, códigos ou senhas.
- Para atualizar outras edições, veja [um CRM para várias edições](../docs/update-01-2027.md#um-crm-para-várias-edições). Preserve marca, cadastro, marcador do banco existente, projeto e usuários próprios de cada edição.
