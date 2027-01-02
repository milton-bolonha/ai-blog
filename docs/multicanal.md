# Do artigo à newsletter e às redes sociais

O gerador prepara uma newsletter e seis versões sociais para cada artigo público da escola. Trabalha com o Markdown local, sem IA externa, conta de e-mail, acesso às redes sociais ou envio de mensagens. A equipe decide o que distribuir.

## Sumário

1. [Gerar os materiais](#gerar)
2. [Conferir a newsletter](#newsletter)
3. [Revisar as redes sociais](#redes)
4. [Acompanhar os resultados](#resultados)
5. [Manter o gerador](#manutencao)
6. [Baixar e compartilhar imagens pelo CRM](#imagens)
7. [Gerar e verificar o lote local](#lote)

<a id="gerar"></a>
## Gerar os materiais

A equipe baixa as artes pelo [CRM](#imagens). O navegador compõe as imagens quando você pede, sem lote prévio. Quem lê o blog continua vendo os Stories e pode compartilhar o link do artigo.

Para a equipe, use o [ambiente do projeto](../README.md#inicio) e rode na raiz o comando correspondente à tarefa.

| Objetivo | Comando |
| --- | --- |
| Preparar newsletter e textos sociais de um artigo | `npm run multicanal -- calcular-lombada-de-livro` |
| Preparar newsletter e textos sociais de cada artigo público | `npm run multicanal` |
| Incluir as artes de um artigo a partir do export atual | `npm run multicanal:imagens -- calcular-lombada-de-livro` |
| Incluir as artes do acervo a partir do export atual | `npm run multicanal:imagens` |
| Verificar o lote completo de imagens | `npm run test:campanhas` |
| Conferir a ajuda | `npm run multicanal -- --help` |

O comando usa [os posts](../content/posts/) e a origem HTTPS do [cadastro público](../content/settings/business.json). O artigo precisa ter `layout: post`, `draft: false`, título, data de publicação já alcançada e uma abertura ou descrição utilizável. A rotina exclui páginas, textos privados, rascunhos, categoria `Hide`, artigos com `published: false` e publicações futuras.

A saída fica em `.build/multicanal/<slug>/`, fora do diretório público da Netlify. O arquivo `.build/multicanal/rodada.json` informa a data, o domínio e os artigos processados na última execução bem-sucedida. Use essa lista para verificar o lote atual. A rotina mantém pastas de rodadas antigas, inclusive se um artigo sair do ar. Confira a disponibilidade da página antes de distribuir a campanha.

| Arquivo por artigo | Conteúdo |
| --- | --- |
| `newsletter.html` | E-mail responsivo, com a identidade da escola e prévia oculta para a caixa de entrada |
| `newsletter.txt` | Versão de texto simples com os mesmos destinos |
| `canais.md` | Assunto, prévia, textos para copiar e orientações sobre os recursos visuais |
| `canais.json` | Versão estruturada com URLs, conteúdo da newsletter e campos de cada canal |

Ao repetir o comando, os arquivos da campanha indicada serão substituídos. Guarde ajustes manuais em outro local ou revise o artigo de origem antes de gerar novamente. Não inclua os materiais gerados no repositório.

<a id="newsletter"></a>
## Conferir a newsletter

1. Abra `canais.md` e confira o assunto e a prévia. No JSON, esses campos são `newsletter.subject` e `newsletter.preheader`.
2. Leia o HTML e o texto simples. O título e a descrição vêm da postagem. A abertura e os destaques reaproveitam os [resumos editoriais dos Stories](stories.md). Revise a autonomia dos trechos, principalmente quando um exemplo depende da seção anterior. Para ajustar um resumo específico, confira `storyHighlights` no [leitor de seções](../blog/src/lib/prompt-digestion/lib/storySections.js).
3. Confira a primeira pergunta e resposta do artigo, caso existam. Valide a chamada para leitura, o Story e o aplicativo opcional da [trilha](../content/trilha-arte-final.json). No exemplo da lombada, a ação prática abre a calculadora do app Livro.
4. Confirme a publicação do artigo e dos recursos no domínio correto. Os links são montados a partir dos arquivos locais, sem consultar o site publicado.
5. Se a equipe optar por enviar, importe as duas versões para a plataforma escolhida. Configure remetente, lista de inscritos, rodapé e mecanismo de descadastro. Revise a renderização em clientes de e-mail reais antes da distribuição.

<a id="redes"></a>
## Revisar as redes sociais

| Canal | O que o gerador entrega |
| --- | --- |
| LinkedIn | Abertura, pontos do artigo, sugestão prática e endereço da capa social |
| Instagram | Legenda, hashtags das tags existentes, textos do carrossel e URL para o perfil ou adesivo |
| WhatsApp | Pergunta e resposta ou uma introdução curta, com o link do artigo |
| Facebook | Pergunta, explicação e convite para continuar a leitura |
| YouTube Shorts | Narração dividida por cenas e texto para a descrição |
| Pinterest | Título, descrição, URL da imagem vertical e destino |

As peças de texto se baseiam no conteúdo publicado. A capa horizontal e o pôster vertical usam os recursos sociais do build. Para compor os cartões com texto e identidade da escola, use [a exportação de imagens](#imagens). O roteiro de Shorts ainda requer gravação ou montagem de vídeo.

<a id="resultados"></a>
## Acompanhar os resultados

Os parâmetros de campanha identificam a entrada vinda dos materiais externos. Preserve-os ao copiar as URLs.

| Parâmetro | Valor |
| --- | --- |
| `utm_source` | `newsletter`, `linkedin`, `instagram`, `whatsapp`, `facebook`, `youtube` ou `pinterest` |
| `utm_medium` | `email` ou `social` |
| `utm_campaign` | Slug do artigo |
| `utm_content` | `article` para o artigo, `practice` para o aplicativo ou `story` para o Story |

Compare as visitas por origem e campanha com os contatos confirmados. Uma URL identificada permite reconhecer uma entrada quando a mensuração está ativa. A confirmação de venda depende dos registros comerciais. Não coloque nome, telefone, e-mail ou identificador de cliente nos parâmetros.

<a id="manutencao"></a>
## Manter o gerador

O [comando local](../.workspace/scripts/multicanal.cjs) lê o acervo, confere a elegibilidade e grava os arquivos. A [composição editorial](../.workspace/scripts/multicanal-editorial.cjs) adapta os textos, monta o HTML e identifica os links. Para artigos regionais, as chamadas de leitura acompanham o idioma configurado em `adsLanguage` e `adsMarket`.

Os [testes do gerador](../blog/tests/multicanal.test.cjs) fazem parte de `npm run test:local`. Eles cobrem a seleção por data e visibilidade, os metadados da campanha, o bloqueio a caminhos inválidos, os textos tratados como dados e a ausência de chamadas externas.

<a id="imagens"></a>
## Baixar e compartilhar imagens pelo CRM

1. Rode `npm run dev` na raiz e abra [Imagens para redes](http://localhost:3000/dashboard/redes). Busque um artigo por título ou slug. Para ir direto a uma leitura, use `/dashboard/redes/<slug>`, como no [exemplo da lombada](http://localhost:3000/dashboard/redes/calcular-lombada-de-livro). No site publicado, a equipe entra por `/login` após a [ativação do CRM da escola](../crm/README.md).
2. Escolha o formato. Percorra a prévia e baixe o PNG atual. Nas sequências, o ZIP contém as telas numeradas e `legenda.txt`. Para uma única arte, **Resumo** reúne o título e os principais tópicos.
3. Copie a legenda com o endereço do artigo. Em aparelhos compatíveis, use o compartilhamento de uma ou de todas as imagens e escolha o aplicativo. O destino pode aceitar apenas parte dos formatos. Se o botão não aparecer, baixe os PNGs e anexe-os na ordem. Instagram, Facebook ou LinkedIn recebem o conteúdo pelo aplicativo escolhido. Quem publica é a pessoa que confirma o envio.

| Uso | Tamanho em pixels | Sugestão |
| --- | --- | --- |
| Carrossel | 1080 × 1350 | Mostrar a pergunta na capa e demonstrar cada passo nas telas seguintes. |
| Quadrado | 1080 × 1080 | Adaptar a sequência a um feed quadrado. |
| Story | 1080 × 1920 | Enviar telas verticais mantendo livres as áreas de interface. |
| Resumo | 1080 × 1350 | Divulgar em uma imagem o que o leitor vai aprender. |

<a id="lote"></a>
## Gerar e verificar o lote local

`npm run build` exporta o site com suas capas e Stories. Nenhum build local, da Netlify ou da CI gera o lote de campanhas. A etapa opcional da equipe usa `@napi-rs/canvas`, a fonte Inter e imagens locais. O desenho é compartilhado com o editor do CRM. A geração em lote dispensa Chrome, contas sociais e IA.

1. Confira se o último export integrado corresponde à edição e às leituras atuais. Rode `npm run build` se ele estiver ausente ou desatualizado. Refaça o export quando mudar o conteúdo ou a identidade.
2. Para um artigo, rode `npm run multicanal:imagens -- calcular-lombada-de-livro`. Troque o slug pelo desejado. O comando gera a newsletter, os textos e quatro ZIPs em `.build/multicanal/<slug>/imagens/`, inclusive um para o resumo. A newsletter e os textos ficam um nível acima. Uma execução por slug preserva o índice do último lote completo.
3. Para o acervo inteiro, rode `npm run multicanal:imagens`. O manifesto `.build/multicanal/imagens.json` registra o lote concluído. Mesmo que existam diretórios antigos, apenas os slugs do manifesto pertencem a essa rodada.
4. Depois do lote completo, rode `npm run test:campanhas`. O [verificador](../.workspace/scripts/verify-campaigns.cjs) confere o domínio, a cobertura dos Stories, a integridade dos ZIPs, o link na legenda e a presença, assinatura e dimensões de cada PNG. Se você alterou só um artigo, gere o lote completo antes de validar o conjunto.

O arquivo `campanha.json` guarda a assinatura dos insumos e de cada ZIP. Se o texto, o Story, as imagens, a marca, a fonte ou o renderizador mudarem, ou um pacote falhar na verificação, a próxima execução de `npm run multicanal:imagens` recompõe a campanha afetada. O lote pode reaproveitar pacotes íntegros e atuais. Os ZIPs permanecem fora da pasta publicada.

O [compositor](../blog/src/lib/social-cards.mjs) usa os mesmos dados de Story no navegador e no [lote local](../.workspace/scripts/multicanal-imagens.cjs). Edite `storyHighlights` com a chave igual ao subtítulo do artigo para mostrar um exemplo curto em cada quadro. Confira o [exemplo da lombada](../content/posts/calcular-lombada-de-livro.md). Mantenha a unidade de medida e o contexto. O editor do painel usa o índice de títulos e slugs em `/blog/amp/indice-social.json`. O artigo e o leitor de Stories ficam livres da interface de geração de artes. Não há credencial social, disparo automático nem cópia dos ZIPs no site.

Na primeira verificação da CMYK, o Node 26.15.1 gerou materiais para 42 artigos. O Chrome local, sem rede, abriu os 42 HTMLs em 320, 390 e 1440 px sem transbordamento horizontal. As 178 referências a páginas e imagens conferidas por largura apontavam para o export local. A entrega em caixas de e-mail e a publicação em redes sociais continuam sob controle da equipe.
