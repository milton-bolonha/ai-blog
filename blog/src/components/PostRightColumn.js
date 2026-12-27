import AdUnit from "./AdUnit";
import RelatedPostsContainer from "@/containers/RelatedPostsContainer";

export default function PostRightColumn({ relatedPosts, allowAds }) {
  return (
    <div className="right-column">
      {allowAds && <AdUnit />}
      {relatedPosts.length > 0 && (
        <aside className="related-reading" aria-labelledby="related-title">
          <h2 id="related-title">Artigos relacionados</h2>
          <div className="inner-right-column">
            <RelatedPostsContainer relatedPosts={relatedPosts} />
          </div>
        </aside>
      )}
      {allowAds && <AdUnit />}
    </div>
  );
}
