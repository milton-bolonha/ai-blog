import React, { useState } from "react";

import SinglePostWrapper from "@/components/SinglePostWrapper";
import allPostsData from "@/content/cache/allPostsData.json";

const SinglePostContainer = ({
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
  tag,
}) => {
  const [toggle, setToggle] = useState(false);
  const doc = parseContent;
  const postHeadings =
    doc?.querySelectorAll("h2").length > 0
      ? doc?.querySelectorAll("h2")
      : doc?.querySelectorAll("h3");

  function handleToggle() {
    return setToggle(!toggle);
  }
  const timeToRead = (text) => {
    const words = text.split(" ");
    const minutes = Math.floor(words.length / 200);
    return minutes;
  };
  const relatedPosts = allPostsData.allPosts
    .filter((post) => post?.frontmatter?.categories[0] === category)
    .slice(0, 10);
  const promoNOread = promoVisitState === true && readMore === false;
  const promoNEVERread = promoVisitState === true && readMore !== null;
  const noPromoNEVERread = promoVisitState === false && readMore === null;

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
      promoNEVERread={promoNEVERread}
      noPromoNEVERread={noPromoNEVERread}
      postHeadings={postHeadings}
      handleToggle={handleToggle}
      timeToRead={timeToRead(doc.text)}
      toggle={toggle}
      replacedHtml={html}
      relatedPosts={relatedPosts}
      city={city}
      state={state}
      killSEO={killSEO}
    />
  );
};

export default SinglePostContainer;
