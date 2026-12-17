import postsDataJSON from "@/content/cache/postsDatas.json";
import { getCategoryLinks, subcategories } from "./category-groups.cjs";

const categories = getCategoryLinks(postsDataJSON);
export const topCategories = categories.slice(0, 5);
export const headerCategories = categories.filter(({ href }) => !subcategories.has(href)).slice(0, 5);
export const mostPopularCategory = categories[0]?.label || "General";
