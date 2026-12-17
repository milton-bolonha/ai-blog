import { getArticleParts } from "../lib/inline-ad-parts.cjs";
import { adUnitSettings } from "../lib/public-google-settings";
import theme from "@/content/settings/theme.json";

import SinglePostWrapper from "@/components/SinglePostWrapper";

const PostContainer = ({
  highlightImage,
  authorImg,
  date,
  author,
  html,
  category,
  title,
  slug,
  promoVisitState,
  setReadMore,
  readMore,
  excerpt,
  parseContent,
  city,
  killSEO,
  state,
  siteKeywords,
  tag,
  readingPath,
  relatedPosts = [],
}) => {
  const doc = parseContent;
  const postHeadings =
    doc?.querySelectorAll("h2").length > 0
      ? doc?.querySelectorAll("h2")
      : doc?.querySelectorAll("h3");

  const timeToRead = (text) => {
    const words = text.split(" ");
    const minutes = Math.floor(words.length / 200) + 1;
    return minutes;
  };

  const promoNOread = promoVisitState === true && readMore === false;
  const includeAds = Boolean(adUnitSettings) && !killSEO && !promoNOread && theme.postsSettings.adsInsidePost;
  const articleParts = getArticleParts(doc, includeAds);

  return (
    <SinglePostWrapper
      highlightImage={highlightImage}
      authorImg={authorImg}
      date={date}
      author={author}
      category={category}
      title={title}
      slug={slug}
      promoVisitState={promoVisitState}
      setReadMore={setReadMore}
      readMore={readMore}
      topic={tag[0] || "General"}
      excerpt={excerpt}
      promoNOread={promoNOread}
      postHeadings={postHeadings}
      timeToRead={timeToRead(doc.text)}
      articleParts={articleParts}
      relatedPosts={relatedPosts}
      readingPath={readingPath}
      city={city}
      state={state}
      killSEO={killSEO}
    />
  );
};

export default PostContainer;
