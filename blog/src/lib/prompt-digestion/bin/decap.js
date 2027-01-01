const { markets, marketName } = require("../../ads-post/settings.cjs");
const countryOptions = markets.map(value => ({ value, label: marketName(value) + " (" + value + ")" }))
  .sort((a, b) => a.label.localeCompare(b.label, "pt-BR"));

const { sourceLabels: adsSources } = require("../../ads-post/source-catalog.cjs");
const { services: cityServices } = require("../../../../../landing-page/content/cities.json");
const { pricingSection } = require("../../../../../landing-page/content/home/pricing.json");
const selectOptions = items => JSON.stringify(items.map(({ id, name }) => ({ label: name, value: id })));
const cityProducts = [
  { id: "arte-final-para-designers", name: "Arte-Final para Designers" },
  ...pricingSection.plans.map(({ slug, name }) => ({ id: slug, name })),
];

const adsFields = (indent) => [
  '{ label: "Modo", name: mode, widget: select, default: auto, options: [{ label: "Automático sem título", value: auto }, { label: "Tema", value: theme }, { label: "Título fixo", value: fixedTitle }, { label: "Apenas sugestões", value: suggestOnly }] }',
  '{ label: "Título fixo", name: title, widget: string, required: false, hint: "No modo Título fixo, informe de 5 a 140 caracteres." }',
  '{ label: "Tema", name: theme, widget: string, required: false, hint: "No modo Tema, informe de 3 a 100 caracteres." }',
].map(field => " ".repeat(indent) + "- " + field).join("\n");

// O Gateway resolve o repositório no projeto da Netlify. Nunca deduzir outro destino
// a partir do nome histórico usado pelo atualizador do blog.
function editorialBackend(siteUrl, repo) {
  const backend = { name: "git-gateway", branch: "cmyk" };
  if (repo) {
    if (!/^[a-z0-9][a-z0-9-]{0,38}\/[a-z0-9_][a-z0-9_.-]{0,99}$/i.test(repo) || /\.git$/i.test(repo)) {
      throw new Error("DECAP_GITHUB_REPO deve conter proprietário/repositório da escola.");
    }
    Object.assign(backend, { name: "github", repo, site_domain: new URL(siteUrl).hostname });
  }
  return JSON.stringify(backend);
}

function mediaLibrary(name, key) {
  const cloud_name = String(name ?? "").trim();
  const api_key = String(key ?? "").trim();
  if (!cloud_name || !api_key) return "";
  return "media_library: " + JSON.stringify({ name: "cloudinary", config: { cloud_name, api_key } });
}

