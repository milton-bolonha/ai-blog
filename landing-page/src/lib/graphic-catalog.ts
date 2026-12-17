import about from "../../content/home/about.json";
import heroContent from "../../content/home/hero.json";
import pricing from "../../content/home/pricing.json";
import { ACQUISITION_URL, BOOK_SLUG, purchaseUrl } from "./contacts";
import { appIllustrations, graphicApps, type GraphicAppSlug } from "../components/apps/catalog";

export const catalogCategories = [
  { id: "livro", label: "Livro" },
  { id: "apps", label: "Apps pedagógicos" },
  { id: "kits", label: "Kits e planos" },
  { id: "materiais", label: "Materiais dos kits" },
] as const;

export type CatalogCategory = (typeof catalogCategories)[number]["id"];

export interface GraphicCatalogItem {
  slug: string;
  title: string;
  category: CatalogCategory;
  description: string;
  image?: { src: string; alt: string };
  price?: string;
  detailTitle: string;
  details: string[];
  action: { label: string; href: string };
  relatedSlugs: string[];
}

const manualSlug = BOOK_SLUG;
const manualTitle = heroContent.hero.title.replace(/<br\s*\/?\s*>/gi, " ");
const compareKits = { label: "Comparar os kits", href: "/#planos" };
const bookImage = { src: heroContent.hero.photo.url, alt: "Capa do livro " + manualTitle };

const manual: GraphicCatalogItem = {
  slug: manualSlug,
  title: manualTitle,
  category: "livro",
  description: "Manual impresso para quem prepara arquivos e acompanha a produção de peças em gráfica digital e offset.",
  image: bookImage,
  detailTitle: "Assuntos do manual",
  details: about.about.list,
  action: { label: "Garantir meu exemplar", href: ACQUISITION_URL },
  relatedSlugs: ["kit-completo", "kit-premium"],
};

const exercises: Record<GraphicAppSlug, string[]> = {
  imposicao: [
    "Escolha as dimensões do papel e da peça. Compare quantas peças cabem em cada orientação.",
    "Ajuste a sangria, o intervalo e a margem de pinça para ver como o aproveitamento muda.",
  ],
  op: [
    "Preencha uma ordem de exemplo com o cliente, o produto, a quantidade e o papel.",
    "Percorra as etapas de produção e confira que informações a próxima pessoa precisa receber. O preenchimento é demonstrativo.",
  ],
  modelagem: [
    "Informe o tamanho final da peça. Observe onde ficam o corte e a área que protege os textos.",
    "Varie a sangria e a margem de segurança, depois exporte as especificações do exercício em JSON.",
  ],
  preflight: [
    "Explore os exemplos de avisos sobre imagens, cores e dimensões da página.",
    "Os resultados do exercício são simulados. Para liberar um arquivo real, faça a verificação com o perfil de produção da gráfica.",
  ],
  livro: [
    "Defina o tipo de capa, o papel, o formato e o número de páginas do miolo.",
    "Confira a estimativa de lombada e o desenho da capa aberta. Valide as medidas com a encadernadora antes do fechamento.",
  ],
};

const apps: GraphicCatalogItem[] = graphicApps.map(app => ({
  slug: "app-" + app.slug,
  title: app.name,
  category: "apps",
  image: appIllustrations[app.slug],
  description: app.description,
  detailTitle: "Experimente no app",
  details: exercises[app.slug],
  action: { label: "Abrir o app de " + app.name, href: "/apps/" + app.slug + "/" },
  relatedSlugs: [manualSlug],
}));

const plans: GraphicCatalogItem[] = pricing.pricingSection.plans.map(plan => ({
  slug: plan.slug,
  title: plan.name,
  category: "kits",
  image: plan.business
    ? { src: "/bg-fundo-white.jpg", alt: "Mesa de trabalho com régua de corte e amostras de cor" }
    : bookImage,
  description: plan.tagline,
  price: plan.business ? plan.priceLabel : plan.ctaLabel,
  detailTitle: "O que está incluído",
  details: plan.items,
  action: { label: plan.business ? "Solicitar proposta" : "Comprar o " + plan.name, href: purchaseUrl(plan.slug) },
  relatedSlugs: plan.business ? ["kit-premium", "kit-completo"] : [manualSlug, "moldes-digitais"],
}));

const materials: GraphicCatalogItem[] = [
  {
    slug: "moldes-digitais",
    title: "Moldes digitais para impressão",
    image: { src: "/3d-mark-3-e.png", alt: "Folhas, réguas e ferramentas para montagem gráfica" },
    category: "materiais",
    description: "Referências de montagem de cartão de visita, flyer e imposição, conforme o kit escolhido.",
    detailTitle: "Como usar os moldes",
    details: [
      "No Kit Completo, comece pelos moldes de cartão de visita e flyer. Confira o tamanho final, a sangria e a distância dos textos em relação à linha de corte.",
      "O Kit Premium também inclui moldes de imposição. Compare a montagem com as dimensões da folha que a gráfica vai usar.",
    ],
    action: compareKits,
    relatedSlugs: ["kit-completo", "kit-premium", "app-modelagem", "app-imposicao"],
  },
  {
    slug: "protocolos-de-producao",
    title: "Protocolos de produção gráfica",
    image: appIllustrations.op,
    category: "materiais",
    description: "Material de consulta do Kit Premium para acompanhar o trabalho na gráfica.",
    detailTitle: "Como estudar com os protocolos",
    details: [
      "Escolha uma peça e anote as decisões que precisam acompanhar o arquivo da criação até a produção.",
      "Use o app de Ordem de Produção para praticar o registro do pedido e conferir essas decisões com a equipe.",
    ],
    action: { label: "Ver o Kit Premium", href: "/catalogo/kit-premium/" },
    relatedSlugs: ["kit-premium", "app-op"],
  },
];

export const graphicCatalog: GraphicCatalogItem[] = [manual, ...apps, ...plans, ...materials];

export function getCatalogItem(slug: string) {
  return graphicCatalog.find(item => item.slug === slug);
}
