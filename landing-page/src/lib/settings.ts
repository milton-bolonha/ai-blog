import business from "../../../content/settings/business.json";
import categories from "../../content/settings/categories.json";
import categorias from "../../content/settings/categorias.json";
import general from "../../content/settings/general.json";
import linkTree from "../../content/settings/linkTree.json";
import logos from "../../content/settings/logos.json";
import mainMenu from "../../content/settings/mainMenu.json";
import navigator from "../../content/settings/navegador.json";
import seo from "../../content/settings/seo.json";
import theme from "../../content/settings/theme.json";

export const getBusinessSettings = () => business;
export const getGeneralSettings = () => ({ ...general, siteUrl: business.siteUrl });
export const getLinkTreeData = () => linkTree;
export const getLogosData = () => logos;
export const getLogos = getLogosData;
export const getMainMenuData = () => mainMenu;
export const getMainMenu = getMainMenuData;
export const getSeoSettings = () => ({ ...seo, siteUrl: business.siteUrl });
export const getThemeSettings = () => theme;
export const getCategoriesSettings = (language = "pt") => language === "en" ? categories : categorias;

export function getNavigatorSettings() {
  const position: "left" | "right" = navigator.position === "left" ? "left" : "right";
  return { ...navigator, position };
}
