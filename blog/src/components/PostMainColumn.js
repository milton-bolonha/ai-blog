import React, { useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import AdUnit from "./AdUnit";
import EditorialFaq from "./EditorialFaq";
import { categorySlug } from "../lib/category-groups.cjs";

import theme from "@/content/settings/theme.json";
import { postImageAlt } from "../lib/post-image.cjs";
import { markLogo } from "../lib/blog-brand";
import { useCampaignContext } from "@/services/context";
import TOCContainer from "@/containers/TOCContainer";
import PostByline from "./PostByline";
import { MobilePostShare } from "./PostShare";
import PostReadingPath, { ReadingPosition, useTutorialRoute } from "./PostReadingPath";
import styles from "../styles/PostMainColumn.module.scss";

const PostMainColumn = ({
  category,
  excerpt,
  author,
  date,
  dateModified,
  timeToRead,
  postHeadings,
  highlightImage,
  highlightAlt,
  articleParts,
  faq,
  faqTitle,
  promoNOread,
  title,
  slug,
  showStory,
  relatedStories,
  readingPath,
}) => {
  const { expand } = useCampaignContext();
  const heading = useRef(null);
  const tutorialRoute = useTutorialRoute();
  const tutorialMode = tutorialRoute && Boolean(readingPath?.tutorials);
  return (
    <div className="container">
      {promoNOread ? null : (
        <nav className="breadcrumb" aria-label="Caminho do artigo">
          <ol className={styles.crumbs}>
            <li>
              <Link href="/" aria-label="Blog" prefetch={false}>
                <Image src={markLogo} alt="" width={20} height={20} />
              </Link>
            </li>
            {category && <li><Link href={"/" + categorySlug(category) + "/"} prefetch={false}>{category}</Link></li>}
            <li><span aria-current="page">{title}</span></li>
          </ol>
        </nav>
      )}
      <h1 ref={heading} tabIndex={-1} id={readingPath?.tutorials ? "tutorial" : undefined}>{title}</h1>
      {!promoNOread && (readingPath || showStory) && (
        <ReadingPosition path={readingPath} tutorialMode={tutorialMode} storySlug={showStory ? slug : null}
          title={title} relatedStories={relatedStories} />
      )}

      {promoNOread ? (
        <>
          <p className="excerpt">{excerpt}</p>
          <button
            type="button"
            className={`read-more ${styles.expand}`}
            onClick={() => {
              heading.current?.focus({ preventScroll: true });
              expand();
            }}
          >
            Continuar a leitura
          </button>
        </>
      ) : (
        <>
          <div className="post-author post-author-infos mobile-only">
            <PostByline author={author} date={date} dateModified={dateModified} timeToRead={timeToRead} />
            <MobilePostShare key={slug} title={title} slug={slug} />
          </div>
          {theme?.postsSettings?.leftColumn ? (
            <TOCContainer tocs={postHeadings} display="mobile" />
          ) : null}

          {highlightImage && (
            <Image
              src={highlightImage}
              alt={postImageAlt(highlightImage, highlightAlt)}
              className="post-highlight-img"
              loading="eager"
              fetchPriority="high"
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
          <EditorialFaq key={slug} items={faq} title={faqTitle} />
          {readingPath && <PostReadingPath path={readingPath} tutorialMode={tutorialMode} />}
        </>
      )}
    </div>
  );
};

export default PostMainColumn;
