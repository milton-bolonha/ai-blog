import business from "../../../content/settings/business.json";
import settings from "../../content/settings/seo.json";
import social from "../../content/settings/linkTree.json";

export const siteConfig = {
  name: business.brandName,
  description: business.brandDescription,
  url: business.siteUrl,
  ogImage: settings.defaultImage,
  links: { contact: "/contato/", catalog: "/catalogo/" },
  keywords: business.brandKeywords,
  creator: settings.defaultAuthor,
  themeColor: settings.themeColor,
  socialLinks: social.linkTree.map(({ label, href, icon }) => ({ name: label, url: href, icon })),
};
