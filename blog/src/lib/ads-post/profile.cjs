// Perfil editorial da edição CMYK. Use apenas textos públicos e caminhos locais.
const blogPath = "/blog/";
const coverPath = blogPath + "posts/capas/";
const categories = ["Fundamentos", "Pré-impressão", "Produção gráfica", "Acabamento", "Imposição"];
const reservedSlugs = ["admin", "trilha", "tutoriais", "workshop", "draft", "amp", "posts", "page"];
const author = "Redação Arte-Final";
const authorType = "Organization";

// Fontes de notícias aprovadas para buscas manuais. Nunca entram na geração.
const press = {
  language: "pt-BR",
  portals: [
    ["Grandes Nomes da Propaganda", "grandesnomesdapropaganda.com.br"],
    ["Promoview", "www.promoview.com.br"],
    ["Clube de Criação", "clubedecriacao.com.br", "ultima"],
    ["Abigraf", "www.abigraf.org.br"],
    ["EmbalagemMarca", "embalagemmarca.com.br"],
  ],
};

// A seleção compara palavras em minúsculas, sem acentos ou pontuação.
const stop = new Set("as os ou no na nas nos um uma de da das do dos e em para antes que por como qual com ao se seu sua sem pelo pela el la las los una un en al del con and the on of in is for at to or how you with".split(" "));
const multilingual = /\b(printing|print|printers?|offset|packaging|die cuts?|bleed|binding|book covers?|bookbinding|stickers?|decals?|labels?|lamination|vector|flyers?|business cards?|color proof|colour proof|posters?|brochures?|impresion|impresos?|imprentas?|sangrado|tarjetas?|pegatinas?|etiquetas?|encuadernacion|folletos?|troquel|artes graficas|acabados?|carteles?)\b/;
const sector = /\b(arte final\w*|pre impressao|impressao|graficas?|cmyk|offset|adesivos?|rotulos?|sangria|lombada|imposicao|laminacao|acabamento|encadernacao|verniz|papel|embalage\w*|preflight|pdf|capa dura|cartao de visita|vinco|folder|folhetos?|cartaz|banners?|panfletos?|brochura|tiragem|prova de cor|tipografia|fotolito)\b/;
const inScope = value => sector.test(value) || multilingual.test(value);
const unwanted = /\b(vagas?|contratando|curriculo|recrutamento|salario|oportunidade de emprego|cassino|apostas?|relogio de ponto|controle de ponto|ponto (no papel|eletronico|digital)|escala 5x2|jobs?|hiring|vacantes?|empleo|casino|betting|apuestas)\b/;
const vague = /^(dicas|saiba mais|tudo sobre|guia completo)$/;

const filters = { stop, inScope, unwanted, vague };

const prompts = {
  role: "Você edita um blog de artes gráficas.",
  style: (body, language) => body.replace(/português do Brasil/gi, language),
  selection: "Considere oferta, interesses prováveis e o problema concreto de impressão por trás de cada anúncio.",
  fit: "Aderência à escola",
  example: "Mostre como reproduzir a conferência com materiais simples, o resultado esperado e qual decisão tomar se o teste falhar.",
  advice: "Peça confirmação de requisitos à gráfica.",
};

const relatedReading = {
  pt: links => "Continue a leitura com " + links.join(" e ") + ".",
};

function articleFooter(normalizedTitle, language) {
  const workshop = blogPath + "workshop/";
  if (language.startsWith("en-")) return "[Practice with the school’s PDF workshop in Portuguese](" + workshop + ").";
  if (language.startsWith("es-")) return "[Practica con el taller de PDF de la escuela en portugués](" + workshop + ").";
  const link = /livro|lombada|capa dura|encadernacao/.test(normalizedTitle)
    ? "[workshop de capa dura](" + workshop + "capa-dura/)"
    : "[workshop de fechamento de PDF](" + workshop + ")";
  return "Para praticar, faça o " + link + " da escola.";
}

