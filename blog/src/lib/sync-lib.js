const fs = require("fs-extra");
const { collectionNames, readMDFiles } = require("./read-editorial-files.mjs");
const { parse } = require("node-html-parser");
const path = require("path");
const { getCategoryLinks } = require("./category-groups.cjs");
const { renderEditorialHtml } = require("./markdownToHtml.mjs");

const defaultContentFolder = path.resolve(__dirname, "../../../content");

function mdDatas(allMDdata) {
  return JSON.stringify(
    allMDdata.map((ps) => {
      const htmlParse = parse(renderEditorialHtml(ps?.content));

      const innerImgs = htmlParse
        .querySelectorAll("img")
        .map((img) => img.getAttribute("src"));

      const innerHeadingstext = htmlParse
        .querySelectorAll("h1, h2, h3, h4, h5, h6")
        .map((heading) => heading.text.trim())
        .filter((text) => text !== "Citations:");

      const firstParagraph = htmlParse.querySelector("p")?.textContent || "";

      return {
        frontmatter: ps?.frontmatter,
        slug: ps?.slug,
        date: ps?.frontmatter.date || new Date(),
        featuredImage: ps?.frontmatter.image || null,
        innerImgs: innerImgs || [],
        headings: innerHeadingstext || [],
        content: ps?.content,
        relativePath: ps.relativePath,
        fileName: ps?.fileName,
        parentFolder: ps?.parentFolder,
        excerpt: ps?.excerpt,
        draftMode: ps.draftMode,
        firstParagraph: firstParagraph,
      };
    })
  );
}

async function createJsonAllMDFiles(contentFolder = defaultContentFolder) {
  const files = Object.entries(collectionNames).flatMap(([type, name]) => {
    const folder = path.join(contentFolder, name);
    return fs.existsSync(folder) ? Array.from(readMDFiles(folder, type)) : [];
  });
  const now = Date.now();
  const byDate = files.sort((a, b) => new Date(b.date) - new Date(a.date));
  const published = byDate.filter(file => !file.draftMode && new Date(file.date).getTime() <= now);
  const allPagesData = published.filter(file => file.parentFolder === "pages");
  const allPostsData = published.filter(file => file.parentFolder === "posts");
  const scheduledPosts = byDate.filter(file =>
    file.parentFolder === "posts" && !file.draftMode && new Date(file.date).getTime() > now
  );
  const allAIauthorsData = files.filter(file => file.parentFolder === "ai_authors");
  const allPromptsData = files.filter(file => file.parentFolder === "ai_drafts");

  const categoryLinks = getCategoryLinks(allPostsData);
  const postsCategories = categoryLinks.map(({ href }) => href);

  const allPagesDataJSON = JSON.stringify({ allPages: allPagesData });
  const allPostsDataJSON = JSON.stringify({
    categories: postsCategories,
    allPosts: allPostsData,
  });

  fs.ensureDirSync(path.join(contentFolder, "cache"));
  const writeJson = (fileName, data, description) => {
    const filePath = path.join(contentFolder, "cache/" + fileName);
    fs.writeFileSync(filePath, data);
    console.log(`✔️ [${description}] - ${fileName} stored successfully.`);
  };

  writeJson("categoryLinks.json", JSON.stringify(categoryLinks), "Categorias do blog");
  writeJson("allPagesData.json", allPagesDataJSON, "Pages MD to JSON");

  writeJson("allPostsData.json", allPostsDataJSON, "Posts MD to JSON");

  const postsData = mdDatas(allPostsData);
  writeJson("postsDatas.json", postsData, "Posts MD to JSON");

  const scheduledPostsData = JSON.stringify(scheduledPosts.map(({ date }) => ({ date })));
  writeJson(
    "scheduledPosts.json",
    scheduledPostsData,
    "Scheduled Posts to JSON"
  );

  const authorsData = mdDatas(allAIauthorsData);

  writeJson("authorsData.json", authorsData, "Ai Authors Data to JSON");

  const promptsData = mdDatas(allPromptsData);
  writeJson("prompts.json", promptsData, "Prompts Data to JSON");
}

module.exports = {
  readMDFiles,
  createJsonAllMDFiles,
};
