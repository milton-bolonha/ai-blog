import React from "react";
import Link from "next/link";
import Image from "next/image";
import AdUnit from "./AdUnit";
import slugify from "slugify";

import theme from "@/content/settings/theme.json";
import { markLogo } from "../lib/blog-brand";
import { useCampaignContext } from "@/services/context";
import TOCContainer from "@/containers/TOCContainer";
import PostByline from "./PostByline";
import { MobilePostShare } from "./PostShare";
import PostReadingPath, { ReadingPosition, useTutorialRoute } from "./PostReadingPath";

const PostMainColumn = ({
  category,
  topic,
  excerpt,
  author,
  date,
  timeToRead,
  postHeadings,
  highlightImage,
  articleParts,
  promoNOread,
  title,
  slug,
  setReadMore,
  readingPath,
}) => {
  const { setFirstShot } = useCampaignContext();
  const tutorialRoute = useTutorialRoute();
  const tutorialMode = tutorialRoute && Boolean(readingPath?.tutorials);
  return (
    <div className="container">
      {promoNOread ? null : (
        <nav className="breadcrumb">
          <Link href="/" className="mark" aria-label="Página inicial do blog">
            <Image
              src={markLogo}
              alt=""
              width={20}
              height={20}
            />
          </Link>
          <ul>
            <li>
              <span className="search-hold">{`❯`}</span>
              <Link
                href={
                  "/" +
                  slugify(category || category[0] || "general").toLowerCase()
                }
              >
                {category || "general"}
              </Link>
            </li>
            <li>
              <span className="search-hold">{`❯`}</span>
              <p>{topic?.split(",")[0] || "general"}</p>
            </li>
          </ul>
        </nav>
      )}
      <h1 id={readingPath?.tutorials ? "tutorial" : undefined}>{title}</h1>
      {readingPath && !promoNOread && (
        <ReadingPosition path={readingPath} tutorialMode={tutorialMode} />
      )}

      {promoNOread ? (
        <>
          <p className="excerpt">{excerpt}</p>
        </>
      ) : null}
      {!promoNOread ? (
        <>
          <div className="post-author post-author-infos mobile-only">
            <PostByline author={author} date={date} timeToRead={timeToRead} />
            <MobilePostShare key={slug} title={title} slug={slug} />
          </div>
          {theme?.postsSettings?.leftColumn ? (
            <TOCContainer tocs={postHeadings} display="mobile" />
          ) : null}

          {highlightImage && (
            <Image
              src={highlightImage}
              alt=""
              className="post-highlight-img"
              width={560}
              height={300}
            />
          )}
          {articleParts.map((html, index) => (
            <React.Fragment key={index}>
              {index > 0 && <AdUnit key={slug} />}
              <div className="post-article-content" dangerouslySetInnerHTML={{ __html: html }} />
            </React.Fragment>
          ))}
          {readingPath && <PostReadingPath path={readingPath} tutorialMode={tutorialMode} />}
        </>
      ) : null}
      {promoNOread ? (
        <a
          href="#"
          className="read-more"
          onClick={() => {
            setReadMore(true);
            setFirstShot(true);
          }}
        >
          Read More
        </a>
      ) : null}
    </div>
  );
};

export default PostMainColumn;
