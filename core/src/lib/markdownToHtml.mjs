import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import rehypeSanitize from "rehype-sanitize";
import rehypeRaw from "rehype-raw";
import { unified } from "unified";
import rehypeAutolinkHeadings from "rehype-autolink-headings";
import rehypeSlug from "rehype-slug";
import rehypeExternalLinks from "rehype-external-links";
import reWriteCloudinary from "./reWriteCloudinary.mjs";
import headings from "remark-autolink-headings";
import rehypeStringify from "rehype-stringify";
import supersub from "remark-supersub";

export default async function markdownToHtml(markdown, embedPlugin) {
  const processor = unified()
    .use(remarkParse)
    .use(supersub)
    .use(remarkRehype, { allowDangerousHtml: true });
  if (embedPlugin) processor.use(embedPlugin);
  const result = await processor
    .use(rehypeAutolinkHeadings)
    .use(rehypeRaw)
    .use(reWriteCloudinary)
    .use(rehypeSanitize)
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
