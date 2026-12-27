import { catalogCategories, graphicCatalog } from "./graphic-catalog";
import business from "../../../content/settings/business.json";

const categories = catalogCategories.map(item => item.id);

function query(input: unknown) {
  if (!input || typeof input !== "object" || Array.isArray(input) ||
      ![Object.prototype, null].includes(Object.getPrototypeOf(input)) ||
      Reflect.ownKeys(input).some(key => key !== "categoria")) {
    throw new TypeError("Informe somente a categoria ou um objeto vazio.");
  }

  const category = Object.getOwnPropertyDescriptor(input, "categoria");
  if (category && (!("value" in category) || !categories.includes(category.value))) {
    throw new TypeError("Escolha uma categoria do catálogo.");
  }

  const items = graphicCatalog.filter(item => !category || item.category === category.value);
  return {
    itens: items.map(({ title, slug, category, description, price }) => ({
      titulo: title,
      categoria: category,
      resumo: description,
      ...(price && { preco: price }),
      ficha: new URL(`/catalogo/${encodeURIComponent(slug)}/`, business.siteUrl).href,
    })),
  };
}

type ToolDocument = Document & {
  modelContext?: { registerTool?: (tool: object, options: { signal: AbortSignal }) => unknown };
};

export function registerCatalogTool() {
  if (typeof document === "undefined" || typeof AbortController === "undefined") return;
  const controller = new AbortController();
  const { signal } = controller;
  try {
    const context = (document as ToolDocument).modelContext;
    if (typeof context?.registerTool !== "function") return;
    const result = context.registerTool({
      name: "consultar_catalogo",
      description: "Consulte o manual, os apps pedagógicos, os kits e os materiais de arte-final. Somente leitura, sem envio de pedidos.",
      annotations: { readOnlyHint: true },
      inputSchema: {
        type: "object",
        properties: {
          categoria: {
            type: "string",
            enum: categories,
            description: "Omita para consultar todos os itens. " +
              catalogCategories.map(item => item.id + " — " + item.label).join(". "),
          },
        },
        additionalProperties: false,
      },
      async execute(input: unknown) {
        signal.throwIfAborted();
        return query(input);
      },
    }, { signal });
    Promise.resolve(result).catch(() => controller.abort());
  } catch {
    controller.abort();
    return;
  }
  return () => controller.abort();
}
