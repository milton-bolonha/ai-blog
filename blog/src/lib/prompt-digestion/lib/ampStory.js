const path = require("node:path");
const fs = require("fs-extra");
const { webUrl } = require("./markup");
const { postImageAlt, socialCard, storyPosterUrl } = require("../../post-image.cjs");
const { storyHtml } = require("../bin/ampStories");
const { storyContent, fit } = require("./storySections");
const { latestStories, storyPosts } = require("../../story-sequence.cjs");
const { postRegion } = require("../../post-region.cjs");

function picture(source, base) {
  if (!source || typeof source !== "string" || /^(?:\/\/|\\)/.test(source.trim())) return "";
  const url = webUrl(source, base);
  return url.startsWith("https://") ? url : "";
}

async function generateAmpStories(_pages, posts, siteUrl, postAuthorLogo, brandName, cardLogo) {
  const logo = picture(postAuthorLogo, siteUrl);
  if (!logo || !brandName?.trim()) throw new Error("Confira a marca e o logotipo do Web Story.");
  const base = siteUrl + "/posts/";
  const origin = new URL(siteUrl).origin;
  const publicPosts = storyPosts(posts || []);
  const queue = latestStories(publicPosts);
  const following = new Map(queue.map(({ slug }, i) => [slug, queue[i + 1]]));
  return publicPosts.map(item => {
    const { frontmatter: meta, slug } = item;
    const region = postRegion(meta);
    const labels = {
      pt: ["Na prática", "Guia completo"],
      es: ["En la práctica", "Guía completa"],
      en: ["In practice", "Complete guide"],
    }[region.language.slice(0, 2)];
    const title = fit((meta.storyTitle || meta.title || "").trim(), 80);
    if (!title) throw new Error("Falta o título do Web Story.");
    const canonical = webUrl("amp/" + encodeURIComponent(slug) + ".stories.amp.html", siteUrl + "/");
    const articleUrl = webUrl(encodeURIComponent(slug) + "/", siteUrl + "/");
    const original = meta.image || item.featuredImage;
    const image = picture(original, base) || picture(cardLogo, base) || logo;
    const alt = postImageAlt(original, meta.imageAlt);
    const description = fit((meta.description || title).trim(), 160);
    const author = meta.author && {
      "@type": meta.authorType === "Organization" || meta.author === brandName ? "Organization" : "Person",
      name: meta.author,
    };
    const { sections, conclusion, lead } = storyContent(item);
    const intro = lead || (description !== title ? description : "");
    const pages = [{ image, alt, title, text: intro }];
    // Uma foto de outra seção não deve substituir a capa de um passo sem imagem.
    const localImages = sections.some(section => section.image);
    for (const [i, section] of sections.entries()) {
      const src = picture(section.image || (!localImages && item.innerImgs?.[i]), base);
      const pageImage = src || image;
      pages.push({
        image: pageImage,
        alt: pageImage === image ? "" : section.alt || section.title,
        title: section.title.replace(/^\d+[.)]\s+/, ""),
        text: section.text,
      });
    }
    pages.push({
      image, alt: "",
      title: labels[conclusion ? 0 : 1],
      text: conclusion || (intro !== description ? description : title),
    });
    const next = following.get(slug);
    const nextStory = next && {
      title: next.frontmatter.storyTitle || next.frontmatter.title,
      href: webUrl("amp/" + encodeURIComponent(next.slug) + ".stories.amp.html", siteUrl + "/"),
    };
    const ampAssembleContent = storyHtml({
      title, description, canonical, articleUrl, brandName, logo, pages, region,
      cover: { poster: storyPosterUrl(slug, siteUrl), ...socialCard(slug, meta.title || title, siteUrl) },
      dateModified: meta.dateModified,
      author, date: item.date || meta.date, category: meta.categories?.[0], nextStory, blogUrl: siteUrl + "/",
    });
    // A compact, plain-text version for the blog reader. Local assets follow
    // the current origin even when previewing an export on localhost.
    const reader = { slug, category: meta.categories?.[0] || "", pages: pages.map(page => {
      const url = new URL(page.image);
      return { ...page, image: url.origin === origin ? url.pathname + url.search : page.image };
    }) };
    return { title, slug, canonical, ampAssembleContent, reader };
  });
}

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
  for (const { slug, ampAssembleContent, reader } of ampStories) {
    if (typeof slug !== "string" || !slug || /[/\\:]/.test(slug)) throw new Error("Invalid AMP slug.");
    for (const [name, contents] of [
      [slug + ".stories.amp.html", ampAssembleContent],
      [slug + ".stories.json", JSON.stringify(reader)],
    ]) {
      const target = path.join(ampFolder, name);
      if (fs.lstatSync(target, { throwIfNoEntry: false })?.isSymbolicLink()) throw new Error("Invalid AMP target.");
      fs.writeFileSync(target, contents);
      current.add(name);
    }
  }
  for (const entry of fs.readdirSync(ampFolder, { withFileTypes: true })) {
    if (entry.isFile() && /\.stories\.(amp\.html|json)$/.test(entry.name) && !current.has(entry.name)) {
      fs.unlinkSync(path.join(ampFolder, entry.name));
    }
  }
}

module.exports = { generateAmpStories, writeAmpStories };
