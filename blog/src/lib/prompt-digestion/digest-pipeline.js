const executeStep = require("./utils/execute-step");
const debugMe = require("./utils/debug-me");
const { syncPublicFiles } = require("./lib/syncPublic");
const writeAdminConfigs = require("./lib/decap");
const writeAdsTxt = require("./lib/adsTxt");
const writeStylesScss = require("./lib/sass");
const writeRobotsTxt = require("./lib/robots");
const { writeAmpStories } = require("./lib/ampStory");
const writeAtom = require("./lib/atom");
const { writeRSS } = require("./lib/rss");
const {
  generatePostsSitemap,
  generatePagesSitemap,
  generateIndexSitemap,
  generateFeedsSitemap,
} = require("./lib/sitemaps");
const promptsToPostProcessor = require("./prompts-to-post");

async function promptDigestion(
  config,
  contentFolderPath,
  draftsFolder,
  ai,
  autoPostData,
  authorsData,
  gptKey,
  autoPost,
  debug
) {
  if (!config) return null;
  debugMe(debug, "Prompt Digestion");

  // Content Generation Step
  // await executeStep("🔄 - Trainig A.I.", gptTrainingModel);
  await executeStep("📝 - Generate: A.I. Posts", promptsToPostProcessor, [
    contentFolderPath,
    draftsFolder,
    ai,
    autoPostData,
    authorsData,
    gptKey,
    autoPost,
    debug,
  ]);
}
// {
//  indexSitemap:true,
//  postSitemap:true,
//  pageSitemap:true,
//  feedsSitemaps:true,
//  atom:true,
//  rss:true,
//  ampStories:true
// }
async function staticPostFilesGenerate(
  config = {
    indexSitemap: false,
    postSitemap: false,
    pageSitemap: false,
    feedsSitemaps: false,
    atom: false,
    rss: false,
    ampStories: false,
  },
  postsDatas,
  pagesDatas,
  siteUrl,
  scope,
  i18n,
  brandName,
  brandEmail,
  siteDescription,
  logos,
  categories,
  publicSourceFolder
) {
  if (!config) return null;

  const { cardLogo, postAuthorLogo } = logos;
  // Static Content Files
  // Generate Sitemaps
  // Index Sitemaps

  config?.indexSitemap
    ? await executeStep("📝 - Generate: Index Sitemaps", generateIndexSitemap, [
        publicSourceFolder,
        siteUrl,
        scope,
      ])
    : null;
  // Posts Sitemap
  config?.postSitemap
    ? await executeStep("📝 - Generate: Posts Sitemaps", generatePostsSitemap, [
        postsDatas,
        siteUrl,
        scope,
        publicSourceFolder,
      ])
    : null;
  // Pages Sitemap
  config?.pageSitemap
    ? await executeStep("📝 - Generate: Pages Sitemaps", generatePagesSitemap, [
        pagesDatas,
        siteUrl,
        scope,
        publicSourceFolder,
        postsDatas,
      ])
    : null;
  // Feeds Sitemap
  config?.feedsSitemaps
    ? await executeStep("📝 - Generate: Feeds Sitemaps", generateFeedsSitemap, [
        cardLogo,
        siteUrl,
        scope,
        publicSourceFolder,
      ])
    : null;
  // Escrever Arquivos Essenciais
  // Feed Generation
  config?.atom
    ? await executeStep("📝 - Generate: Atom", writeAtom, [
        {
          postsDatas,
          pagesDatas,
          siteDescription,
          siteUrl,
          i18n,
          brandName,
          brandEmail,
          logos,
          categories,
        },
        publicSourceFolder,
      ])
    : null;

  config?.rss
    ? await executeStep("📝 - Generate: RSS", writeRSS, [
        {
          postsDatas,
          pagesDatas,
          siteDescription,
          siteUrl,
          i18n,
          brandName,
          brandEmail,
          logos,
          categories,
        },
        publicSourceFolder,
      ])
    : null;
  config?.ampStories
    ? await executeStep("📝 - Generate: Amp Stories", writeAmpStories, [
        {
          pagesDatas,
          postsDatas,
          siteUrl,
          postAuthorLogo,
          brandName,
          cardLogo,
          publicSourceFolder,
        },
      ])
    : null;
}
async function essentialFiles(
  config = {
    decapCMS: false,
    scss: false,
    adsTxt: false,
    robotsTxt: false,
  },
  postsDatas,
  pagesDatas,
  siteUrl,
  adsClientID,
  cloudName,
  cloudApiKey,
  markLogo,
  gitRepo,
  nextVersion,
  version,
  publicSourceFolder,
  stylesFolder,
  theme
) {
  // Write Essential Files
  config?.decapCMS
    ? await executeStep("📝 - Write: Admin Configs", writeAdminConfigs, [
        gitRepo,
        siteUrl,
        cloudName,
        cloudApiKey,
        markLogo,
        nextVersion,
        version,
        publicSourceFolder,
      ])
    : null;
  config?.scss
    ? await executeStep("📝 - Write: User Styles", writeStylesScss, [
        theme,
        stylesFolder,
      ])
    : null;
  config?.adsTxt
    ? await executeStep("📝 - Write: Ads.Txt", writeAdsTxt, [
        adsClientID.split("ca-pub-"),
        publicSourceFolder,
      ])
    : null;
  config?.robotsTxt
    ? await executeStep("📝 - Write: Robots.Txt", writeRobotsTxt, [
        postsDatas,
        pagesDatas,
        siteUrl,
        publicSourceFolder,
      ])
    : null;
}
async function finalPipe(config, publicSourceFolder, destinationSourceFolder, postsDatas) {
  config?.syncPublicFolder
    ? await executeStep("🔄 - Copy: Public Folder", syncPublicFiles, [
        publicSourceFolder,
        destinationSourceFolder,
        postsDatas,
      ])
    : null;
}
module.exports = {
  promptDigestion,
  staticPostFilesGenerate,
  essentialFiles,
  finalPipe,
};
