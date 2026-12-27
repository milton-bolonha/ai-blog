import categories from "@/content/cache/categoryLinks.json";
import { subcategories } from "./category-groups.cjs";

// Only links and counts are needed by the header and footer.
export const topCategories = categories.slice(0, 5);
export const headerCategories = categories.filter(({ href }) => !subcategories.has(href)).slice(0, 5);
