import React from "react";

import { adUnitSettings } from "../lib/public-google-settings";
import theme from "@/content/settings/theme.json";

import PostLeftColumn from "./PostLeftColumn";
import PostRightColumn from "./PostRightColumn";
import PostMainColumn from "./PostMainColumn";
import PostFooter from "./PostFooter";

const SinglePostWrapper = ({
  highlightImage,
  highlightAlt,
  date,
  dateModified,
  author,
  category,
  title,
  slug,
  excerpt,
  promoNOread,
  postHeadings,
  timeToRead,
  articleParts,
  faq,
  faqTitle,
  relatedPosts,
  readingPath,
  killSEO,
}) => {
  const allowAds = !promoNOread && !killSEO && Boolean(adUnitSettings);
  return (
    <article>
      <section>
        <div className={`main-post ${promoNOread ? "promoVisit" : ""}`}>
          {theme?.postsSettings?.leftColumn ? (
            <PostLeftColumn
              slug={slug}
              title={title}
              promoNOread={promoNOread}
              author={author}
              postHeadings={postHeadings}
              date={date}
              dateModified={dateModified}
              timeToRead={timeToRead}
            />
          ) : null}

          <PostMainColumn
            slug={slug}
            showStory={!killSEO && !promoNOread}
            relatedStories={relatedPosts}
            title={title}
            readingPath={readingPath}
            category={category}
            excerpt={excerpt}
            promoNOread={promoNOread}
            author={author}
            date={date}
            dateModified={dateModified}
            timeToRead={timeToRead}
            postHeadings={postHeadings}
            highlightImage={highlightImage}
            highlightAlt={highlightAlt}
            articleParts={articleParts}
            faq={faq}
            faqTitle={faqTitle}
          />
          {theme.postsSettings.rightColumn && !promoNOread && (allowAds || relatedPosts.length > 0) && (
            <PostRightColumn
              key={slug}
              relatedPosts={relatedPosts.slice(0, 5)}
              allowAds={allowAds}
            />
          )}
        </div>
        {theme?.postsSettings?.bottomRow && !promoNOread && (allowAds || relatedPosts.length > 6) && (
          <PostFooter
            key={slug}
            allowAds={allowAds}
            relatedPosts={relatedPosts.slice(5)}
          />
        )}
      </section>
    </article>
  );
};

export default SinglePostWrapper;
