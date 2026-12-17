import AdUnit from "./AdUnit";
import RelatedPostsContainer from "@/containers/RelatedPostsContainer";

export default function PostRightColumn({ relatedPosts, allowAds, city, state, mainPostSlug }) {
  return (
    <div className="right-column">
      {allowAds && <AdUnit />}
      {relatedPosts.length > 1 && (
        <div className="desktop-only">
          <h2>Artigos relacionados</h2>
          <hr className="small-row" />
          <div className="inner-right-column">
            <RelatedPostsContainer relatedPosts={relatedPosts} from={0} to={4}
              city={city} state={state} mainPostSlug={mainPostSlug} />
          </div>
        </div>
      )}
      {allowAds && <AdUnit />}
    </div>
  );
}
