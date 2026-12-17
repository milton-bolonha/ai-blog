import matter from "gray-matter";

// The CMS writes YAML. Check the opening line before gray-matter chooses a parser.
export default function parseFrontmatter(source, options) {
  if (/^\uFEFF?---/.test(source) && !/^\uFEFF?---[ \t]*(?:yaml|yml)?[ \t]*(?:\r?\n|$)/i.test(source)) {
    throw new Error("Os metadados editoriais devem usar YAML.");
  }
  return matter(source, options ?? {});
}
