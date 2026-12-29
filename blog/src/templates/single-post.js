import React, { createContext, useContext } from "react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { CampaignProvider, useCampaignContext } from "@/services/context";
import { postImagePath } from "../lib/post-image.cjs";
import { validRegion, faqHeading } from "../lib/post-region.cjs";
import { getArchiveLabels } from "../lib/category-groups.cjs";

import business from "@/content/settings/business.json";
import general from "@/content/settings/general.json";
import { trackBlogClick } from "@/src/lib/public-google-settings";

import SeoContainer from "@/containers/SeoContainer";
import HeaderContainer from "@/containers/HeaderContainer";
import FooterContainer from "@/containers/FooterContainer";
import DraftMode from "@/components/DraftMode";

// Next supplies only loading state to the fallback. Use the route data already
// available so client-side transitions can show the article before its JS arrives.
const PendingArticle = createContext(null);

function ArticleIntro({ error, retry }) {
  const post = useContext(PendingArticle);
  return (
    <article className="main-post">
      <div className="container">
        <h1 id={post.readingPath?.tutorials ? "tutorial" : undefined}>{post.frontmatter.title}</h1>
        <p className="excerpt">{post.excerpt || post.frontmatter.description}</p>
        {error ? (
          <div role="alert">
            <p>Não foi possível carregar o artigo completo.</p>
            <button type="button" onClick={retry}>Tentar novamente</button>
          </div>
        ) : <p role="status">Carregando artigo…</p>}
      </div>
    </article>
  );
}

const PostContainer = dynamic(() => import("@/containers/PostContainer"), { loading: ArticleIntro });

const Article = ({ post, killSEO = false, draftMode = false }) => {
  const { campaignMode } = useCampaignContext();
  const route = usePathname() || "/";
  const pathname = route === "/" ? "home" : route.replace(/^\/|\/$/g, "");
  const title = post.frontmatter.title;
  const rawTags = post.frontmatter.tags ?? post.frontmatter.tag ?? [];
  const tags = Array.isArray(rawTags) ? rawTags : [rawTags];
  const image = postImagePath(post.frontmatter.image);
  const { adsLanguage, adsMarket } = post.frontmatter;
  const language = validRegion(adsLanguage, adsMarket) ? adsLanguage : undefined;

  const infos = {
    slug: "/" + post?.slug,
    title: killSEO ? `Prévia de ${title}` : `${title} | ${business.brandName}`,
    headline: title,
    category: getArchiveLabels(post.frontmatter.categories)[0],
    description: post.frontmatter.description || post.excerpt,
    author: post?.frontmatter?.author || business?.brandName,
    authorType: post.frontmatter.authorType,
    featuredImage: image,
    datePublished: post?.frontmatter?.date || general?.publishedDate,
    dateModified: post.frontmatter.dateModified,
    keywords: tags.length ? tags : business.brandKeywords,
    topology: "post",
    adsLanguage, adsMarket,
    faq: campaignMode ? [] : post.faq,
  };

  return (
    <div className="single-post post-container">
      <DraftMode on={draftMode} isDraft={post?.frontmatter?.draft} />
      <SeoContainer killSeo={killSEO} data={infos} />
      <HeaderContainer
        opt={{
          bgOne: "transparent",
          bgTwo: "transparent",
          classes: "header-block",
          pageHasMenu: false,
        }}
        hasMenu={false}
        gtag={"gtag"}
        gtagCounter={trackBlogClick}
        pathname={pathname}
      />

      <main id="conteudo" tabIndex={-1} lang={language}>
        <PendingArticle.Provider value={post}>
          <PostContainer post={post} category={infos.category} author={infos.author} faqTitle={faqHeading(language)}
            highlightImage={image} campaignMode={campaignMode} killSEO={killSEO} />
        </PendingArticle.Provider>
      </main>
      <FooterContainer />
    </div>
  );
};

export default function SinglePost(props) {
  return (
    <CampaignProvider key={props.post.slug}>
      <Article {...props} />
    </CampaignProvider>
  );
}
