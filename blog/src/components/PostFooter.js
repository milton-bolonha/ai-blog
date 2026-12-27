import AdUnit from "./AdUnit";
import RelatedPostsContainer from "@/containers/RelatedPostsContainer";

export default function PostFooter({ allowAds, relatedPosts }) {
  return (
    <div className="post-footer-wrapper">
      {allowAds && <AdUnit />}
      {relatedPosts.length > 1 && (
        <div className="footer-highlights">
          <h2>Explore</h2>
          <hr className="small-row" />
          <div className="inner-footer-highlights">
            <RelatedPostsContainer relatedPosts={relatedPosts} />
          </div>
        </div>
      )}
    </div>
  );
}
