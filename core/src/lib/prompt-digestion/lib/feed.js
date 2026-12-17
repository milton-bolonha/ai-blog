const { Feed } = require("feed");
const path = require("node:path");
const showdown = require("showdown");
const sanitizeHtml = require("sanitize-html");
const { webUrl } = require("./markup");

function addHackSeconds(date, seconds) {
  date.setSeconds(date.getSeconds() + seconds);
  return date;
}

/**
 * Creates a Feed instance based on the provided parameters.
 *
 * @param {string} brandName - The name of the brand.
 * @param {string} brandEmail - The email of the brand.
 * @param {string} brandDescription - The description of the brand.
 * @param {string} siteUrl - The URL of the site.
 * @param {string} i18n - The language of the feed.
 * @param {string} cardLogo - The logo of the brand.
 * @param {string} faviconLogo - The favicon of the brand.
 * @returns {Feed} A new Feed instance.
 */
function createFeed({
  brandName,
  brandEmail,
  brandDescription,
  siteUrl,
  i18n,
  cardLogo,
  faviconLogo,
}) {
  return new Feed({
    title: `${brandName} Atom Feed`,
    description: brandDescription,
    id: siteUrl + "/",
    link: siteUrl + "/",
    language: i18n,
    image: cardLogo,
    favicon: faviconLogo,
    copyright: `© ${new Date().getFullYear()} ${brandName}. All Rights Reserved.`,
    generator: `${brandDescription} Feed`,
    feedLinks: {
      atom: siteUrl + "/atom-feed.xml",
      rss: siteUrl + "/rss-feed.xml",
    },
    author: {
      name: brandName,
      email: brandEmail,
      link: siteUrl,
    },
  });
}

function createEditorialFeed(params) {
  const {
    postsDatas,
    pagesDatas,
    siteDescription,
    siteUrl,
    i18n,
    brandName,
    brandEmail,
    logos,
    categories,
  } = params;

  if (!Array.isArray(postsDatas) || !Array.isArray(pagesDatas)) throw new Error("Missing feed data");

  const feed = createFeed({
    brandName: brandName,
    brandEmail: brandEmail,
    brandDescription: siteDescription,
    siteUrl: siteUrl,
    i18n: i18n,
    cardLogo: webUrl(logos.cardLogo, siteUrl + "/"),
    faviconLogo: webUrl(logos.faviconLogo || logos.favicon || "/blog/brandimages/favicon.ico", siteUrl + "/"),
  });

  const converter = new showdown.Converter();

  postsDatas.concat(pagesDatas).forEach((item, index) => {
    let image = item.frontmatter.image || logos.cardLogo;
    const imageExt = path.extname(image);
    if (imageExt === "") image += ".jpg";
    const content = sanitizeHtml(converter.makeHtml(item.content), {
      allowedTags: [...sanitizeHtml.defaults.allowedTags, "img"],
    });

    feed.addItem({
      title: item.frontmatter.title,
      id: `${siteUrl}/${item.slug}`,
      link: `${siteUrl}/${item.slug}`,
      description: item.frontmatter.pageDescription || "no description",
      content,
      author: [
        {
          name: item.frontmatter.author || brandName,
          email: brandEmail,
          link: siteUrl,
        },
      ],
      date: new Date(item.date || addHackSeconds(new Date(), index)),
      image: webUrl(image, siteUrl + "/"),
    });
  });

  categories.forEach((cat) => {
    feed.addCategory(cat);
  });

  return feed;
}

module.exports = { createFeed, addHackSeconds, createEditorialFeed };
