const general = require("../../../content/settings/general.json");
const business = require("../../../content/settings/business.json");

// Next, as páginas e os geradores editoriais usam o mesmo endereço público.
const basePath = "/blog";
const siteUrl = new URL(basePath, business.siteUrl).href;

module.exports = { ...general, basePath, siteUrl };
