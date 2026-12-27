import RelatedPosts from "@/components/RelatedPosts";

export default function RelatedPostsContainer({ relatedPosts }) {
  return relatedPosts.map(post => <RelatedPosts key={post.slug} {...post} />);
}
