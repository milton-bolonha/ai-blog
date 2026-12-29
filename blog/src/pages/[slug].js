import React from "react";

import pagesData from "@/content/cache/allPagesData.json";
import postsData from "@/content/cache/allPostsData.json";

import { getDataBySlug } from "../lib/getDatas";
import { getCategoryArchive } from "../lib/category-archive.cjs";
import { categoryStories } from "../lib/story-sequence.cjs";
import { getPostReadingPath } from "../lib/post-reading-path.cjs";
import { prepareRecommendations } from "../lib/post-recommendations.cjs";
import { editorialFaq } from "../lib/editorial-faq.cjs";
import remarkOembed from "remark-oembed";
import markdownToHtml from "../lib/markdownToHtml.mjs";
import SinglePage from "../templates/single-page";
import CategoryPage from "../templates/category-page";
import SinglePost from "../templates/single-post";

export default function Post(props) {
  if (props.categorySlug) return <CategoryPage {...props} />;
  if (props.parentFolder === "pages") return <SinglePage page={props} />;
  return <SinglePost post={props} />;
}

const publishedFields = new Set([
  "title", "date", "dateModified", "description", "pageDescription", "author", "authorType", "categories", "tags", "tag", "image", "imageAlt",
  "adsLanguage", "adsMarket",
]);

export const getStaticProps = async ({ params: { slug } }) => {
  const mdFileData = getDataBySlug(slug);
  if (!mdFileData) {
    const archive = getCategoryArchive(postsData.allPosts, slug);
    return archive ? { props: categoryStories(archive) } : { notFound: true };
  }
  const content = await markdownToHtml(mdFileData.content, remarkOembed);
  const article = mdFileData.parentFolder?.includes("posts")
    ? prepareRecommendations(postsData.allPosts, mdFileData, content, getPostReadingPath(postsData.allPosts, slug))
    : { content };

  return {
    props: {
      slug,
      parentFolder: mdFileData.parentFolder,
      faq: editorialFaq(mdFileData.frontmatter.faq),
      frontmatter: Object.fromEntries(
        Object.entries(mdFileData.frontmatter).filter(([key]) => publishedFields.has(key))
      ),
      ...article,
    },
  };
};

export const getStaticPaths = async () => {
  const slugs = [
    ...postsData.allPosts.map(post => post.slug),
    ...pagesData.allPages.map(page => page.slug),
    ...postsData.categories,
  ];
  return {
    paths: slugs.map(slug => ({ params: { slug } })),
    fallback: false,
  };
};
