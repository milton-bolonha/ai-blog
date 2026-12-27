import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import rehypeRaw from "rehype-raw";
import { unified } from "unified";
import rehypeAutolinkHeadings from "rehype-autolink-headings";
import rehypeSlug from "rehype-slug";
import rehypeExternalLinks from "rehype-external-links";
import reWriteCloudinary from "./reWriteCloudinary.mjs";
import headings from "remark-autolink-headings";
import rehypeStringify from "rehype-stringify";
import { visit, SKIP } from "unist-util-visit";
import supersub from "remark-supersub";

const articleSchema = {
  ...defaultSchema,
  tagNames: [...defaultSchema.tagNames, "caption", "figure", "figcaption"],
};

const parseMarkdown = unified()
  .use(remarkParse)
  .use(supersub)
  .use(remarkRehype, { allowDangerousHtml: true })
  .freeze();

// Feeds and metadata use the same HTML policy as articles, without embeds or UI markup.
const editorialHtml = parseMarkdown()
  .use(rehypeRaw)
  .use(rehypeSanitize, articleSchema)
  .use(rehypeStringify);

export function renderEditorialHtml(markdown) {
  return String(editorialHtml.processSync(markdown));
}

// Preserve the native caption, rows and headers. Wider tables can scroll
// independently of the article, including when navigated by keyboard.
function responsiveTables() {
  return tree => visit(tree, "element", (table, index, parent) => {
    if (table.tagName !== "table") return;
    const header = table.children.find(child => child.tagName === "thead");
    const row = header?.children.find(child => child.tagName === "tr");
    const headings = row?.children.filter(child => child.tagName === "th") ?? [];
    for (const heading of headings) {
      heading.properties.scope ??= "col";
    }
    parent.children[index] = {
      type: "element",
      tagName: "div",
      properties: {
        className: ["article-table"],
        ...(headings.length > 3 && {
          tabIndex: 0, role: "region", ariaLabel: "Tabela com rolagem horizontal",
        }),
      },
      children: [table],
    };
    return SKIP;
  });
}

export default async function markdownToHtml(markdown, embedPlugin) {
  const processor = parseMarkdown();
  if (embedPlugin) processor.use(embedPlugin);
  const result = await processor
    .use(rehypeAutolinkHeadings)
    .use(rehypeRaw)
    .use(reWriteCloudinary)
    .use(rehypeSanitize, articleSchema)
    .use(responsiveTables)
    .use(rehypeStringify)
    .use(rehypeSlug)
    .use(rehypeExternalLinks, {
      target: "_blank",
      properties: {
        class: "external-link",
      },
      protocols: ["https"],
    })
    .use(headings, {
      behavior: "wrap",
      linkProperties: {
        className: "anchor",
      },
    })
    .process(markdown);

  return String(result);
}
