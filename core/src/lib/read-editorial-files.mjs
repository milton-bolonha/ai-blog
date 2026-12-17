import fs from "node:fs";
import path from "node:path";
import parseFrontmatter from "../../../shared/parse-frontmatter.mjs";

export const collectionNames = { post: "posts", page: "pages", author: "ai_authors", prompt: "ai_drafts" };

export function* readMDFiles(dir, type, root = dir) {
  for (const file of fs.readdirSync(dir, { withFileTypes: true })) {
    const filePath = path.join(dir, file.name);
    if (file.isDirectory()) {
      yield* readMDFiles(filePath, type, root);
      continue;
    }
    if (!file.isFile() || path.extname(file.name) !== ".md") continue;

    const raw = fs.readFileSync(filePath, "utf8");
    const { data, content, excerpt, isEmpty } = parseFrontmatter(
      type === "prompt" ? raw + "\r\nBody\r\n" : raw,
      { excerpt: true }
    );
    if (!content || isEmpty) throw new Error("Invalid editorial file: " + filePath);
    const hidden = Boolean(data.draft) || data.public === false || data.published === false;
    const date = data.date ?? (type === "post" && !hidden ? null : new Date());
    if (date === null || !Number.isFinite(new Date(date).getTime())) {
      throw new Error("Invalid publication date: " + filePath);
    }
    yield {
      slug: path.basename(file.name, ".md"),
      date,
      frontmatter: { ...data, date },
      fileName: file.name,
      relativePath: path.relative(root, filePath).split(path.sep).join("/"),
      parentFolder: collectionNames[type] ?? path.basename(root),
      draftMode: hidden,
      content,
      excerpt,
    };
  }
}
