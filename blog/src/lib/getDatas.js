import pagesData from "@/content/cache/allPagesData.json";
import postsData from "@/content/cache/allPostsData.json";

export function getDataBySlug(slug) {
  return postsData.allPosts.find((post) => post.slug === slug)
    ?? pagesData.allPages.find((page) => page.slug === slug)
    ?? null;
}
