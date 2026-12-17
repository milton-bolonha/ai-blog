import React from "react";
import TOCContainer from "@/containers/TOCContainer";
import PostByline from "./PostByline";
import { DesktopPostShare } from "./PostShare";

const PostLeftColumn = ({
  promoNOread,
  author,
  postHeadings,
  date,
  timeToRead,
  slug,
  title,
  highlightImage,
}) => {
  return (
    <div className={`left-column ${promoNOread ? "none" : ""}`}>
      <div className="post-author post-author-infos desktop-only">
        <DesktopPostShare slug={slug} title={title} image={highlightImage} />
        <PostByline author={author} date={date} timeToRead={timeToRead} />
      </div>
      <TOCContainer tocs={postHeadings} display="desktop" />
    </div>
  );
};

export default PostLeftColumn;