const decapConfig = (
  _gitRepo,
  siteUrl,
  cloudName,
  cloudApiKey,
  markLogo,
  nextVersion,
  version,
  githubRepo = process.env.DECAP_GITHUB_REPO
) => `backend: ${editorialBackend(siteUrl, githubRepo)}

media_folder: "content/public/posts"
public_folder: "/blog/posts"
${mediaLibrary(cloudName, cloudApiKey)}

publish_mode: simple

logo_url: ${JSON.stringify(markLogo ?? "")}

slug:
  encoding: "ascii"
  clean_accents: true

collections:
  - name: post
    label: Posts
    folder: content/posts
    label_singular: Post
    view_groups:
      - label: Authors
        field: author
      - label: Featured Post
        field: featuredPost
      - label: Categories
        field: categories
    view_filters:
      - label: Drafts
        field: draft
        pattern: true
    sortable_fields: ['date', 'title']
    description: >
      Markdown posts.
    create: true
    slug: "{{slug}}"
    fields:
      - { label: "Title", name: "title", widget: "string", required: true }
      - {
          label: "Publish Date",
          name: "date",
          widget: "datetime",
          format: "YYYY-MM-DDTHH:mm:ssZ",
          hint: "O horário local do navegador será salvo com o fuso.",
          required: true,
        }
      - { label: "Author", name: "author", widget: "string", default: "Redação Arte-Final" }
      - { label: "Tipo de autor", name: "authorType", widget: "select", options: ["Organization", "Person"], default: "Organization" }
      - {
          label: "Categories",
          name: "categories",
          widget: "select",
          multiple: true,
          min: 1,
          options: ["Fundamentos", "Pré-impressão", "Produção gráfica", "Acabamento", "Imposição"],
          required: true,
        }
      - { label: "Tags", name: "tags", widget: "list" }
      - { label: "Descrição para busca", name: "description", widget: "text" }
      - { label: "Texto alternativo da imagem", name: "imageAlt", widget: "string", required: false }
      - label: "Perguntas frequentes"
        name: "faq"
        widget: "list"
        required: true
        min: 1
        fields:
          - { label: "Pergunta", name: "question", widget: "string" }
          - { label: "Resposta", name: "answer", widget: "text" }
      - {
          label: "Featured Image",
          name: "image",
          widget: image,
          required: true,
        }
      - {
          label: "Featured Post",
          name: "featuredPost",
          widget: "boolean",
          default: false,
        }
      - {
          label: "Draft Mode",
          name: "draft",
          widget: "boolean",
          default: true,
        }
      - { label: "Body", name: "body", widget: "markdown", required: true }
      - { label: "Type", name: "layout", widget: "hidden", default: "post" }
      - { label: "Solicitação Ads Post", name: "adsRequest", widget: "hidden", required: false }
      - { label: "País da pesquisa", name: "adsMarket", widget: "hidden", required: false }
      - { label: "Idioma do artigo", name: "adsLanguage", widget: "hidden", required: false }
  - name: pages
    label: Pages
    label_singular: "Page"
    folder: content/pages
    create: true
    # adding a nested object will show the collection folder structure
    slug: "{{slug}}"
    fields:
      - { label: "Title", name: "title", widget: "string", required: true }
      - { label: "Body", name: "body", widget: "markdown", required: true }
      - { label: "Type", name: "layout", widget: "hidden", default: "page" }
      - {
          label: "Publish Date",
          name: "date",
          widget: "datetime",
          format: "YYYY-MM-DDTHH:mm:ssZ",
          required: true,
        }
      - { label: "Description", name: pageDescription, widget: "string" }
  - name: "ai_drafts"
    label: "Prompts"
    folder: "content/ai_drafts"
    create: true
    editor:
      preview: false
    slug: "{{slug}}"
    fields:
      - { label: "Prompt Name", name: "title", widget: "string", required: true }
      - { label: "Web Scraping URL Links", name: "linkAiDraft", widget: "list", required: false, hint: https://someportal.com/breaking-news-today, fields: [{ label: "Link", name: "linkUrl", widget: "string" }] }
      - { label: "Author", name: "author", widget: "relation", collection: "ai_authors", search_fields: ["title"], value_field: "title", display_fields: ["title"] }
      - { label: "Use Author's Prompt", name: "authorsPrompt", widget: "boolean", default: true, required: false }
      - { label: "Use Universal Prompt", name: "universalPrompt", widget: "boolean", default: true, required: false }
      - { label: "Main Prompt", name: "body", widget: "markdown", required: false }
      - { label: "Main Image Prompt", name: "main_image_prompt", widget: "markdown", required: false }
      - { label: "Additional Image Prompts", name: "additional_image_prompts", widget: "list", required: false, fields: [{ label: "Image Prompt", name: "image_prompt", widget: "markdown" }] }
      - { label: "Category", name: "category", widget: "string", required: false }
  - name: "ai_authors"
    label: "Authors"
    folder: "content/ai_authors"
    create: true
    editor:
      preview: false
    slug: "{{slug}}"
    fields:
      - { label: "Name", name: "title", widget: "string" }
      - { label: "Author's Prompt", name: "body", widget: "markdown", required: true }
  - name: adsPautas
    label: "Pautas por anúncios"
    label_singular: "Pauta por anúncios"
    folder: content/ads-pautas
    create: true
    extension: json
    format: json
    identifier_field: requestId
    slug: "{{slug}}"
    summary: "{{generateAt}} · {{mode}} · {{title}} {{theme}}"
    editor: { preview: false }
    fields:
      - { label: "Identificador", name: requestId, widget: adsRequestId }
${adsFields(6)}
      - { label: "Gerar em (hora local)", name: generateAt, widget: datetime, format: "YYYY-MM-DDTHH:mm:ssZ" }
      - { label: "Publicação prevista após aprovação", name: publishAt, widget: datetime, format: "YYYY-MM-DDTHH:mm:ssZ", default: "", required: false }
      - { label: "Estado", name: state, widget: select, default: paused, options: [{ label: "Pausada", value: paused }, { label: "Pronta", value: ready }] }
      - { label: "Termos obrigatórios", name: requiredTerms, widget: list, required: false, max: 20, hint: "Até 70 caracteres por termo." }
      - { label: "Termos excluídos", name: excludedTerms, widget: list, required: false, max: 20, hint: "Até 70 caracteres por termo." }
      - label: "Desligar fontes nesta pauta"
        name: sourcesDisabled
        widget: select
        required: false
        multiple: true
        options: ${JSON.stringify(Object.entries(adsSources).map(([value, label]) => ({ value, label })))}
  - name: settings
    label: "Settings"
    delete: false # Prevent users from deleting documents in this collection
    editor:
      preview: false
    files:
      - name: competitors
        label: "Radar de concorrentes"
        file: "content/settings/competitors.json"
        description: "Compare marcas públicas com os anúncios coletados. O cadastro não dispara consultas nem visita sites."
        fields:
          - label: "Empresas acompanhadas"
            name: competitors
            widget: list
            required: false
            summary: "{{fields.name}}"
            fields:
              - { label: "Monitorar", name: enabled, widget: boolean, default: true }
              - { label: "Nome público", name: name, widget: string }
              - { label: "Site oficial", name: website, widget: string, required: false, hint: "Use o endereço HTTPS público, sem parâmetros." }
              - { label: "Outros nomes do anunciante", name: aliases, widget: list, required: false }
              - label: "Relação com a escola"
                name: relationship
                widget: select
                default: verificar
                options:
                  - { label: "A verificar", value: verificar }
                  - { label: "Concorrente direto", value: direto }
                  - { label: "Alternativa", value: alternativa }
      - name: adsPost
        label: "Ads Post"
        file: "content/settings/adsPost.json"
        description: "Gere um rascunho agora ou ajuste a pesquisa e a agenda. Salvar preferências não dispara a geração manual."
        fields:
${githubRepo ? '          - { label: "Geração por anúncios", name: adsButton, widget: hidden, required: false }' :
  '          - { label: "Gerar agora", name: adsButton, widget: adsPost, required: false, hint: "Gera um rascunho com as últimas preferências salvas." }'}
          - { label: "Habilitar Ads Post", name: enabled, widget: boolean }
          - { label: "Permitir geração manual", name: manualEnabled, widget: boolean }
          - label: "País da pesquisa e do SEO"
            name: market
            widget: select
            default: "BR"
            options: ${JSON.stringify(countryOptions)}
            hint: "Ao mudar o país, ajuste também o código do idioma abaixo. A disponibilidade de anúncios depende da fonte."
          - { label: "Idioma regional do artigo e do SEO", name: language, widget: string, default: "pt-BR", pattern: ['^(pt|es|en)-[A-Z]{2}$', "Use pt, es ou en seguidos de hífen e do código do país."], hint: "Combine português (pt), espanhol (es) ou inglês (en) com o país acima. Exemplos: pt-BR, pt-PT, es-MX, en-US." }
          - { label: "Ativar agenda", name: scheduleEnabled, widget: boolean }
          - { label: "Publicar automaticamente na agenda", name: autoPublish, widget: boolean, default: false, hint: "Só vale para gerações recorrentes com CMYK_ADS_AUTO_PUBLISH=true no GitHub. Pedidos manuais e pautas avulsas continuam como rascunhos." }
          - { label: "Verificar publicação de artigos aprovados", name: publishEnabled, widget: boolean, hint: "Verifica separadamente os artigos já aprovados com publicação marcada." }
          - { label: "Frequência", name: frequency, widget: select, options: [{ label: "Diária", value: daily }, { label: "Semanal", value: weekly }, { label: "A cada X dias", value: interval }] }
          - { label: "Dia da semana (agenda semanal)", name: weekday, widget: select, options: [{ label: "Segunda-feira", value: monday }, { label: "Terça-feira", value: tuesday }, { label: "Quarta-feira", value: wednesday }, { label: "Quinta-feira", value: thursday }, { label: "Sexta-feira", value: friday }, { label: "Sábado", value: saturday }, { label: "Domingo", value: sunday }] }
          - { label: "Intervalo em dias", name: intervalDays, widget: number, value_type: int, default: 3, min: 1, max: 365, hint: "Usado apenas em A cada X dias." }
          - { label: "Primeiro dia do intervalo", name: intervalStart, widget: datetime, date_format: "DD/MM/YYYY", time_format: false, format: "YYYY-MM-DD", default: "", required: false, hint: "Obrigatório para A cada X dias. A contagem começa nesta data de São Paulo e continua ao virar o mês." }
          - { label: "Hora de São Paulo", name: time, widget: string, pattern: ['^([01][0-9]|2[0-3]):[0-5][0-9]$', "Use HH:mm no formato de 24 horas."] }
          - { name: timezone, widget: hidden, default: "America/Sao_Paulo" }
          - { name: output, widget: hidden, default: "draft" }
          - { name: maxDraftsPerRun, widget: hidden, default: 1 }
          - { label: "Limite diário de gerações", name: maxDaily, widget: number, value_type: int, min: 0, max: 20 }
          - { label: "Limite mensal de gerações", name: maxMonthly, widget: number, value_type: int, min: 0, max: 200, hint: "Para uma geração diária durante o mês inteiro, reserve 31 rodadas e considere também os pedidos manuais. Consultas e IA podem gerar custos." }
          - { label: "Temas por rodada", name: maxThemes, widget: number, value_type: int, min: 1, max: 4 }
          - { label: "Títulos por rodada", name: maxCandidates, widget: number, value_type: int, min: 1, max: 3 }
${adsFields(10)}
          - { label: "Termos de pesquisa", name: themes, widget: list, min: 1, max: 50, hint: "Até 100 caracteres por tema." }
          - label: "Fontes"
            name: sources
            widget: object
            hint: "Sem seleção, todas as fontes ficam habilitadas. Marque apenas as desejadas para limitar. Para pausar, desligue Ads Post. Sem integração, a busca usa o arquivo público Ad Repository. Notícias ficam separadas."
            fields:
${Object.entries(adsSources).map(([name, label]) => `              - { label: "${label}", name: ${name}, widget: boolean, default: true }`).join("\n")}
      - name: "autoPost"
        label: "Auto Post"
        file: "content/settings/autoPost.json"
        description: "Automatic posting functionality"
        fields:
          - label: "Auto Posts - References"
            label_singular: Reference
            required: false
            name: aiUrlSource
            allow_add: true
            allow_delete: true
            allow_multiple: true
            max: 10
            min: 1
            widget: "list"
            fields:
              - { label: "Nome", name: label, widget: "string", required: false }
              - { label: "Href", name: href, widget: "string" }
          - label: "Auto Posts - Frequency"
            name: aiUrlFrequency
            widget: select
            options:
              - "Off"
              - "Daily"
              - "Every (n) days"
              - "Weekly"
              - "Monthly"
              - "Once"
            default: "Off"
            hint: "Use this parameter for the monthly day."
            required: false
          - label: "Auto Posts - Weekly Frequency"
            name: weeklyPostDay
            widget: select
            default: "Monday"
            options:
              - "Monday"
              - "Tuesday"
              - "Wednesday"
              - "Thursday"
              - "Friday"
              - "Saturday"
              - "Sunday"
            hint: "Select the day of the week for weekly auto posts. Applies to Weekly and Every X Days settings."
            required: false
          - label: "Auto Posts - Every (n) Days"
            name: everyXDays
            widget: number
            default: 1
            min: 1
            max: 31
            hint: "Specify how many days between posts."
            required: false
          - label: "Auto Posts - Hour"
            name: autoPostHourTime
            widget: number
            default: 8
            min: 0
            max: 23
            hint: "Specify hour to create posts."
            required: false
          - label: "Auto Posts - Minutes"
            name: autoPostMinutesTime
            widget: number
            default: 0
            min: 0
            max: 59
            hint: "Specify hour to create posts."
            required: false
          - label: "Auto Post Hour (Timezone) - Not Working (only Los Angeles)"
            name: timezone
            widget: select
            options:
              - "UTC-08:00 (Los Angeles, Pacific Time)"
              - "UTC-07:00 (Denver, Mountain Time)"
              - "UTC-06:00 (Chicago, Central Time)"
              - "UTC-05:00 (New York, Eastern Time)"
              - "UTC-04:00 (Caracas, Venezuela)"
              - "UTC-03:00 (São Paulo, Brazil)"
              - "UTC-02:00 (Fernando de Noronha, Brazil)"
              - "UTC-01:00 (Azores, Portugal)"
              - "UTC+00:00 (London, United Kingdom)"
              - "UTC+01:00 (Berlin, Germany)"
              - "UTC+02:00 (Cairo, Egypt)"
              - "UTC+03:00 (Moscow, Russia)"
              - "UTC+04:00 (Dubai, UAE)"
              - "UTC+05:30 (New Delhi, India)"
              - "UTC+06:00 (Dhaka, Bangladesh)"
              - "UTC+07:00 (Bangkok, Thailand)"
              - "UTC+08:00 (Beijing, China)"
              - "UTC+09:00 (Tokyo, Japan)"
              - "UTC+10:00 (Sydney, Australia)"
            default: "UTC-03:00 (São Paulo, Brazil)"
            hint: "Choose the timezone and hour for the auto post schedule. The time is in 24-hour format."
            required: true
      - name: "ai"
        label: "A.I. Settings"
        file: "content/settings/ai.json"
        description: "A.I. Settings"
        fields:
          - label: "Generate New Post"
            name: newPost
            widget: boolean
            hint: "Set true and save to generate new post."
            default: false
            required: false
          - label: "Train Model (not working)"
            name: trainingModel
            widget: boolean
            hint: "Click when you change your make lot of changes in ai author's and main prompt."
            default: false
            required: false
          - label: "ChatGPT Model"
            name: gptModel
            widget: select
            options:
              - "gpt-4o"
              - "gpt-4o-mini"
              - "gpt-4-turbo"
              - "gpt-4"
              - "gpt-3.5-turbo"
            default: "gpt-4o"
            hint: "Escolha um modelo disponível para sua conta."
            required: false
          - label: "Universal Prompt"
            name: body
            widget: markdown
            hint: ""
            required: false
          - label: "MD Transform Content Prompt"
            name: mdTransformPrompt
            widget: markdown
            hint: "Length: The article should be between 750 and 2500 words. Write a 1-2 sentence opening."
            required: false
          - label: "JSON Response Format"
            name: jsonResponse
            widget: markdown
            hint: "{}"
            default: "{}"
            required: false
      - name: cities
        label: "Cidades e serviços da escola"
        file: "landing-page/content/cities.json"
        description: "O diretório oferece consultas por destino. Confirme a disponibilidade com a escola antes de anunciar prazos ou condições locais."
        fields:
          - label: "Serviços para consulta"
            name: services
            widget: list
            min: 1
            collapsed: true
            summary: "{{fields.name}}"
            hint: "Preserve identificadores já publicados. Depois de salvar um novo serviço, aguarde o build e recarregue o editor para vê-lo nas opções por cidade."
            fields:
              - { label: "Identificador", name: id, widget: string, pattern: ['^[a-z0-9]+(-[a-z0-9]+)*$', "Use minúsculas, números e hífens."] }
              - { label: "Serviço", name: name, widget: string }
              - { label: "O que consultar", name: description, widget: text }
              - label: "Assunto no formulário"
                name: product
                widget: select
                options: ${selectOptions(cityProducts)}
          - label: "Cidades e regiões"
            name: cities
            widget: list
            min: 1
            collapsed: true
            summary: "{{fields.name}} · {{fields.id}}"
            hint: "Mantenha os destinos publicados e seus identificadores para preservar os links."
            fields:
              - { label: "Identificador da URL", name: id, widget: string, pattern: ['^[a-z0-9]+(-[a-z0-9]+)*$', "Use minúsculas, números e hífens."] }
              - { label: "Cidade ou região", name: name, widget: string }
              - label: "Restringir serviços nesta cidade"
                name: serviceIds
                widget: select
                multiple: true
                required: false
                options: ${selectOptions(cityServices)}
                hint: "Deixe sem seleção para oferecer todos os serviços para consulta."
              - { label: "Informação local verificada", name: localDetails, widget: text, required: false, hint: "Inclua condições reais que sejam úteis para este destino. Não anuncie filiais, fretes ou prazos sem confirmação." }
              - { label: "Incluir página da cidade no sitemap e permitir indexação", name: indexable, widget: boolean, default: false, required: false, hint: "Ative somente após revisão. Requer texto local próprio, diferente das demais cidades." }
      - name: "integrations"
        label: "Third-Party Integrations"
        file: "content/settings/integrations.json"
        description: "Integrations Settings"
        fields:
          - label: "Cloudinary"
            name: cloudinaryIntegration
            widget: "object"
            fields:
              - {
                  label: "Cloud Name (id)",
                  name: "cloudName",
                  widget: string,
                  hint: "Para usar a biblioteca local, deixe Cloud Name e API Key em branco.",
                  required: false,
                }
              - {
                  label: "Api Key",
                  name: "cloudApiKey",
                  widget: string,
                  hint: "Somente a API Key pública do Cloudinary. Nunca informe o API Secret.",
                  required: false,
                }
              - {
                  label: "Folder Name",
                  name: "folderName",
                  widget: string,
                  required: false,
                }
          - label: "Google"
            name: googleIntegration
            widget: "object"
            fields:
              - {
                  label: "AdSense Account",
                  name: "adsAccount",
                  widget: string,
                  hint: "Identificador da conta na metatag do AdSense (ca-pub- seguido de 16 dígitos).",
                  required: false,
                }
              - {
                  label: "Ads Client ID",
                  name: "adsClientID",
                  widget: string,
                  hint: "Copie o data-ad-client do código da unidade (ca-pub- seguido de 16 dígitos).",
                  required: false,
                }
              - {
                  label: "AdSense Slot",
                  name: "adsSlot",
                  widget: string,
                  hint: "Copie os 10 dígitos de data-ad-slot do código da unidade.",
                  required: false,
                }
              - {
                  label: "Analytics ID",
                  name: "gaID",
                  widget: string,
                  pattern: ['^$|^G-(?!X+$)[A-Z0-9]{6,16}$', "Use o ID de medição G- do fluxo da Web."],
                  hint: "ID de medição do Google Analytics 4 (G-…). Deixe em branco se configurar o GA4 pelo Tag Manager.",
                  required: false,
                }
              - { label: "Google Tag Manager", name: "gtmID", widget: string, required: false, pattern: ['^$|^GTM-(?!X+$)[A-Z0-9]{4,16}$', "Use o identificador GTM- do contêiner."], hint: "Opcional. O contêiner tem prioridade sobre o ID do GA4. Configure as tags no Tag Manager." }
      - name: "business"
        label: "Business Settings"
        file: "content/settings/business.json"
        description: "Business Settings"
        fields:
          - label: "Domínio principal (sem /blog)"
            name: siteUrl
            widget: string
            hint: "https://example.com"
            required: true
          - label: "Brand Name"
            name: brandName
            widget: string
            required: true
          - label: "Brand Description"
            name: brandDescription
            widget: string
            required: true
            default: Escola de Artes Gráficas e Design
          - label: "Brand Phone"
            name: brandPhone
            widget: string
            required: false
            hint: "Inclua o código do país e o DDD"
          - label: "Brand Email"
            name: brandEmail
            widget: string
            required: true
          - label: "Brand Keywords"
            name: brandKeywords
            widget: "list"
            required: false
      - name: "theme"
        label: "Theme Settings"
        file: "content/settings/theme.json"
        description: "General Site Settings"
        fields:
          - label: "General Settings"
            name: "generalThemeSettings"
            widget: "object"
            fields:
              - {
                  label: "Theme Style (NOT WORKING)",
                  name: "themeStyle",
                  widget: select,
                  options: ["0", "1"],
                  required: true,
                  hint: "Default: 0",
                }
              - {
                  label: "Footer Style (NOT WORKING)",
                  name: "footerStyle",
                  widget: select,
                  options: ["0", "1"],
                  required: true,
                  hint: "Default: 0",
                }
          - label: "Theme Colors"
            name: "themeColors"
            widget: "object"
            fields:
              - {
                  label: "Main Brand Color",
                  name: "brand_color",
                  widget: "string",
                  required: true,
                  hint: "#b82632 - Main color.",
                }
              - {
                  label: "CTA Color",
                  name: "ctaColor",
                  widget: "string",
                  required: false,
                  hint: "#ffca0a - Call to Action color.",
                }
              - {
                  label: "Background Color",
                  name: "background_color",
                  widget: "string",
                  required: true,
                  hint: "#00ffc1 - Background color.",
                }
              - {
                  label: "Dark Brand Color",
                  name: "darkBrandColor",
                  widget: "string",
                  required: false,
                }
              - {
                  label: "Dark Secondary Color",
                  name: "secondaryColor",
                  widget: "string",
                  required: false,
                }
              - {
                  label: "Dark Background Color",
                  name: "darkBackgroundColor",
                  widget: "string",
                  required: false,
                }
          - label: "Header"
            name: "header"
            widget: "object"
            fields:
              - {
                  label: "Header Main Menu",
                  name: "headerMainMenu",
                  widget: select,
                  options: ["off", "right", "bottom"],
                  required: true,
                  hint: "Default: true",
                }
              - {
                  label: "Bottom Main Menu",
                  name: "bottomMainMenu",
                  widget: "boolean",
                  required: false,
                  hint: "Default: false",
                }
              - {
                  label: "Header Height",
                  name: "headerHeight",
                  widget: number,
                  default: 60,
                  value_type: "int",
                  min: 50,
                  max: 90,
                  required: false,
                  hint: "Default: 60px",
                }
              - {
                  label: "Header Logo Align",
                  name: "logoAlign",
                  widget: select,
                  options: ["left", "center"],
                  required: false,
                  hint: "Default: Left",
                }
          - label: "Pages settings"
            name: "pagesSettings"
            widget: "object"
            fields:
              - {
                  label: "Page Max-Width",
                  name: "pageMaxW",
                  widget: select,
                  options: ["960", "1024", "1100", "1344"],
                  default: "1100",
                  required: false,
                  hint: "Default:  1100px",
                }
              - {
                  label: "Page Header Padding",
                  name: "pageHeaderPadding",
                  widget: number,
                  default: 20,
                  value_type: "int",
                  min: 0,
                  max: 120,
                  required: false,
                  hint: "Default: 20px.",
                }
              - {
                  label: "Page Bottom Padding",
                  name: "pageBottomPadding",
                  widget: number,
                  default: 30,
                  value_type: "int",
                  min: 0,
                  max: 120,
                  required: false,
                  hint: "Default: 30px.",
                }
          - label: "Posts settings"
            name: "postsSettings"
            widget: "object"
            fields:
              - {
                  label: "Post Style Variation (NOT WORKING)",
                  name: "postStyleVariation",
                  widget: select,
                  options: ["0", "1"],
                  required: true,
                  hint: "Default: 0",
                }
              - {
                  label: "Posts to Show",
                  name: "postsToShow",
                  widget: number,
                  default: 9,
                  value_type: "int",
                  min: 1,
                  max: 9,
                  required: true,
                  hint: "Index page and category pages.",
                }
              - {
                  label: "Post Max-Width",
                  name: "postMaxW",
                  widget: select,
                  options: ["520", "720", "960", "1024", "1100"],
                  default: "1100",
                  required: false,
                  hint: "Default:  1100px",
                }
              - {
                  label: "Left Column - Table of Content",
                  name: "leftColumn",
                  widget: boolean,
                  default: true,
                  required: false,
                  hint: "Default: true.",
                }
              - {
                  label: "Right Column - Related Posts",
                  name: "rightColumn",
                  widget: boolean,
                  default: true,
                  required: false,
                  hint: "Default: true.",
                }
              - {
                  label: "Bottom Row - Related Posts",
                  name: "bottomRow",
                  widget: boolean,
                  default: true,
                  required: false,
                  hint: "Default: true.",
                }
              - {
                  label: "Ads Inside Large Posts (not working)",
                  name: "adsInsidePost",
                  widget: boolean,
                  default: false,
                  required: false,
                }
      - name: "general"
        label: "Site Settings"
        file: "content/settings/general.json"
        description: "General Site Settings"
        fields:
          - label: "Home Category"
            name: homeCategory
            widget: string
            hint: "Health"
            required: true
          - label: "Publish Date"
            name: publishedDate
            widget: datetime
            format: "YYYY-MM-DD HH:mm:ss"
            required: false
          - label: "Scope (not working)"
            name: scope
            widget: string
            hint: "https://example.com/blog - The path 'blog' that defines the set of all URLs."
            required: false
          - label: "Cookie Consent"
            name: cookieConsent
            widget: boolean
            hint: "Turn on/off Cookie Consent."
            required: false
            default: false
          - label: "I18n"
            name: i18n
            widget: string
            hint: "en-US"
            required: false
          - label: "Dark Mode Switcher"
            name: darkModeSwitcher
            widget: boolean
            required: false
          - label: "Footer Text"
            name: footerText
            widget: string
            default: "Escola de Artes Gráficas e Design"
            required: false
          - label: "Standard Feedback Subject"
            name: feedbackSubject
            widget: string
            required: false
            default: "Contato com a escola"
            hint: "Contato com a escola"
          - label: "Feedback Email"
            name: feedbackEmail
            widget: string
            required: false
            hint: "your@email.com"
          - label: "Feedback Success Message"
            name: successMessage
            widget: string
            required: false
            hint: "Thank you for your message. We will reach you soon."
          - label: "Feedback Error Message"
            name: errorMessage
            widget: string
            required: false
            hint: "Não foi possível enviar. Tente novamente pelo contato da escola."
      - name: "logos"
        label: "Logos Upload"
        file: "content/settings/logos.json"
        description: "Logos Upload"
        fields:
          - label: "Main Logo"
            name: mainLogo
            widget: image
            required: true
            hint: "logo.png"
          - label: "Main Logo - WxH"
            name: mainLogoWH
            widget: string
            required: false
            default: "183x50"
            hint: "183x50"
          - label: "Favicon"
            name: faviconLogo
            widget: image
            required: true
            default: Escola de Artes Gráficas e Design
            hint: "16x16.png"
          - label: "Mark Logo"
            name: markLogo
            widget: image
            required: true
            hint: "Breadcrumb and footer logomark."
          - label: "Shareable Card"
            name: cardLogo
            widget: image
            required: true
            hint: "Social media share image."
          - label: "Post Author Image"
            name: postAuthorLogo
            widget: "image"
            hint: "Squared author profile image."
            required: true
      - name: "mainMenu"
        label: "Main Menu"
        file: "content/settings/mainMenu.json"
        description: "Main Menu Settings"
        fields:
          - label: "Main Menu"
            label_singular: Item
            name: mainMenu
            allow_add: true
            allow_delete: true
            allow_multiple: true
            max: 6
            min: 1
            widget: "list"
            fields:
              - { label: "Label", name: label, widget: "string" }
              - { label: "Href", name: href, widget: "string" }
      - name: "linkTree"
        label: "Link Tree"
        file: "content/settings/linkTree.json"
        description: "Link Tree Settings"
        fields:
          - label: "Link Tree"
            label_singular: Item
            name: linkTree
            allow_add: true
            allow_delete: true
            allow_multiple: true
            max: 6
            min: 1
            widget: "list"
            fields:
              - { label: "Label", name: label, widget: "string" }
              - { label: "Href", name: href, widget: "string" }
      - name: "custom"
        label: "Custom Settings"
        file: "content/settings/custom.json"
        description: "Business Settings"
        fields:
          - label: "RampJS - Segment"
            name: rampSegment
            widget: string
            required: false
          - label: "RampJS - Test Mode"
            name: rampTestMode
            widget: boolean
            required: false
            default: false
          - label: "RampJS - Search Subdomain"
            name: rampSubdomain
            widget: string
            required: false
      - name: "version"
        label: "Version"
        file: "content/settings/version.json"
        description: "Version update"
        fields:
          - label: "Check to Update"
            name: update
            widget: boolean
            required: true
            default: false
          - label: "GitHub Repository"
            name: gitRepo
            widget: string
            hint: "Repositório do atualizador. O destino de edição do Decap é definido no build."
            required: true
          - label: "GitHub Username"
            name: gitUser
            widget: string
            hint: "Usuário do atualizador. Este campo não concede acesso ao editor."
            required: true
          - label: "GitHub E-mail"
            name: gitEmail
            widget: string
            required: true
          - label: "Automatic Updates (not working yet)"
            name: automaticUpdates
            widget: boolean
            required: true
            default: false
            hint: "Automatic update check every Monday."
          - label: "Version"
            name: version
            widget: hidden
            required: false
          - label: "Next Version"
            name: nextVersion
            widget: hidden
            required: false
          - label: "Update System Message."
            name: message
            widget: hidden
            required: false
            hint: ${JSON.stringify("Check to update. New version available: " + (nextVersion || "") + ".")}
          - label: "Custom NextJS Source"
            name: customNextSource
            widget: string
            hint: "Set to your own custom \`blog/src\` repository."
            required: false
          - label: "Beta Tester (not working yet)"
            name: beta
            widget: boolean
            required: true
            default: false
            hint: ${JSON.stringify("Receive updates for the next version: " + (version || "") + ".")}
`;

module.exports = decapConfig;
