# Plano de atualização da loja Arte Finalista na branch `cmyk`

> Arquivo de planejamento da escola em `950ed91:docs/update-cmyk-historico.md`. As caixas de seleção e as referências técnicas abaixo representam a situação anterior. Consulte a [entrega CMYK](update.md) para o estado atual. Os caminhos que só existiam na outra edição aparecem como texto.

Roteiro anterior. Consulte o [inventário de transferência](update-01-2027.md#inventário-técnico) e o [diário por edição](update-02-01.md) para continuar o trabalho na Ponto e no Boiler.

**Estado — somente planejamento.** A branch de destino ainda precisa ser inventariada. Este plano usa a implementação da Ponto Digital Ribeirão como referência técnica e o histórico da loja como referência editorial. Nenhuma etapa abaixo foi executada na `cmyk`.

O objetivo é facilitar a compra do livro **Arte-Final para Designers — Manual de Impressão Digital e Offset** e dos kits. Quem chega por um artigo deve conseguir entender uma dúvida de produção gráfica, praticar em um app, continuar estudando ou escolher a oferta adequada.

## Sumário

1. [O que preservar e o que adaptar](#escopo)
2. [Inventário e proteção da loja](#inventario)
3. [Estrutura do projeto e publicação](#estrutura)
4. [Landing, catálogo e apps](#loja)
5. [Blog, trilha e leituras relacionadas](#leitura)
6. [Web Stories e imagens](#stories)
7. [SEO, medição e anúncios](#seo)
8. [Formulário, CRM e dados privados](#pedidos)
9. [Testes de aceite](#testes)
10. [Entrega e reversão](#entrega)

<a id="escopo"></a>
## 1. O que preservar e o que adaptar

| Área | Reaproveitar da Ponto | Preservar ou confirmar na loja |
| --- | --- | --- |
| Marca | Configuração central de domínio, geração de imagens e componentes responsivos | Escola de Artes Gráficas e Design, Instituto Organizacionista, capa, tipografia, cores, ilustrações e voz editorial |
| Conversão | Cartões, comparação de opções, CTA contextual e confirmação de envio | Livro, kits, conteúdo de cada oferta, preços, entrega, formas de pagamento e canal de compra vigentes |
| Aprendizado | Trilha, tutoriais, recomendações, leitor de stories e estrutura do workshop | Acervo gráfico, ordem pedagógica, apps e direitos de uso dos materiais |
| Operação | Publicação isolada, rascunhos protegidos, testes e controles de acesso | Domínio, equipe, contas, solicitações e integrações exclusivas da loja |

Não transportar textos, catálogos, depoimentos, dados cadastrais, horários, palavras-chave, aulas da Portaria 671, contatos, credenciais ou IDs de medição da Ponto. O bundle de referência permanece somente para consulta.

<a id="inventario"></a>
## 2. Inventário e proteção da loja

- [ ] Antes de editar, registrar quais pastas e comandos a `cmyk` usa, a versão publicada que permite voltar atrás, os arquivos de origem, o diretório publicado e as Functions ativas. Trabalhar em uma prévia isolada da loja.
- [ ] Listar URLs por tipo, status, canônica, título, imagem e links de entrada. Incluir artigos, categorias antigas, páginas comerciais, apps, feeds, sitemaps, AMP e URLs com tráfego. Confirmar o domínio histórico `arte.instituto.app` e a versão preferida do endereço.
- [ ] Conferir a referência histórica de 42 artigos contra os Markdown atuais. Separar publicados, agendados e rascunhos. Registrar slug, categoria, nível, tutorial, app, kit e capa. Não fixar 42 no gerador nem excluir conteúdo que surgiu depois.
- [ ] Fotografar os fluxos de leitura e compra em celular e desktop. Guardar os preços, textos dos botões, itens dos kits, links e mensagens atuais. Registrar o destino real de cada pedido sem expor os dados dos compradores.

**Conclusão da etapa** — cada URL atual terá um destino definido. Ausências de informação comercial ficam pendentes de confirmação antes de mudar a oferta.

<a id="estrutura"></a>
## 3. Estrutura do projeto e publicação

1. Comparar o `package.json` da raiz, workspaces, lockfiles, versões de Node e Next, aliases, scripts, CI e Netlify. Hoje a Ponto usa `blog` e `landing-page` como workspaces e o CRM separado. Se a loja ainda usar `core`, tratar a renomeação (`estudo-core-para-blog.md`) como uma etapa própria. Manter a rota pública `/blog/`.
2. Adaptar ponto-workspace.cjs (`../.workspace/scripts/ponto-workspace.cjs`), [build-site.cjs](../.workspace/scripts/build-site.cjs) e [stage-blog.cjs](../.workspace/scripts/stage-blog.cjs) para um diretório gerado exclusivo da loja. Conferir a lista de fontes, cópias de assets, links de dependências, arquivos da trilha, capas e regras de limpeza. Preservar o diretório original e o bundle.
3. Separar as verificações comuns das regras de marca em verify-ponto.cjs (`../.workspace/scripts/verify-ponto.cjs`). O verificador atual rejeita termos legítimos da loja, como arte-final, kits e apps. Criar uma lista de rotas e termos próprios da loja e detectar resquícios da Ponto. Manter os testes de links, imagens, metadados, recomendações e privacidade.
4. Conferir [generate-sitemap.js](../.workspace/scripts/generate-sitemap.js). O filtro atual exclui toda a árvore `/apps/`. Liberar individualmente as ferramentas públicas relevantes. Manter excluídos testes, áreas internas e arquivos privados. Revisar redirecionamentos em [netlify.toml](../netlify.toml), servidor local e configuração dos dois Next.
5. Manter o desenvolvimento separado em 3000 para a loja e 3001 para o blog. Usar 3002 apenas se houver painel ou prévia que exija essa porta. Confirmar que o build da raiz publica um único blog e que os links funcionam também fora do servidor de desenvolvimento.

**Conclusão da etapa** — a cópia isolada compila com a identidade e as rotas da loja. O verificador reconhece o livro e falha ao encontrar conteúdo de controle de ponto.

<a id="loja"></a>
## 4. Landing, catálogo e apps

- [ ] Preservar a abertura com capa, animações, títulos sem cortes e botões de compra. Conferir o menu Início, Manual, Depoimentos, Apps Pedagógicos e Preço. Manter catálogo e blog acessíveis pelo rodapé. Usar apenas depoimentos reais autorizados.
- [ ] Manter os apps depois de **O que você vai dominar** e antes das ofertas. Reaproveitar os componentes responsivos com as cores da loja. Rever o peso das imagens, o efeito horizontal no desktop, a rolagem natural no celular, a preferência por movimento reduzido e o foco por teclado.
- [ ] Preservar as rotas individuais em `/apps/`, sem tela de escolha nem alternador interno. Confirmar as URLs da OP, contêiner e lombada, com acesso direto pela home. Verificar imposição, modelagem e dimensões do livro no catálogo. Para itens incluídos em kits, mostrar o CTA da oferta correspondente. Ocultar um link não restringe o acesso a um arquivo público.
- [ ] Colocar o **Kit Premium** no centro em telas largas. Apresentar o preço uma vez em cada cartão e nomear os botões pelo produto. No celular, manter identificação e comparação fáceis. Conferir o caminho de compra do exemplar avulso e de cada kit.
- [ ] Mapear catálogo, serviços e páginas antigas antes de mesclar qualquer rota. Se duas páginas atenderem à mesma intenção, reunir as informações úteis, atualizar links internos e aplicar um 301 para o equivalente. Se houver um serviço gráfico próprio, manter a página e seu caminho de contato.

| Exemplo de entrada | Continuação esperada |
| --- | --- |
| Artigo sobre ordem de páginas | Tutorial de boneco de papel, recurso de imposição e capítulo correspondente do livro |
| Tutorial de lombada | Calculadora de lombada e link para o manual |
| CTA do Kit Premium | `/contato/?produto=kit-premium` com a oferta selecionada e mensagem editável |
| CTA do Kit Completo | `/contato/?produto=kit-completo` com a mensagem específica desse kit |

Confirmar os slugs existentes antes de adotar os exemplos. Um contato iniciado representa uma intenção de compra. Registrar venda apenas quando houver confirmação da transação.

<a id="leitura"></a>
## 5. Blog, trilha e leituras relacionadas

1. Usar um arquivo próprio da loja no formato de `content/trilha-ponto-digital.json` da Ponto. Adaptar [reading-trail.cjs](../blog/src/lib/reading-trail.cjs) para os níveis básico, intermediário e avançado. Manter anterior, próximo, sugestão rotativa e links de prática associados ao tema de cada artigo.
2. Adaptar [category-groups.cjs](../blog/src/lib/category-groups.cjs). Reunir Acabamento e Imposição em Fundamentos no menu. Conferir o destino antigo de Livros e reclassificar o artigo pelo assunto. Menus, destaques, arquivos, feeds e links de categoria devem usar a mesma classificação. Redirecionar somente rotas que deixarem de existir.
3. Manter o CTA **Kit Arte Finalista** para a landing, a trilha no menu e os tutoriais acessíveis pela trilha e pelo endereço próprio. Preservar a sequência de tutoriais ao entrar com `#tutorial`. Conferir sumário, tabelas em telas estreitas, compartilhamento, foco e menu móvel.
4. Integrar [post-recommendations.cjs](../blog/src/lib/post-recommendations.cjs), [PostRightColumn.js](../blog/src/components/PostRightColumn.js) e [PostReadingPath.js](../blog/src/components/PostReadingPath.js) juntos. Reservar o artigo atual, destinos do corpo, recursos, anteriores e próximos das duas sequências e a sugestão rotativa. Usar a mesma categoria pública, priorizar material recente e reduzir a lista quando faltarem destinos únicos. Preservar âncoras de seções. Exibir a coluna à direita no desktop e após a trilha no celular.
5. Se a loja oferecer um workshop, preparar uma proposta de fechamento de PDF para impressão, com aulas, exercícios e critérios próprios. A estrutura de progresso local e certificado pode ser aproveitada após revisão editorial. Usar chaves de armazenamento exclusivas da loja. Não anunciar certificado nem publicar chamadas antes de aprovar o conteúdo.

**Conclusão da etapa** — todo artigo público pode ser alcançado, nenhum rascunho aparece e trocar a sequência não repete recomendações nem apaga a trilha.

<a id="stories"></a>
## 6. Web Stories e imagens

- [ ] Adaptar [post-image.cjs](../blog/src/lib/post-image.cjs), o gerador de capas e [ampStories.js](../blog/src/lib/prompt-digestion/bin/ampStories.js). Substituir os caminhos de imagens `/ponto/` por referências da loja. Garantir descrições, recortes legíveis, pôster vertical, logo e cartão social de 1200 × 630 por publicação ou alternativa aprovada.
- [ ] Gerar o AMP e o JSON do leitor a partir dos mesmos tópicos. Havendo uma só imagem, variar o enquadramento e o texto de cada tela conforme os títulos do artigo. Conferir contraste, limites de texto, tempo de leitura e botão para o artigo completo.
- [ ] Aplicar as regras de stories.md (`stories.md`). Faixa após os destaques, sem cabeçalho visual, até 20 itens sem repetir os destaques, setas nas extremidades quando houver rolagem. No leitor integrado, continuar conforme a lista de origem. No AMP avulso, manter o link para o próximo story e respeitar os controles nativos do visualizador.
- [ ] Regenerar todos os stories sem editar HTML antigo à mão. Usar `/blog/amp/boneco-de-papel-ordem-das-paginas.stories.amp.html` como caso de regressão. Verificar o CSS do título, ausência de `!important`, atributos obrigatórios, URL canônica, autoria, pôster, link seguinte e sitemap. Validar cada documento com o validador AMP.

<a id="seo"></a>
## 7. SEO, medição e anúncios

| Frente | Trabalho previsto | Aceite |
| --- | --- | --- |
| Domínio e identidade | Centralizar a origem pública como em [business.json](../content/settings/business.json). Revisar marca, favicon, logotipo, e-mail, rodapé, política e prévias de compartilhamento | Nenhum domínio, telefone, endereço ou texto de oferta da Ponto |
| Páginas e busca | Títulos, descrições, H1, canônicas, OG, Twitter, breadcrumb, imagens, RSS, robots e sitemaps. Preservar os slugs com tráfego | Cada URL indexável funciona, aparece uma vez no mapa adequado e aponta à versão correta |
| JSON-LD | Usar organização e site comuns, artigos com autoria, listas nas coleções, livro com seus dados reais e ofertas coerentes com a vitrine | Preços e moeda conferem. Sem ISBN inventado, avaliações fictícias ou promessas de destaque no Google |
| Dados locais | Tornar endereço, área atendida e horários opcionais em business-location.cjs (`../landing-page/src/lib/business-location.cjs`) | Usar somente informações verificadas da operação da loja. Evitar publicar dados pessoais ou endereço de outra marca |
| GTM e GA4 | Adaptar analytics-tags.cjs (`../.workspace/scripts/analytics-tags.cjs`) ao build da loja. Começar com medição desativada até confirmar o contêiner próprio. Definir eventos para escolha de produto, abertura de app e pedido confirmado | Uma carga por documento, uma visualização por navegação, sem valores dos campos. Excluir login, painel, rascunhos e HTML AMP da etiqueta web |
| Microsoft Clarity | Manter `clarityProjectId` vazio até confirmar o projeto e revisar o consentimento da loja. Mascarar formulários, dados de pedidos, exercícios e certificados | Uma instalação por documento público, sem duplicação pelo GTM. Testar o mascaramento e as mesmas exclusões das tags do Google |
| AdSense | Compartilhar a validação dos IDs, a unidade responsiva, o script e `ads.txt`. Manter `adsEnabled: false` na entrega | Sem chamadas, títulos ou espaços vazios quando desligado. Simular bloqueio e falta de preenchimento sem atingir a rede real |

Prever um espaço antes do rodapé da landing, dois na home do blog, um na categoria, dois na coluna de relacionados e um ao fim do post. Manter a inserção no texto opcional. Evitar anúncios no formulário, na escolha do kit e na interface dos apps. Revisar consentimento e privacidade antes de ativar qualquer serviço de terceiros. Consultar o procedimento da Ponto (`../README.md`) apenas para a mecânica de instalação e teste.

<a id="pedidos"></a>
## 8. Formulário, CRM e dados privados

**Dependência comercial** — identificar como a loja recebe pedidos hoje. Manter esse canal funcionando até que o substituto tenha sido validado. A Ponto recebe pedidos diretamente no MongoDB e não envia avisos automáticos por e-mail.

- [ ] Se o fluxo atual for mantido, portar o preenchimento por produto e a confirmação de sucesso para esse canal. Testar a troca de oferta, o texto editável, a falha de rede, a tentativa repetida e a alternativa de contato.
- [ ] Adaptar o honeypot (`form.md`) ao canal da loja. Confirmar que o campo fica fora da navegação por teclado e que o envio bloqueado não vira pedido nem conversão. Planejar o CAPTCHA separadamente quando houver um provedor definido.
- [ ] Se houver adoção do CRM, seguir form.md (`form.md`), crm.md (`crm.md`) e autenticação (`../crm/AUTH.md`) com recursos próprios da loja. Adaptar catálogo, mensagens, assuntos aceitos no servidor e no navegador, nome da aplicação e identificação do banco. Não reutilizar a base, contas, sessões, passkeys ou registros da Ponto.
- [ ] Configurar projeto, origem, Identity por convite, banco exclusivo e permissões mínimas. Manter segredos somente no servidor. Validar origem, limites, campos permitidos, proteção contra spam, repetição de envios e logs sem conteúdo pessoal. O endpoint `/receber/contato` depende do CRM habilitado. Não apontar a loja para ele antes da validação.
- [ ] Conferir que login e painel ficam sem indexação, publicidade, coleta e dados no HTML. Sem sessão válida a API privada deve recusar o acesso. Manter a prévia protegida de rascunhos mesmo se o CRM ficar fora da publicação. Hoje a Function de prévia também está em `crm/netlify/functions`.

<a id="testes"></a>
## 9. Testes de aceite

Os comandos abaixo são referências do projeto atual para adaptar à loja. Executá-los na fase futura, em ambiente isolado, sem acionar pedidos, anúncios ou métricas reais.

| Verificação | Critério de aprovação |
| --- | --- |
| `npm run test:repo` e `npm run build:site` | Validações adaptadas à loja passam. Sem material privado, links quebrados, rotas duplicadas ou assets faltantes |
| `npm run stories:check -- --build` | Todos os AMP gerados passam, inclusive o exemplo do boneco de papel |
| Celular 390 px, desktop 1440 px e teclado | Menu, CTA, comparativo, animações, faixa de stories, tabelas e coluna de relacionados utilizáveis sem sobreposição ou rolagem indevida |
| Percurso editorial | Abrir por busca, categoria, trilha e tutorial. Percorrer anterior e próximo, validar recomendações únicas e o link para o app ou kit |
| Compra | Simular cada oferta com sucesso, falha e repetição. O produto acompanha a mensagem, só uma confirmação gera o evento e nenhum dado pessoal entra na medição |
| Privacidade e desempenho | Verificar HTML, arquivos exportados e rede. Comparar peso das imagens, estabilidade e tempo de resposta com a referência inicial. Testar scripts bloqueados |
| `npm run build` e testes do CRM, se adotado | Site, painel e Functions compatíveis com o projeto da loja. Validar permissões e isolamento em ambiente de teste |

<a id="entrega"></a>
## 10. Entrega e reversão

1. Entregar para revisão uma prévia com inventário de URLs, capturas antes e depois, resultados dos testes e lista das integrações que permanecem desligadas.
2. Liberar primeiro a estrutura e a leitura. Conferir o fluxo de venda antes de trocar o recebimento de pedidos. Habilitar medição e publicidade em etapas independentes com os IDs da loja.
3. Após autorização de publicação, conferir home, ofertas, contato, apps, artigo, AMP e redirecionamentos no domínio real. Acompanhar a indexação das URLs antigas e novas.
4. Se houver perda de pedidos, vazamento de conteúdo privado ou quebra de rotas relevantes, restaurar a última publicação funcional da loja e o canal anterior. Preservar os pedidos já recebidos e reconciliar as entradas antes de retomar a mudança.
