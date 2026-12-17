import React from "react";

import general from "@/content/settings/general.json";
import { trackBlogClick } from "@/src/lib/public-google-settings";
import business from "@/content/settings/business.json";

import SeoContainer from "@/containers/SeoContainer";
import HeaderContainer from "@/containers/HeaderContainer";
import FooterContainer from "@/containers/FooterContainer";

const BlogPost = ({ page }) => {
  const { title } = page.frontmatter;
  const infos = {
    slug: "/" + page?.slug,
    title: `${title} - ${business?.brandName}`,
    description: page?.frontmatter?.description || business?.brandDescription,
    author: business?.brandName,
    keywords: page?.frontmatter?.tag || business?.brandKeywords,
    questions: [],
    topology: "page",
    articleUrl: `${general?.siteUrl}/${page?.slug}`,
  };
  return (
    <>
      <div className="single-post post-container single-page">
        <SeoContainer killSeo={false} data={infos} />
        <HeaderContainer
          opt={{
            bgOne: "transparent",
            bgTwo: "transparent",
            classes: "header-block",
            pageHasMenu: false,
          }}
          hasMenu={false}
          gtagCounter={trackBlogClick}
          gtag={"gtag"}
        />
        <main className="inner-page main-container-wrapper">
          <div className="main-container main-page">
            <h1>{title}</h1>
            <div dangerouslySetInnerHTML={{ __html: page.content }}></div>
          </div>
        </main>
        <FooterContainer />
      </div>
    </>
  );
};

export default BlogPost;
