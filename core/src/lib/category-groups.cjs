const slugify = require("slugify");

const fundamentals = "Fundamentos";
const subcategories = new Set(["acabamento", "imposicao"]);
const categorySlug = label => slugify(label).toLowerCase();

function getArchiveLabels(categories = []) {
  if (categories[0] === "Hide") return [];
  const labels = new Set(categories);
  if (categories.some(label => subcategories.has(categorySlug(label)))) labels.add(fundamentals);
  return [...labels];
}

function getCategoryLinks(posts) {
  const links = new Map();
  for (const { frontmatter } of posts) {
    const counted = new Set();
    for (const label of getArchiveLabels(frontmatter.categories)) {
      const href = categorySlug(label);
      if (counted.has(href)) continue;
      counted.add(href);
      if (!links.has(href)) links.set(href, { label, href, count: 0 });
      links.get(href).count++;
    }
  }
  return [...links.values()].sort((a, b) => b.count - a.count);
}

module.exports = { categorySlug, fundamentals, subcategories, getArchiveLabels, getCategoryLinks };
