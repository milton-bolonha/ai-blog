import React, { useState } from "react";
import useLocation, { hasLocationPlaceholder } from "../services/use-location";
import { usePathname, useSearchParams } from "next/navigation";
import { parse } from "node-html-parser";
import { postImagePath } from "../lib/post-image.cjs";

import business from "@/content/settings/business.json";
import general from "@/content/settings/general.json";
import { trackBlogClick } from "@/src/lib/public-google-settings";

import SeoContainer from "@/containers/SeoContainer";
import PostContainer from "@/containers/PostContainer";
import HeaderContainer from "@/containers/HeaderContainer";
import FooterContainer from "@/containers/FooterContainer";
import DraftMode from "@/components/DraftMode";

const SinglePost = ({ post, killSEO = false, draftMode = false }) => {
  const [expandedPost, setExpandedPost] = useState(null);
  const promoVisitState = useSearchParams()?.getAll("ref").length === 1;
  const readMore = promoVisitState ? expandedPost === post.slug : null;
  const setReadMore = expanded => setExpandedPost(expanded ? post.slug : null);
  const doc = parse(post.content);
  const route = usePathname() || "/";
  const pathname = route === "/" ? "home" : route.replace(/^\/|\/$/g, "");
  const needsLocation = hasLocationPlaceholder(post.frontmatter.title);
  const { city, state } = useLocation(needsLocation && `${general?.siteUrl}/geolocation`);
  // console.log("doc::::");
  // console.log(doc);

  const pSelect = doc?.querySelector("p");
  const excerpt = pSelect?.text || "";

  let title = post?.frontmatter?.title?.replace(
    "{{city}}",
    city || "Los Angeles"
  );
  title = title?.replace("{{state}}", state || "California");

  const rawTags = post.frontmatter.tags ?? post.frontmatter.tag ?? [];
  const tags = Array.isArray(rawTags) ? rawTags : [rawTags];
  const image = postImagePath(post.frontmatter.image);

  const infos = {
    slug: "/" + post?.slug,
    title: killSEO ? "NO SEO" : `${title} - ${business?.brandName}`,
    headline: title,
    category: post.frontmatter.categories?.[0],
    description: post.frontmatter.description || excerpt,
    author: post?.frontmatter?.author || business?.brandName,
    authorType: post.frontmatter.authorType,
    featuredImage: image ? new URL(image, general.siteUrl).href : undefined,
    datePublished: post?.frontmatter?.date || general?.publishedDate,
    keywords: tags.length ? tags : business.brandKeywords,
    questions: [],
    topology: "post",
    articleBody: doc.structuredText,
  };

  return (
    <div className="single-post post-container">
      <DraftMode on={draftMode} isDraft={post?.frontmatter?.draft} />
      <SeoContainer killSeo={killSEO ? true : false} data={infos} />
      <HeaderContainer
        opt={{
          bgOne: "transparent",
          bgTwo: "transparent",
          classes: "header-block",
          pageHasMenu: false,
        }}
        // mainMenu={mainMenu}
        hasMenu={false}
        // hasMenu={index?.hasMenu}
        // scheduleLink={index.calendlyLink}
        gtag={"gtag"}
        gtagCounter={trackBlogClick}
        pathname={pathname}
      />

      <PostContainer
        siteKeywords={business.brandKeywords}
        highlightImage={image}
        authorImg={"imgHolder"}
        date={post?.frontmatter?.date || null}
        author={post?.frontmatter?.author || business?.brandName}
        html={post?.content || null}
        title={title || post?.frontmatter?.title}
        slug={post?.slug}
        category={
          post?.frontmatter?.categories[0] ||
          post?.frontmatter?.categories ||
          []
        }
        wordCount={10}
        promoVisitState={promoVisitState}
        setReadMore={setReadMore}
        readMore={readMore}
        tag={tags}
        excerpt={excerpt}
        parseContent={doc}
        readingPath={post.readingPath}
        relatedPosts={post.relatedPosts}
        city={city}
        state={state}
        killSEO={killSEO}
      />
      <FooterContainer />
    </div>
  );
};

export default SinglePost;
