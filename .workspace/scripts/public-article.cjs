// A divulgação pública e os materiais locais partem do mesmo recorte editorial.
function isPublicArticle(post, now) {
  const meta = post.frontmatter;
  return !post.draftMode && meta?.layout === "post" && meta.draft === false &&
    meta.public !== false && meta.published !== false && !meta.categories?.includes("Hide") &&
    new Date(post.date ?? meta.date).getTime() <= now;
}

module.exports = { isPublicArticle };
