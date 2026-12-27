import React from "react";
import TOCContainer from "@/containers/TOCContainer";
import PostByline from "./PostByline";
import { DesktopPostShare } from "./PostShare";

const PostLeftColumn = ({
  promoNOread,
  author,
  postHeadings,
  date,
  dateModified,
  timeToRead,
  slug,
  title,
}) => {
  return (
    <div className={`left-column ${promoNOread ? "none" : ""}`}>
      <div className="post-author post-author-infos desktop-only">
        <DesktopPostShare slug={slug} title={title} />
        <PostByline author={author} date={date} dateModified={dateModified} timeToRead={timeToRead} />
      </div>
      <TOCContainer tocs={postHeadings} display="desktop" />
    </div>
  );
};

export default PostLeftColumn;
