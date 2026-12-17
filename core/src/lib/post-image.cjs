// Decap stores bare filenames under the blog's posts directory. A leading slash
// instead refers to the origin, including the assets shared with the landing.
function postImagePath(value) {
  if (typeof value !== "string" || !value.trim()) return null;
  const image = value.trim();
  if (/^https?:\/\//i.test(image)) return image;
  if (/^(?:[a-z][\w+.-]*:|\/\/)|\\/.test(image)) return null;
  return image.startsWith("/") ? image : "/blog/posts/" + image;
}

module.exports = { postImagePath };
