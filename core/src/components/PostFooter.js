import AdUnit from "./AdUnit";
import RelatedPostsContainer from "@/containers/RelatedPostsContainer";

export default function PostFooter({ allowAds, relatedPosts, city, state, mainPostSlug }) {
  return (
    <div className="post-footer-wrapper">
      {allowAds && <AdUnit />}
      {relatedPosts.length > 6 && (
        <div className="footer-highlights">
          <h2>Explore</h2>
          <hr className="small-row" />
          <div className="inner-footer-highlights">
            <RelatedPostsContainer relatedPosts={relatedPosts} from={5} to={8}
              city={city} state={state} mainPostSlug={mainPostSlug} />
          </div>
        </div>
      )}
    </div>
  );
}
