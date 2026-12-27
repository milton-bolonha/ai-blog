import { postImagePath } from "../lib/post-image.cjs";
import Post from "@/components/Post";
import GridHighlight from "@/components/GridHighlight";
import NewsOne from "@/components/NewsOne";
import styles from "../styles/BlogHome.module.scss";

const cards = { features: GridHighlight, popular: NewsOne, selected: Post };

export default function BlogList({ posts, variant }) {
  const Card = cards[variant];
  return (
    <div className={styles[variant]}>
      {posts.map(({ slug, frontmatter }, i) => {
        const image = postImagePath(frontmatter.image);
        return <Card key={slug} slug={`/${slug}/`} lead={i === 0}
          title={frontmatter.title}
          category={frontmatter.categories[0]} image={image}
          description={frontmatter.description} />;
      })}
    </div>
  );
}
