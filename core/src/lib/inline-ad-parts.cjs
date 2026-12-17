// Split only between top-level blocks, keeping tables, lists and their markup intact.
function getArticleParts(doc, includeAds) {
  if (!includeAds) return [doc.toString()];
  const breaks = new Set();
  for (const [tag, minimum] of [["h2", 14], ["h3", 13]]) {
    const headings = doc.querySelectorAll(tag);
    if (headings.length >= minimum && headings[8].parentNode === doc) breaks.add(headings[8]);
  }
  if (!breaks.size) return [doc.toString()];
  const parts = [""];
  for (const node of doc.childNodes) {
    if (breaks.has(node)) parts.push("");
    parts[parts.length - 1] += node.toString();
  }
  return parts;
}

module.exports = { getArticleParts };