// Os arquivos das ilustrações são relativos à raiz do projeto.
const inks = ["#00b5df", "#ec007d", "#ffde00", "#16141c"];
const art = [
  {
    match: /\b(sangria|margem|margens|bleed|sangrado|margenes|margins?)\b/,
    file: "landing-page/public/obj-5.png",
    pt: "Lupa sobre as indicações de sangria, corte e margem de segurança.",
    es: "Lupa sobre las marcas de sangrado, corte y margen de seguridad.",
    en: "Magnifier over the bleed, trim and safe area of a print.",
  },
  {
    match: /\b(faca|corte|embalage\w*|rotulos?|adesivos?|vitrine|laminacao|acabamento|imposicao|troquel|etiquetas?|envase|packaging|cut|stickers?|labels?|finishing|imposition)\b/,
    file: "landing-page/public/3d-mark-3-e.png",
    pt: "Régua, estilete e amostras de cor sobre uma base de corte.",
    es: "Regla, cúter y muestras de color sobre una base de corte.",
    en: "Ruler, craft knife and color samples on a cutting mat.",
  },
  {
    match: /\b(livros?|capas?|lombada|encadernacao|libros?|lomo|encuadernacion|books?|binding|spine|covers?)\b/,
    file: "content/public/brandimages/caderno-de-familia.svg",
    pt: "Livro de capa dura com marcador, miolo e lombada em destaque.",
    es: "Libro de tapa dura con marcapáginas, páginas interiores y lomo.",
    en: "A hardcover book showing the bookmark, pages and spine.",
  },
  {
    match: /\b(cmyk|rgb|cor|cores|tintas?|colou?rs?|colores|inks?|offset|verniz)\b/,
    file: "landing-page/public/3d-mark-3-d.png",
    pt: "Conta-fios, leque de cores e rolo com as tintas da impressão CMYK.",
    es: "Cuentahílos, muestrario de colores y rodillo con tintas CMYK.",
    en: "Print loupe, color swatches and a roller with CMYK inks.",
  },
  {
    match: /\b(pdf|preflight|arquivo|dados|digital|resolucao|archivo|file|resolution|prepress|preimpresion|pre impressao)\b/,
    file: "landing-page/public/3d-mark-3.png",
    pt: "Diagramação na tela ao lado de impressos e uma escala de cores.",
    es: "Maquetación en pantalla junto a muestras impresas y una carta de colores.",
    en: "Page layout on a monitor beside printed samples and a color chart.",
  },
  {
    match: /\b(papel|tiragem|prova|gramatura|impressao|paper|proof|print|printing|impresion|prueba)\b/,
    file: "landing-page/public/3d-mark-2.png",
    pt: "Prova de impressão em rolo, conta-fios e pilha de papel.",
    es: "Prueba de impresión en rollo, cuentahílos y pila de papel.",
    en: "Rolled print proof, print loupe and a stack of paper.",
  },
];
const general = {
  file: "landing-page/public/3d-mark-2-d.png",
  pt: "Mesa digitalizadora com caneta, círculo cromático e marcas de registro.",
  es: "Tableta gráfica con lápiz, círculo cromático y marcas de registro.",
  en: "Drawing tablet with stylus, color wheel and registration marks.",
};

function background(seed) {
  const [a, b, c] = [0, 1, 2].map(i => inks[(i + seed[0]) % 3]);
  const r = 210 + seed[1] % 64;
  // Somente números e cores locais entram no SVG. O texto da fonte nunca é interpretado.
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
    <defs>
      <pattern id="dots" width="13" height="13" patternUnits="userSpaceOnUse" patternTransform="rotate(27)">
        <circle cx="5" cy="5" r="3.5" fill="${inks[3]}"/>
      </pattern>
      <g id="target" fill="none" stroke="${inks[3]}" stroke-width="2">
        <circle r="14"/><path d="M-23 0h46M0-23v46"/>
      </g>
    </defs>
    <rect width="1200" height="630" fill="#f8f6ef"/>
    <g transform="${seed[2] % 2 ? "translate(1200 0) scale(-1 1)" : "translate(0 0)"}">
      <circle cx="88" cy="66" r="${r}" fill="${a}"/>
      <circle cx="0" cy="163" r="${r - 42}" fill="url(#dots)"/>
      <circle cx="1048" cy="624" r="${r + 18}" fill="${b}"/>
      <circle cx="1063" cy="646" r="${r - 52}" fill="url(#dots)"/>
      <path d="M935 0H1200V180Z" fill="${c}"/>
      <path d="M0 604L244 360L295 411L76 630H0Z" fill="${c}"/>
    </g>
    <use href="#target" x="58" y="58"/><use href="#target" x="1142" y="572"/>
    <rect x="1066" y="36" width="108" height="36" fill="white"/>
    ${inks.map((color, i) => `<rect x="${1072 + 24 * i}" y="42" width="24" height="24" fill="${color}"/>`).join("")}
  </svg>`);
}

const cover = { art, general, background, defaultLanguage: "pt" };

module.exports = {
  autoPublishFlag: "CMYK_ADS_AUTO_PUBLISH",
  blogPath, coverPath, categories, reservedSlugs, author, authorType,
  filters, prompts, relatedReading, articleFooter, cover, press,
};
