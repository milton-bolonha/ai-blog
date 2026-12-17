import React from "react";

import pagesData from "@/content/cache/allPagesData.json";
import postsData from "@/content/cache/allPostsData.json";

import { getDataBySlug } from "../lib/getDatas";
import { getCategoryArchive } from "../lib/category-archive.cjs";
import { getPostReadingPath } from "../lib/post-reading-path.cjs";
import remarkOembed from "remark-oembed";
import markdownToHtml from "../lib/markdownToHtml.mjs";
import SinglePost from "../templates/single-post";
import SinglePage from "../templates/single-page";
import CategoryPage from "../templates/category-page";

const Post = (mdFile) => {
  if (mdFile.categorySlug) {
    return <CategoryPage {...mdFile} />;
  }
  if (mdFile?.parentFolder?.includes("posts")) {
    return <SinglePost post={mdFile} />;
  }
  if (mdFile?.parentFolder?.includes("pages")) {
    return <SinglePage page={mdFile} />;
  }
  return <SinglePost post={mdFile} />;
};

export default Post;

export const getStaticProps = async (context) => {
  if (!context) {
    throw new Error("Error: No !context!");
  }
  if (!context.params) {
    throw new Error("Error: No !context.params!");
  }

  const slug = context.params.slug;
  if (!slug) {
    throw new Error("Error: No !slug!");
  }

  const mdFileData = getDataBySlug(slug);
  if (!mdFileData) {
    const archive = getCategoryArchive(postsData.allPosts, slug);
    return archive ? { props: archive } : { notFound: true };
  }
  const content = await markdownToHtml(mdFileData.content, remarkOembed);
  const readingPath = mdFileData.parentFolder?.includes("posts")
    ? getPostReadingPath(postsData.allPosts, slug)
    : null;
  const category = mdFileData.frontmatter?.categories?.[0];
  const relatedPosts = !readingPath && category
    ? postsData.allPosts.filter(post => post.frontmatter.categories?.[0] === category)
      .slice(0, 10).map(({ slug, frontmatter }) => ({
        slug,
        frontmatter: {
          title: frontmatter.title,
          categories: frontmatter.categories,
          image: frontmatter.image || null,
        },
      }))
    : [];

  return {
    props: {
      ...mdFileData,
      content,
      readingPath,
      relatedPosts,
    },
  };
};

export const getStaticPaths = async () => {
  // console.log("Creating routes...");

  const postsSlugs = [
    ...new Set(postsData.allPosts.map((po) => po?.slug).flat()),
  ];
  const pagesSlugs = [
    ...new Set(pagesData.allPages.map((pa) => pa?.slug).flat()),
  ];
  const slugs = new Set([...postsSlugs, ...pagesSlugs, ...postsData.categories]);
  return {
    paths: [...slugs].map(slug => ({ params: { slug } })),
    fallback: false,
  };
};
