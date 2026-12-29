const path = require("path"); // Não esqueça de importar o módulo `path` se ainda não foi feito
const appRoot = path.resolve(__dirname, "../../../../..");
const env = path.join(appRoot, "blog", ".env");

require("dotenv").config({
  path: env,
});

/**
 * Main configuration object for the application.
 *
 * @type {MainProps}
 */

/**
 * @typedef {Object} MainProps
 * @property {Switchers} switchers - Ignite[`true`]: Start pipelines.
 * @property {Paths} paths - Directories and files paths used in the application.
 * @property {ApiKeys} apiKeys - API keys for external services.
 * @property {boolean} autoPost - Toggle[`true`]: enable automatic posting.
 * @property {boolean} debug - Toggle[`true`]: enable debug mode.
 */

/**
 * @typedef {Object} Switchers
 * @property {boolean} promptDigestion - Toggle[`true`]: process prompt digestion.
 * @property {Object} staticFiles - Ignite[`true`]: handling static files.
 * @property {boolean} staticFiles.indexSitemap - Toggle[`true`]: generate an index sitemap.
 * @property {boolean} staticFiles.postSitemap - Toggle[`true`]: generate a post sitemap.
 * @property {boolean} staticFiles.pageSitemap - Toggle[`true`]: generate a page sitemap.
 * @property {boolean} staticFiles.feedsSitemaps - Toggle[`true`]: generate feed sitemaps.
 * @property {boolean} staticFiles.atom - Toggle[`true`]: generate an Atom feed.
 * @property {boolean} staticFiles.rss - Toggle[`true`]: generate an RSS feed.
 * @property {boolean} staticFiles.ampStories - Toggle[`true`]: generate AMP stories.
 * @property {Object} essentialFiles - Ignite[`true`]: handling essential files.
 * @property {boolean} essentialFiles.decapCMS - Toggle[`true`]: include DecapCMS.
 * @property {boolean} essentialFiles.scss - Toggle[`true`]: include SCSS files.
 * @property {Object} finalPipe - Ignite[`true`]: final pipeline processing.
 * @property {boolean} finalPipe.syncPublicFolder - Toggle[`true`]: sync the public folder.
 */

/**
 * @typedef {Object} Paths
 * @property {string} allPagesDataFile - Path[`file`]: containing all pages data.
 * @property {string} postsDatasFile - Path[`file`]: containing posts data.
 * @property {string} categories - Path[`file`]: containing categories data.
 * @property {string} aiFile - Path[`file`]: AI settings file.
 * @property {string} generalFile - Path[`file`]: general settings file.
 * @property {string} integrationsFile - Path[`file`]: integrations settings file.
 * @property {string} logosFile - Path[`file`]: logos settings file.
 * @property {string} themeFile - Path[`file`]: theme settings file.
 * @property {string} businessFile - Path[`file`]: business settings file.
 * @property {string} versionFile - Path[`file`]: version settings file.
 * @property {string} stylesPath - Path[`directory`]: styles directory.
 * @property {string} draftsPath - Path[`directory`]: drafts directory.
 * @property {string} publicSourcePath - Path[`directory`]: public source directory.
 * @property {string} destinationSourcePath - Path[`directory`]: destination source directory.
 */

/**
 * @typedef {Object} ApiKeys
 * @property {string} chatGPT - API key for accessing ChatGPT.
 */
const mainProps = {
  configs: {
    promptDigestion: false,
    staticFiles: {
      indexSitemap: false,
      postSitemap: false,
      pageSitemap: false,
      feedsSitemaps: false,
      atom: false,
      rss: false,
      ampStories: false,
    },
    essentialFiles: { decapCMS: false, scss: false },
    finalPipe: {
      syncPublicFolder: false,
    },
  },
  paths: {
    allPagesDataFile: path.join(
      `${appRoot}`,
      `/content/cache/allPagesData.json`
    ),
    postsDatasFile: path.join(`${appRoot}`, `/content/cache/postsDatas.json`),
    categories: path.join(`${appRoot}`, `/content/cache/allPostsData.json`),
    draftsPath: path.join(`${appRoot}`, `/content/ai_drafts`),
    contentPath: path.join(`${appRoot}`, `/content`),
    aiFile: path.join(`${appRoot}`, `/content/settings/ai.json`),
    autoPostFile: path.join(`${appRoot}`, `/content/settings/autoPost.json`),
    generalFile: path.join(`${appRoot}`, `/content/settings/general.json`),
    integrationsFile: path.join(
      `${appRoot}`,
      `/content/settings/integrations.json`
    ),
    logosFile: path.join(`${appRoot}`, `/content/settings/logos.json`),
    themeFile: path.join(`${appRoot}`, `/content/settings/theme.json`),
    businessFile: path.join(`${appRoot}`, `/content/settings/business.json`),
    versionFile: path.join(`${appRoot}`, `/content/settings/version.json`),
    stylesPath: path.join(`${appRoot}`, `/content/styles`),
    publicSourcePath: path.join(`${appRoot}`, `/content/public`),
    destinationSourcePath: path.join(`${appRoot}`, `/blog/public`),
  },
  apiKeys: {
    chatGPT: process.env.CHATGPT_API_KEY,
  },
  autoPost: false,
  debug: true,
};

module.exports = mainProps;
