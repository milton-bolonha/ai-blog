const path = require("path");
const fs = require("fs-extra");
const { escapeMarkup, webUrl } = require("./markup");
const { ampStorieHTML, ampStoryPage, lastStory } = require("../bin/ampStories");


/**
 * Constructs an AMP story from the given content.
 *
 * @param {string} title - The title of the story.
 * @param {string} srcImg - The source image URL for the story.
 * @param {string[]} postImages - An array of image URLs to be included in the story.
 * @param {string} canonical - The canonical URL of the story.
 * @param {string[]} headings - An array of headings for each page of the story.
 * @param {string} brandName - The name of the brand.
 * @param {string} cardLogo - The URL of the card logo.
 * @param {string} postAuthorLogo - The URL of the post author's logo.
 * @returns {string} The constructed AMP story in HTML format.
 */
function storyConstructor(
  title,
  srcImg,
  postImages,
  canonical,
  headings,
  brandName,
  cardLogo,
  postAuthorLogo,
  siteUrl
) {
  return `<amp-story title="${escapeMarkup(title)}" publisher="${escapeMarkup(brandName)}" publisher-logo-src="${escapeMarkup(webUrl(postAuthorLogo, siteUrl))}" poster-portrait-src="${escapeMarkup(webUrl(cardLogo, siteUrl))}">
      ${ampStoryPage(srcImg, title, 1, canonical, brandName, siteUrl)}
      ${postImages
        .map((img, indx) =>
          ampStoryPage(
            img,
            headings[indx] || `Visit ${canonical}`,
            indx + 2,
            canonical,
            brandName,
            siteUrl
          )
        )
        .join("")}
      ${lastStory(99, srcImg, title, canonical, brandName, siteUrl)}
    </amp-story>`;
}

/**
 * Generates AMP stories content.
 *
 * @param {Object[]} pagesDatas - The data for the pages.
 * @param {Object[]} postsDatas - The data for the posts.
 * @param {string} siteUrl - The URL of the site.
 * @param {string} postAuthorLogo - The logo of the post author.
 * @param {string} brandName - The name of the brand.
 * @param {string} cardLogo - The logo for AMP story cards.
 * @returns {Promise<Object[]>} The generated AMP stories as an array of objects.
 */
const generateAmpStories = async (
  pagesDatas,
  postsDatas,
  siteUrl,
  postAuthorLogo,
  brandName,
  cardLogo
) => {
  const storiesArray = [];

  postsDatas?.concat(pagesDatas).forEach((item, index) => {
    const title = item?.frontmatter?.title;
    const srcImg = item?.frontmatter?.image || postAuthorLogo;
    const postImages = item?.innerImgs || [];
    const headings = item?.headings || [];
    const canonical = webUrl(encodeURIComponent(item.slug), siteUrl + "/");
    const slug = item?.slug;

    const ampAssembleContent = ampStorieHTML(
      title,
      canonical,
      storyConstructor(
        title,
        srcImg,
        postImages,
        canonical,
        headings,
        brandName,
        cardLogo,
        postAuthorLogo,
        siteUrl
      )
    );
    storiesArray.push({ title, slug, canonical, ampAssembleContent });
  });

  return storiesArray;
};

/**
 * Writes AMP stories to files in the specified public source folder.
 *
 * @param {Object} params - The parameters for generating AMP stories.
 * @param {Object[]} params.pagesDatas - The data for the pages.
 * @param {Object[]} params.postsDatas - The data for the posts.
 * @param {string} params.siteUrl - The URL of the site.
 * @param {string} params.postAuthorLogo - The logo of the post author.
 * @param {string} params.brandName - The name of the brand.
 * @param {string} params.cardLogo - The logo for AMP story cards.
 * @param {string} params.publicSourceFolder - The folder where the AMP stories will be written.
 * @returns {Promise<void>}
 */
async function writeAmpStories({
  pagesDatas,
  postsDatas,
  siteUrl,
  postAuthorLogo,
  brandName,
  cardLogo,
  publicSourceFolder,
}) {
  const ampFolder = path.join(publicSourceFolder, "amp");

  fs.mkdirSync(ampFolder, { recursive: true });
  if (!fs.lstatSync(ampFolder).isDirectory()) throw new Error("Invalid AMP directory.");
  const ampStories = await generateAmpStories(
    pagesDatas,
    postsDatas,
    siteUrl,
    postAuthorLogo,
    brandName,
    cardLogo
  );

  const current = new Set();
  for (const { slug, ampAssembleContent } of ampStories) {
    if (typeof slug !== "string" || !slug || /[/\\:]/.test(slug)) throw new Error("Invalid AMP slug.");
    const name = slug + ".stories.amp.html";
    const target = path.join(ampFolder, name);
    if (fs.lstatSync(target, { throwIfNoEntry: false })?.isSymbolicLink()) throw new Error("Invalid AMP target.");
    fs.writeFileSync(target, ampAssembleContent);
    current.add(name);
  }
  for (const entry of fs.readdirSync(ampFolder, { withFileTypes: true })) {
    if (entry.isFile() && entry.name.endsWith(".stories.amp.html") && !current.has(entry.name)) {
      fs.unlinkSync(path.join(ampFolder, entry.name));
    }
  }
}

module.exports = { generateAmpStories, writeAmpStories };
