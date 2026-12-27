import schoolMark from "@/content/public/brandimages/escola-marca.png";
import schoolIcon from "@/content/public/brandimages/escola-favicon.svg";
import logos from "@/content/settings/logos.json";

// Bundled school assets work before the first public-folder sync in development.
// Keep the CMS URL when an editor selects a different logo.
function imageSource(url) {
  if (url === "/blog/brandimages/escola-marca.png") return schoolMark.src;
  if (url === "/blog/brandimages/escola-favicon.svg") return schoolIcon.src;
  return url;
}

export const mainLogo = imageSource(logos.mainLogo);
export const markLogo = imageSource(logos.markLogo);
export const favicon = imageSource(logos.faviconLogo);
