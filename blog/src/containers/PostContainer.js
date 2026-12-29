import { adUnitSettings } from "../lib/public-google-settings";
import theme from "@/content/settings/theme.json";

import SinglePostWrapper from "@/components/SinglePostWrapper";

const PostContainer = ({ post, highlightImage, author, category, campaignMode, killSEO, faqTitle }) => {
  const { frontmatter, articleParts } = post;
  const includeAds = Boolean(adUnitSettings) && !killSEO && !campaignMode && theme.postsSettings.adsInsidePost;

  return (
    <SinglePostWrapper
      highlightImage={highlightImage}
      highlightAlt={frontmatter.imageAlt}
      date={frontmatter.date}
      dateModified={frontmatter.dateModified}
      author={author}
      category={category}
      title={frontmatter.title}
      slug={post.slug}
      excerpt={post.excerpt}
      promoNOread={campaignMode}
      postHeadings={post.postHeadings}
      timeToRead={post.timeToRead}
      articleParts={includeAds || articleParts.length < 2 ? articleParts : [articleParts.join("")]}
      relatedPosts={post.relatedPosts}
      faq={post.faq}
      faqTitle={faqTitle}
      readingPath={post.readingPath}
      killSEO={killSEO}
    />
  );
};

export default PostContainer;
