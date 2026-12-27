const userVarSass = (theme) => {
  return `// automatic generated file, don't change it manually
@use "sass:color";

// VARS
// Colors
$primary__colorOne: ${theme?.themeColors?.brand_color};
$cta__color: ${theme?.themeColors?.ctaColor};
$background_white: ${theme?.themeColors?.background_color};
$mix_cta_white_50: color.mix(white, $cta__color, 50%);
$mix_cta_black_50: color.mix(black, $cta__color, 50%);
$mix_black_30: color.mix(black, $primary__colorOne, 30%);
$mix_black_60: color.mix(black, $primary__colorOne, 60%);
$mix_black_80: color.mix(black, $primary__colorOne, 80%);
$mix_black_02: color.mix(rgba(0, 0, 0, 0.2), $primary__colorOne, 35%);
$dark_bg__color: color.mix($background_white, black, 25%);

// Dark Colors
$dark_primary__color: ${theme?.themeColors?.darkBrandColor};
$dark_cta__color: ${theme?.themeColors?.secondaryColor};
$dark_background_white__color: ${theme?.themeColors?.darkBackgroundColor};

// PADDINGS and MARGINS
$header_height__size: ${theme?.header?.headerHeight}px;

// LAYOUT WIDTH
$post__size: ${theme?.postsSettings?.postMaxW}px;
$page__size: ${theme?.pagesSettings?.pageMaxW}px;
`;
};
const userSass = (theme) => {
  return `// automatic generated file, don't change it manually
@use "./user-vars" as theme;

// THEME SETTINGS
.main-container-wrapper .main-container.main-page{
    margin-top: ${theme?.pagesSettings?.pageHeaderPadding}px;
    margin-bottom: ${theme?.pagesSettings?.pageBottomPadding}px;
    max-width: theme.$page__size;
}

// HEADER
body header .main-header{
    height: theme.$header_height__size;
    max-width: theme.$page__size;
    grid-template-columns: ${
      theme?.header?.logoAlign === "center"
        ? "1fr"
        : "0.2fr 1fr 0.2fr"
    } !important;
}
`;
};

module.exports = { userVarSass, userSass };
