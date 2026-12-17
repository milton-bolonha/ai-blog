const fs = require("node:fs");
const path = require("node:path");
const writeAtom = require("../prompt-digestion/lib/atom");
const { writeRSS } = require("../prompt-digestion/lib/rss");
const { writeAmpStories } = require("../prompt-digestion/lib/ampStory");

// Compatibility for build-init callers, using the same settings and writers as the CLI.
function editorialInput(content = path.resolve(__dirname, "../../../../content")) {
  const read = file => JSON.parse(fs.readFileSync(path.join(content, file), "utf8"));
  const general = read("settings/general.json");
  const business = read("settings/business.json");
  const logos = read("settings/logos.json");
  return {
    publicSourceFolder: path.join(content, "public"),
    postsDatas: read("cache/postsDatas.json"),
    pagesDatas: read("cache/allPagesData.json").allPages,
    categories: read("cache/allPostsData.json").categories,
    siteUrl: general.siteUrl,
    i18n: general.i18n,
    brandName: business.brandName,
    brandEmail: business.brandEmail,
    siteDescription: business.brandDescription,
    postAuthorLogo: logos.postAuthorLogo,
    cardLogo: logos.cardLogo,
    logos,
  };
}

module.exports = {
  writeAtom(content) {
    const input = editorialInput(content);
    return writeAtom(input, input.publicSourceFolder);
  },
  writeRSS(content) {
    const input = editorialInput(content);
    return writeRSS(input, input.publicSourceFolder);
  },
  writeAmpStories(content) {
    return writeAmpStories(editorialInput(content));
  },
};
