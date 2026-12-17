import React from "react";

import { adUnitSettings } from "../lib/public-google-settings";
import theme from "@/content/settings/theme.json";

import PostLeftColumn from "./PostLeftColumn";
import PostRightColumn from "./PostRightColumn";
import PostMainColumn from "./PostMainColumn";
import PostFooter from "./PostFooter";

const SinglePostWrapper = ({
  highlightImage,
  date,
  author,
  category,
  title,
  slug,
  setReadMore,
  topic,
  excerpt,
  promoNOread,
  postHeadings,
  timeToRead,
  articleParts,
  relatedPosts,
  readingPath,
  city,
  state,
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
              highlightImage={highlightImage}
              promoNOread={promoNOread}
              author={author}
              postHeadings={postHeadings}
              date={date}
              timeToRead={timeToRead}
            />
          ) : null}

          <PostMainColumn
            slug={slug}
            title={title}
            readingPath={readingPath}
            category={category}
            topic={topic}
            excerpt={excerpt}
            promoNOread={promoNOread}
            author={author}
            date={date}
            timeToRead={timeToRead}
            postHeadings={postHeadings}
            highlightImage={highlightImage}
            articleParts={articleParts}
            setReadMore={setReadMore}
          />
          {!promoNOread && (allowAds || relatedPosts.length > 1) && (
            <PostRightColumn
              key={slug}
              relatedPosts={relatedPosts}
              allowAds={allowAds}
              city={city}
              state={state}
              mainPostSlug={slug}
            />
          )}
        </div>
        {theme?.postsSettings?.bottomRow && !promoNOread && (allowAds || relatedPosts.length > 6) && (
          <PostFooter
            key={slug}
            allowAds={allowAds}
            relatedPosts={relatedPosts}
            mainPostSlug={slug}
            city={city}
            state={state}
          />
        )}
      </section>
    </article>
  );
};

export default SinglePostWrapper;
