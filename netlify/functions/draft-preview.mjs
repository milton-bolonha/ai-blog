import path from "node:path";
import { createDraftPreview } from "../../core/src/lib/draft-preview.mjs";

// Netlify places included_files at their paths relative to the project root.
export default function draftPreview(request) {
  const handle = createDraftPreview({
    postsDirectory: path.resolve("content", "posts"),
    password: process.env.DRAFT_PREVIEW_PASSWORD,
  });
  return handle(request);
}

export const config = {
  path: ["/blog/draft", "/blog/draft/*"],
};
