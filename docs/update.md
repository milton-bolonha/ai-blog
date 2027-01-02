# Atualização da edição CMYK

Integração local de 27 de dezembro de 2026. A escola continua vendendo **Arte-Final para Designers — Manual de Impressão Digital e Offset** e os kits pelo domínio `arte.instituto.app`.

Para a próxima passagem entre projetos, consulte [o diário e a proposta de arquitetura](update-02-01.md) e rode `npm run updates`. As contagens de cada etapa abaixo foram mantidas como histórico.

## Sumário

1. [Base e recuperação](#base)
2. [C0 · Estrutura e publicação](#estrutura)
3. [C1 · Compra e aplicativos](#compra)
4. [C2 · Leitura, Stories e busca](#leitura)
5. [C3 · Escopo da escola](#escopo)
6. [O que foi verificado](#testes)
7. [Antes de publicar](#publicar)
8. [Comparativo e revisão da CMYK](#comparativo)
9. [Workshop de capa dura](#capa-dura)
10. [Aulas em páginas próprias e revisão do blog](#paginas-aulas)
11. [Cidades, conversões e marketing](#marketing)
12. [Conferência de janeiro](#janeiro-2027) e [roteiro de transferência](update-01-2027.md)
13. [CRM da escola](#crm-da-escola)

<a id="base"></a>
## 1. Base e recuperação

A base local `cmyk` e a referência local de `origin/cmyk` apontavam para `7fa3f3a`. A cópia de segurança `backup/cmyk` guarda esse estado, inclusive o README e os scripts anteriores. A integração foi feita em `integracao/cmyk`. As alterações desta etapa são locais.

O plano original na edição Ponto está no histórico em `950ed91:docs/update.md`. Esse commit já reúne o site de produção da Ponto e as melhorias daquela edição. Na CMYK, as referências aproveitadas foram os guias, o isolamento da geração, as verificações de publicação e os recursos editoriais. Importar o projeto inteiro substituiria a identidade da escola e os canais de atendimento.

Para comparar a versão integrada à antiga, use `git diff --stat backup/cmyk...integracao/cmyk`. Para consultar um arquivo anterior, use, por exemplo, `git show backup/cmyk:README.md`. Na revisão de 28 de dezembro, `cmyk` já continha a integração `d76bee1`. A versão prévia permanece em `backup/cmyk`. As pastas locais ignoradas não fazem parte da cópia Git.

<a id="estrutura"></a>
## 2. C0 · Estrutura e publicação

- Conferi os 180 caminhos originais de `core/` em `blog/`. A URL pública continua `/blog/`. Atualizei os workspaces, lockfile, imports, prévia, tarefas, testes e configuração de publicação. Os aliases antigos de build foram mantidos.
- Isolei o desenvolvimento, o build do blog, o processamento de Stories e a entrega integrada. O build usa fontes selecionadas. Arquivos de ambiente, o bundle de referência, um currículo sem uso, cópias de trabalho de jogos e fontes de uma demonstração React ficam fora do export. Os originais continuam preservados.
- Centralizei a origem e os canais comerciais em [business.json](../content/settings/business.json). O build deriva URLs, feeds, sitemaps e robots. Fontes locais e licenças entram pelo preparador do site.
- O Decap aponta para a edição `cmyk`, conserva as imagens em `content/public/posts/` e oferece campos de descrição, texto alternativo e perguntas. A prévia de rascunhos mantém autenticação e saída separadas. As páginas de publicidade, termos, privacidade e apresentação passaram a falar da escola. As URLs existentes foram mantidas.
- O verificador de exposição roda dentro do build. O filtro de documentos Markdown dos módulos foi aplicado à saída já compilada e testado novamente com os originais intactos. O verificador da edição usa o próprio conteúdo preparado para aquela compilação e confere links, âncoras, imagens, dados estruturados e trilha.

<a id="compra"></a>
## 3. C1 · Compra e aplicativos

O catálogo reúne opções de estudo e compra. Serviços gráficos conservam uma página própria. O Kit Premium permanece no centro em telas largas. A home dá acesso direto a OP, Modelagem do contêiner e Livro. As chamadas de Imposição e Preflight nessa seção levam ao Kit Premium. As cinco rotas existentes continuam públicas.

| Produto | Condição preservada | Parâmetro de contato |
| --- | --- | --- |
| Manual | Consultar a escola | `arte-final-para-designers` |
| Kit Premium | R$ 159,90 | `kit-premium` |
| Kit Completo | R$ 129,90 | `kit-completo` |
| Empresarial | Solicitar proposta | `empresarial` |

A mensagem é editável e preservada por produto durante a troca de opção. WhatsApp, e-mail e formulário seguem disponíveis. A interface evita envios simultâneos e conserva a mensagem se houver falha. A definição de contato do Netlify Forms inclui a armadilha oculta `bot-field`. Um clique ou a abertura do WhatsApp não comprovam venda.

Foram corrigidos o padrão do campo de nome, os rótulos do app Livro, os nomes de botões, o contraste e a posição das âncoras quando as seções terminam de carregar. O login opcional sai do carregamento inicial quando está desativado. A abertura, a rolagem, o menu e os dois modos de navegação foram mantidos.

<a id="leitura"></a>
## 4. C2 · Leitura, Stories e busca

A trilha conserva 16 leituras básicas, 17 intermediárias e 9 avançadas. Os 20 tutoriais usam o mesmo acervo. Acabamento e Imposição aparecem também em Fundamentos, com páginas próprias preservadas. O artigo inclui a sequência, links para apps e manual quando pertinentes, progresso local e recomendações sem repetir o mesmo destino.

Os 42 Markdown receberam somente o bloco de pergunta e resposta. As perguntas visíveis alimentam o JSON-LD. Loja e blog também têm perguntas próprias. Há marcação para manual, kits com preço, aplicativos e artigos, com canônicas e cartões de compartilhamento. As 86 artes sociais correspondem a duas orientações para cada artigo e para o manual.

A faixa de Stories da home exclui posts já destacados. A sequência respeita a origem e limita a lista a 20. A duração de uma tela varia entre 6 e 15 segundos. O leitor integrado pausa com movimento reduzido e permite avançar, sair e devolver o foco. O AMP direto tem ordem editorial independente, chamada para o próximo Story e acesso ao artigo. O comportamento dos controles nativos do visualizador AMP pertence ao próprio visualizador.

O `llms.txt` é gerado pelo build. As consultas WebMCP são somente de leitura no catálogo e nas páginas de trilha e tutoriais. Os testes cobrem navegadores sem a API e registro simulado. Os guias internos ficam fora da publicação.

<a id="escopo"></a>
## 5. C3 · Escopo da escola

- Na etapa inicial, a integração excluiu o CRM da Ponto. A [versão atual](#crm-da-escola) inclui o CRM com configuração própria da escola. Banco, contas e workshop da Portaria 671 da Ponto permanecem separados.
- A escola aprovou um [workshop de fechamento de PDF](workshop.md) com oito exercícios, questões e certificado de participação. Não foi criado preço avulso ou barreira de acesso aos apps. Caso algum material exija acesso exclusivo, será necessário definir a autorização antes de anunciá-lo como restrito.
- As posições de anúncio são opcionais. Não foram instaladas etiquetas comerciais de outra marca, ativados anúncios, feitos pedidos nem configurados serviços externos.
- O [I/O Guidance](guidance.md) foi adaptado para CMYK. O leitor, as três referências da Vercel e o MWG 1.0.5 são ferramentas de desenvolvimento.

<a id="testes"></a>
## 6. O que foi verificado

Resultados da integração inicial de 27 de dezembro. A [revisão seguinte](#comparativo) inclui o novo programa do workshop e as medições da edição atual.

| Verificação | Resultado local |
| --- | --- |
| Dependências | Simulação offline de `npm ci` em pasta separada com os três manifestos e o lockfile. A execução usa os módulos locais disponíveis |
| Desenvolvimento | Início, blog, artigo e Livro responderam 200. Redirecionamentos 307 de tutoriais, app e contato preservaram caminho e produto |
| Tipos, lint e testes | TypeScript sem diagnóstico, ESLint sem avisos, 72 testes do projeto e 5 do guia aprovados |
| Export | 479 arquivos de texto conferidos, 76 páginas no sitemap da loja, 371 destinos internos, 42 artigos, 20 tutoriais, 5 apps, 2 kits com oferta e 86 imagens sociais |
| AMP | 42 Web Stories, 187 telas e zero arquivos inválidos no validador AMP, inclusive o de boneco de papel |
| Chrome a 390 e 1440 px | Fluxo do artigo de lombada até o app, manual e Kit Premium. Seleção de livro e Kit Completo, edição de texto, honeypot, falha, reenvio simulado, menu, teclado, histórico e âncoras nos dois modos |
| Apps | Cinco rotas, cálculo e PDF da lombada, JSON da modelagem, ajustes F4 e F8, preflight demonstrativo e retorno à escola |
| Leitura | Artigo completo sem JavaScript. Atraso de 750 ms e falha do módulo de leitura com recuperação sem recarregar. Trilha, tutoriais, foco, teclado, Stories, movimento reduzido e WebMCP com e sem suporte simulado |
| Acessibilidade | Axe nas 12 rotas em duas larguras. A comparação inicial apontou 15 grupos de alertas. A rodada final registrou zero e não houve estouro lateral |
| Larguras extras | Oito rotas em 320, 720, 768 e 1024 px, sem falhas de carregamento, erros de página, excesso horizontal ou duplicidade de H1 e main. A tela de 720 usou escala de dispositivo 2, sem simular zoom real do navegador |

### JavaScript inicial

KiB gzip dos scripts locais distintos declarados no HTML. O ponto de partida foi o primeiro export isolado da própria CMYK, antes da atualização visual. O teste estabelece limites por rota em `.workspace/scripts/audit-portal.cjs`.

| Rota | Antes | Depois |
| --- | ---: | ---: |
| Início | 301,6 | 252,1 |
| Catálogo | 262,6 | 212,1 |
| Kit Premium | 256,7 | 205,4 |
| Contato | 266,8 | 216,2 |
| Serviços | 260,3 | 209,1 |
| App Livro | 250,0 | 200,1 |
| Blog | 206,2 | 166,5 |
| Fundamentos | 294,1 | 166,7 |
| Trilha e tutoriais, por página | 205,4 | 164,9 |
| Artigos de lombada e boneco, por página | 294,1 | 191,3 |

As evidências de tela e medições locais ficam em `.build/evidencias-cmyk/`. O teste compara arquivos iniciais. Imagens, carregamentos posteriores e desempenho em campo exigem medições próprias. A simulação de celular no Chrome não substitui um aparelho físico. Validação automatizada não comprova conformidade integral de acessibilidade.

Repita a sequência no [README](../README.md#verificacao). O servidor de teste intercepta o WhatsApp e o formulário. A verificação de links percorre destinos internos. Serviços de terceiros, publicação no CMS e entrega de e-mail ficam fora do teste.

<a id="publicar"></a>
## 7. Antes de publicar

### Integridade do ambiente local

**Suspenda o uso do npm da instalação local de Node 24.16.0 até revisar o computador.** Ao investigar códigos de saída 1 intermitentes, identifiquei uma alteração em `node_modules/npm/lib/cli.js` da instalação do NVM, fora do Git. O arquivo local tem 69.105 bytes. Após normalizar as quebras de linha e desconsiderar espaços finais, ele começa com o [código oficial do npm 11.13.0](https://github.com/npm/cli/blob/v11.13.0/lib/cli.js) e tem mais 68.686 caracteres, incluindo código ofuscado. O SHA-256 local observado foi `D065BE7E31428095D0970112B9A518002BB5C1FF517036B68F0C03558BF1A23B`.

O executável Node 24.16.0 apresentou assinatura válida da OpenJS Foundation. Essa assinatura não atesta os arquivos JavaScript do npm. Os dois marcadores verificados não apareceram no índice do Git. O mesmo arquivo nas instalações 26.15.0 e 26.15.1 coincidiu com o texto de referência normalizado. Esse exame limitado não certifica as outras instalações nem identifica quem fez a alteração ou se houve acesso a dados.

Na primeira integração, o npm foi executado antes da descoberta, inclusive em retentativas fora do ambiente restrito. A execução foi interrompida após o diagnóstico. Em 28 de dezembro, depois de verificar o arquivo inteiro e os primeiros 419 bytes, foram removidos apenas os bytes adicionais. O SHA-256 restaurado é `D97A2B1A2170D6094625956D6AD5BA5D5EDFCE26BC3787C51447C9737B6AFC2D`. Essa restauração tem alcance limitado ao arquivo confirmado.

O projeto agora seleciona **26.15.1** por `.nvmrc`. O executável local coincidiu com o [SHA-256 oficial de win-x64/node.exe](https://nodejs.org/download/release/v26.15.1/SHASUMS256.txt). A conferência posterior do ZIP oficial validou todos os 1.939 arquivos do 26.15.1, sem arquivos extras ou ausentes. Após a restauração, os 1.942 arquivos da [distribuição do 24.16.0](https://nodejs.org/download/release/v24.16.0/SHASUMS256.txt) também coincidiram. A instalação global adicional do Gemini CLI ficou fora da comparação oficial. Esses resultados não atestam o estado do Windows nem determinam a origem da alteração.

A revisão usou o executável direto e os módulos existentes, sem npm, npx ou troca de versão do sistema. A entrega local precisa ser reproduzida em ambiente limpo com dependências reinstaladas antes de publicar.

Em um dispositivo confiável, revise sessões e credenciais que estavam acessíveis à máquina e substitua os segredos potencialmente expostos. Faça uma verificação de segurança do Windows e restaure as ferramentas a partir de fontes oficiais antes de usar o npm novamente. Referências para a revisão incluem [Microsoft Defender Offline](https://support.microsoft.com/en-us/windows/help-protect-my-pc-with-microsoft-defender-offline-9306d528-64bf-4668-5b80-ff533f183d6c) e [histórico de segurança do GitHub](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/reviewing-your-security-log).

### Conferência da loja

1. Revise a integração local e confirme a branch de entrega da escola. A referência original e seu backup continuam separados. Nenhum push ou deploy foi realizado.
2. Confira o projeto e o domínio na Netlify. O [arquivo de configuração](../netlify.toml) usa a raiz, `npm run build` e **`.build/cmyk/landing-page/out`**. O diretório antigo era `landing-page/out`. Evite sobrepor essa configuração no painel.
3. Valide os textos de privacidade, publicidade e termos com o responsável. Confira também o cadastro, preços, materiais e canais da escola. Os textos descrevem o funcionamento observado, sem validação jurídica.
4. Caso use Decap, confira o repositório ligado à Netlify, a branch `cmyk` e a [forma de autenticação](marketing.md#cidades-e-decap) antes de editar. O antigo campo de versão não escolhe o destino. As automações editoriais herdadas têm condições de branch padrão. Não foram disparadas nem redirecionadas para outra edição.
5. Se usar a prévia externa, defina a senha da função exclusivamente no ambiente da escola. Para o canal do site, confirme a detecção de `contato` e destinatários das notificações no projeto publicado. Um teste real de recebimento depende dessa publicação e não fez parte dos testes locais.
6. Depois da publicação, confira as canônicas, sitemaps e URLs AMP no domínio final. A validação local não garante indexação nem a exibição de resultados enriquecidos.

<a id="comparativo"></a>
## 8. Comparativo e revisão da CMYK

O [índice interno](README.md) reúne o [plano histórico da escola](update-cmyk-historico.md) e as referências da integração original. Os dados comerciais e os sistemas de atendimento continuam próprios de cada edição.

| Área | Ponto na referência de integração | CMYK na revisão de 28 de dezembro |
| --- | --- | --- |
| Compra ou pedido | Orçamento pelo catálogo, Function e MongoDB | Livro ou kit, mensagem por produto, WhatsApp, e-mail e formulário. Ícone e título do WhatsApp na mesma linha |
| Rotas | Serviços remete ao catálogo | Serviços e catálogo têm finalidades distintas. Cinco apps com rotas próprias |
| Leitura | Categorias agrupadas por assunto | Fundamentos com 23 artigos, Pré-impressão com 12 e Produção gráfica com 7. Todos os títulos têm cartão ou destaque, inclusive sem JavaScript |
| Stories | Faixas e AMP gerado | 42 pares de HTML e JSON a partir dos artigos. As 46 cópias antigas com CSS inválido saíram de `content/public/amp` |
| Formação | 24 aulas da Portaria 671 | [Fechamento de PDF](workshop.md) com oito aulas, leituras, exercícios e certificado local. A rota `/blog/workshop/` integra os sitemaps do site e do blog, o `llms.txt` e a marcação `Course` |
| Conversão e privacidade | Acesso de equipe e integrações próprios | Sem credenciais, dados ou campanhas da outra edição. O certificado dispensa login e o nome permanece em memória |

### Resultados da revisão em Node 26.15.1

- ESLint sem avisos, TypeScript sem diagnóstico, 79 testes locais aprovados e compilação integrada concluída. Os comandos equivalentes foram executados diretamente pelo Node, sem chamar os scripts pelo npm.
- O verificador do export conferiu 466 arquivos de texto, 77 páginas no sitemap da loja, 373 destinos internos, 42 artigos, 20 tutoriais, 86 imagens sociais, os cinco apps e dois kits com oferta. O validador AMP aprovou os 42 Stories, com 187 telas no total.
- Chrome em 390 e 1440 px, com 26 combinações de rota e largura, sem alertas nas regras de acessibilidade verificadas. Também houve conferência do título de WhatsApp em 320 px. O teste percorreu as oito aulas, a recuperação de progresso, a emissão do certificado e o PDF de uma página, sem imprimir fisicamente. As capturas estão em `.build/evidencias-cmyk/depois/`.
- Simulações de compra e falha de formulário, leitura com e sem JavaScript, categorias, Stories, recuperação de carregamento, PDF da lombada, modelagem, imposição e navegação nos dois modos passaram. Não houve envio de pedido, validação em aparelho físico ou publicação.
- A pasta `landing-page/public/games/` estava ausente antes desta revisão. As exclusões preexistentes foram preservadas. A compilação ainda inclui a página antiga de jogo, fora do sitemap. A auditoria de compra e leitura não testa o funcionamento desse jogo.

<a id="capa-dura"></a>
## 9. Workshop de capa dura

A primeira chamada da [home do blog](http://localhost:3001/blog/) leva ao [workshop de capa dura](http://localhost:3001/blog/workshop/capa-dura/). O workshop de PDF continua em `/blog/workshop/`, com o progresso anterior preservado. A trilha, os tutoriais e o rodapé oferecem os dois cursos. Cada um tem oito atividades, oito questões com explicações e um certificado de participação próprio.

O [guia de manutenção](workshop.md) descreve o livro de receitas usado como exemplo, as duas fichas do simulador da aula 4 e os critérios de emissão. A nova página inclui a marcação `Course`, a capa social ilustrada, os links de cada aula, os dois sitemaps e o `llms.txt`.

### Verificação após integrar o segundo workshop

- Node 26.15.1 direto, sem executar npm. Compilação integrada, lint sem avisos, TypeScript e 84 testes locais passaram.
- Export com 469 arquivos de texto, 78 páginas no sitemap, 379 destinos internos, 42 artigos, 20 tutoriais, dois workshops e 87 imagens sociais. Os 42 Stories passaram no validador AMP.
- Chrome em 390 e 1440 px. O teste percorreu as 16 aulas nas duas ordens, recuperou o progresso separado, conferiu o título e gerou cada certificado em uma página de PDF em memória. A auditoria de 28 combinações de rota e largura terminou sem alertas. A home do blog usou 167,2 KiB de scripts comprimidos e o workshop de capa dura, 173,4 KiB, dentro do limite de 180 KiB de cada página.
- A chamada, o acesso direto à aula 4 e a ficha B também foram conferidos em 320 px. Os fluxos de leitura, compra simulada e aplicativos passaram. As verificações usaram larguras simuladas, sem pedidos reais, impressão física ou publicação.

<a id="paginas-aulas"></a>
## 10. Aulas em páginas próprias e revisão do blog

- Os índices dos [dois workshops](workshop.md) apresentam o programa e o acesso ao certificado. Cada uma das 16 aulas tem URL própria, leitura integral, exercício e links para avançar e voltar. O roteiro registra a etapa atual e as concluídas. Os favoritos com os antigos fragmentos continuam úteis. O progresso anterior usa as mesmas chaves.
- O mapa da escola e o do blog incluem os índices e as aulas exportadas. A marcação `Course` liga cada aula à sua página. Cada `LearningResource` identifica a posição no programa e o curso de origem.
- As perguntas gerais passaram da home para [o fim da trilha](http://localhost:3001/blog/trilha/#duvidas). A marcação `FAQPage` acompanha as respostas. A landing e os artigos conservam suas próprias perguntas.
- Na troca de Produção gráfica para Fundamentos, a faixa de Stories e o anúncio compartilhavam uma chave do React. Isso mantinha os quatro Stories anteriores na página. Cada nova troca acrescentava outra fileira. Os componentes agora usam chaves distintas. O [teste da faixa](stories.md#faixa) precisa usar o menu sem recarregar a página, porque a abertura direta já exibia uma fileira.

### Verificação das páginas de aula e do blog

- Com Node 26.15.1 executado diretamente, sem npm, passaram o lint sem avisos, a checagem de tipos, os 85 testes locais e a compilação integrada. O verificador conferiu 506 arquivos de texto, 94 páginas no sitemap, 400 destinos internos, 42 artigos, 20 tutoriais e dois workshops. Os 42 Stories passaram na validação AMP.
- No Chrome a 1366 px, as três trocas de categoria que acumulavam duas, três e quatro fileiras passaram a exibir uma por vez. A auditoria automatizada de 32 combinações de rota e largura terminou sem alertas. Também passaram os testes dos aplicativos e da compra simulada.
- Em 390 e 1440 px, os testes percorreram as 16 aulas e verificaram os favoritos antigos, o simulador, a leitura sem JavaScript e a emissão dos dois certificados em PDF de uma página. Em 320 px, o teste com armazenamento bloqueado confirmou que o progresso dura até recarregar. As verificações foram locais, com larguras simuladas e sem publicação.
- O [teste de carregamento](../blog/tests/cmyk-article-loading.cjs) agora aguarda a mensagem “Carregando artigo” durante a troca de página. Isso evita confundi-la com o contador de tutoriais que ainda pode estar na tela. Os cenários de espera e recuperação após falha passaram nas duas larguras.

<a id="marketing"></a>
## 11. Cidades, conversões e marketing

### P0 · Oferta e medição

- [Cidades](cities.md) passou a usar um único cadastro para os 28 destinos, os sete serviços, o contato e o sitemap. A edição no Decap permite limitar a oferta por local. O conteúdo regional genérico permanece navegável e fora do índice até receber informação própria e aprovação. Os links antigos continuam disponíveis.
- [Decap](marketing.md#cidades-e-decap) mantém o Git Gateway como padrão. Um destino GitHub opcional e explícito habilita o modo OAuth. O botão protegido de Ads Post continua reservado ao modo com Identity. O verificador lê o YAML de administração do export e confere os campos essenciais.
- [Medição](mensuracao.md) centralizada nos dois frontends, com escolha do visitante e uma única tag opcional. Artigos, Stories no visualizador, workshops, apps, produtos, cidades, e-mail, WhatsApp e formulário têm eventos específicos. O envio confirmado recebe um identificador privado. As páginas AMP independentes continuam sem a tag.

### P1 · Revisão e distribuição

- [Marketing](marketing.md) reúne oportunidades do Search Console e o [funil](funil.md) por URL. O relatório distingue interesse, atendimento e venda confirmada. As listas de contatos e transações permanecem fora da publicação. A geração por busca exige escolha da pauta e produz rascunho com capa.
- [Radar](radar.md) reconhece o anunciante das novas buscas e compara o histórico local com as empresas cadastradas no Decap. A amostra existente trouxe cinco peças distintas com todos os termos e duas parciais. Nenhuma conclusão de liderança ou resultado comercial foi inferida.
- [Multicanal](multicanal.md) preparou 42 newsletters e seis adaptações por artigo. Os resultados ficam em `.build/`. O [I/O Guidance](guidance.md#marketing) reúne os procedimentos para a próxima edição.

### Validação local

Node 26.15.1 executado diretamente. Lint sem avisos, TypeScript, 200 testes locais, compilação integrada e validação de 42 Web Stories sem erros AMP. O export contém 508 arquivos de texto verificados, 94 URLs no sitemap e 401 destinos internos conferidos. Foram verificadas as 196 combinações de cidade e serviço e 32 combinações de rota e largura na auditoria, sem alertas.

O Chrome em 390 e 1440 px passou pelos fluxos de contato, navegação, artigos, aulas, certificados e preferências de medição. Houve ainda verificações em 320 px para workshops e newsletter. O teste de medição usou uma tag simulada, sem requisições ao Google. As leituras de API, a geração com IA e os pedidos foram testados com respostas controladas. As credenciais reais, os acessos, a gravação pelo Decap, o envio de mensagens e a publicação ficam para o responsável pela escola.

<a id="janeiro-2027"></a>
## 12. Conferência de janeiro

A primeira rodada da [atualização de janeiro](update-01-2027.md) registrou 209 testes locais, a geração de 42 campanhas e o diretório público com 73 links conferidos. Consulte a [conferência de 2 de janeiro](update-02-01.md#verificacao) para as contagens após a integração do CRM. Hoje o lote de imagens é opcional e separado do build. A [proposta para o manual e os kits](concorrencia/escola-arte-final-br-2027-01-01.md) reúne os resultados das sete pesquisas em português do Brasil. Configure [GA4 e Search Console](google.md) para comparar as hipóteses com os dados da escola. O [login do Decap](decap.md) pode usar o GitHub por OAuth.

## CRM da escola

A CMYK incorpora a interface de atendimento, o Centro de Inteligência e as ferramentas para campanhas. Com `npm run dev` na raiz, abra [Meu dia](http://localhost:3000/dashboard/). A prévia funciona sem MongoDB, chaves manuais ou contatos fictícios. Ao pesquisar anúncios, salva o resultado localmente. A fila pode estar vazia.

- No [Centro de Inteligência](http://localhost:3000/dashboard/inteligencia), localize um dos seis segmentos da escola, a pergunta de diagnóstico, a demonstração e a oferta.
- Em [Anúncios](http://localhost:3000/dashboard/ads), escolha uma referência do histórico ou faça uma busca e clique em **Gerar meu anúncio**. Confira o [roteiro de transferência da pesquisa](update-01-2027.md#pesquisa-e-criação-de-anúncios-no-crm). Em [Imagens para redes](http://localhost:3000/dashboard/redes), selecione um artigo ou abra `/dashboard/redes/<slug>`. As artes são geradas no navegador da equipe. Os Stories e o compartilhamento de links permanecem no blog público.

O build inclui as telas do painel. Consulte a [configuração de produção](../crm/README.md) antes de habilitar o acesso por `/login`. A escola decide separadamente se deseja encaminhar contatos ao CRM. Siga o [roteiro de janeiro](update-01-2027.md#centro-de-inteligência-e-limites-de-acesso) para validar a separação entre prévia, sessão autenticada e informações públicas em cada edição.
