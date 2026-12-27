function storyHash(slug, slide) {
  return "#story=" + encodeURIComponent(slug) + "&slide=" + (slide + 1);
}

// A fragment or a locally saved position only selects a published item in THIS
// list. It never supplies the URL fetched by the reader.
function storyPosition(stories, hash) {
  if (!hash?.startsWith("#story=") || hash.length > 512) return null;
  const params = new URLSearchParams(hash.slice(1));
  const index = stories.findIndex(item => item.slug === params.get("story"));
  const slide = params.get("slide") || "1";
  if (index < 0 || !/^[1-9]\d{0,3}$/.test(slide)) return null;
  return { index, slide: Number(slide) - 1 };
}

module.exports = { storyHash, storyPosition };
