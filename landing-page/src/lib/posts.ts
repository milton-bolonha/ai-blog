import fs from "node:fs";
import path from "node:path";
import parseFrontmatter from "../../../core/src/lib/parse-frontmatter.mjs";

export interface PostSummary {
  slug: string;
  title: string;
  date: string;
  author: string;
  public: true;
  published: true;
  featured?: boolean;
  technologies?: string[];
  keywords?: string[];
  link?: string;
  category?: string;
  description?: string;
  featuredImage?: string;
}

export interface PostData extends PostSummary {
  content: string;
}

// Only these frontmatter fields are part of the public catalogue.
function readPublicPost(directory: string, filename: string): PostData | undefined {
  const { data, content } = parseFrontmatter(fs.readFileSync(path.join(directory, filename), "utf8"));
  if (data.published !== true || data.public !== true || Boolean(data.draft)) return;
  const date = data.date instanceof Date ? data.date.toISOString() : data.date;
  if (typeof date !== "string" || !Number.isFinite(Date.parse(date))) {
    throw new Error("Invalid publication date in " + filename);
  }
  if (Date.parse(date) > Date.now()) return;
  if (typeof data.title !== "string" || typeof data.author !== "string") {
    throw new Error("Invalid publication metadata in " + filename);
  }
  const post: PostData = {
    slug: filename.slice(0, -3), title: data.title, author: data.author,
    date, public: true, published: true, content,
  };
  for (const field of ["link", "category", "description", "featuredImage"] as const) {
    if (typeof data[field] === "string") post[field] = data[field];
  }
  for (const field of ["keywords", "technologies"] as const) {
    if (Array.isArray(data[field])) post[field] = data[field].filter((v: unknown) => typeof v === "string");
  }
  if (typeof data.featured === "boolean") post.featured = data.featured;
  return post;
}

export function buildPublicPostIndex(directory: string) {
  const bySlug = new Map<string, PostData>();
  const summaries: PostSummary[] = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith(".md")) continue;
    const post = readPublicPost(directory, entry.name);
    if (!post) continue;
    bySlug.set(post.slug, post);
    const { content: _body, ...summary } = post;
    summaries.push(summary);
  }
  summaries.sort((a, b) => Date.parse(b.date) - Date.parse(a.date) || a.slug.localeCompare(b.slug));
  return { summaries, bySlug };
}

let buildIndex: ReturnType<typeof buildPublicPostIndex> | undefined;

function publicPostIndex() {
  const directory = path.join(process.cwd(), "content", "posts");
  // Next runs getStaticProps in separate workers. In dev, re-read after CMS edits.
  if (process.env.NODE_ENV !== "production") return buildPublicPostIndex(directory);
  return buildIndex ??= buildPublicPostIndex(directory);
}

export function getSortedPostsData(): PostSummary[] {
  return publicPostIndex().summaries;
}

export const getAllPosts = getSortedPostsData;

export function getFeaturedPosts(count: number) {
  return getSortedPostsData().filter((post) => post.featured).slice(0, count);
}

export function getPostData(slug?: string | string[]): PostData | undefined {
  return typeof slug === "string" ? publicPostIndex().bySlug.get(slug) : undefined;
}

export function getAllPostSlugs() {
  return getSortedPostsData().map(({ slug }) => ({ params: { slug } }));
}
