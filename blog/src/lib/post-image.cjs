// Decap stores bare filenames under the blog's posts directory. A leading slash
// instead refers to the origin, including the assets shared with the landing.
function postImagePath(value) {
  if (typeof value !== "string" || !value.trim()) return null;
  const image = value.trim();
  if (/^https?:\/\//i.test(image)) return image;
  if (/^(?:[a-z][\w+.-]*:|\/\/)|\\/.test(image)) return null;
  return image.startsWith("/") ? image : "/blog/posts/" + image;
}

// As ilustrações da loja se repetem entre artigos. O editor pode fornecer um
// texto alternativo específico no Markdown sem associar um assunto à foto.
function postImageAlt(src, description) {
  return postImagePath(src) && typeof description === "string" ? description.trim() : "";
}

function adsCoverFile(src) {
  return /^\/blog\/posts\/capas\/([a-z0-9]+(?:-[a-z0-9]+)*\.jpg)$/.exec(postImagePath(src))?.[1];
}

function editorialImages(value, siteUrl, fallback) {
  const image = postImagePath(value);
  const card = new URL(image || fallback, siteUrl).href;
  return { card, alt: "" };
}

function socialCardFile(slug) {
  if (typeof slug !== "string" || !/^[\p{L}\p{N}_-]+$/u.test(slug)) {
    throw new Error("Slug de capa inválido.");
  }
  return slug + ".png";
}

function storyPosterFile(slug) {
  return socialCardFile(slug).replace(/\.png$/, "-vertical.png");
}

function socialUrl(file, siteUrl) {
  return new URL("social/" + file, siteUrl.replace(/\/+$/, "") + "/").href;
}

function socialCardUrl(slug, siteUrl) {
  return socialUrl(socialCardFile(slug), siteUrl);
}

function storyPosterUrl(slug, siteUrl) {
  return socialUrl(storyPosterFile(slug), siteUrl);
}

function socialCard(slug, title, siteUrl) {
  return { card: socialCardUrl(slug, siteUrl), alt: title, width: 1200, height: 630 };
}

module.exports = {
  postImagePath, postImageAlt, adsCoverFile, editorialImages, socialCardFile, socialCardUrl, socialCard,
  storyPosterFile, storyPosterUrl,
};
