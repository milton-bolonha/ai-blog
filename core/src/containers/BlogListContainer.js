import { postImagePath } from "../lib/post-image.cjs";
import Post from "@/components/Post";
import GridHighlight from "@/components/GridHighlight";
import NewsOne from "@/components/NewsOne";
import styles from "../styles/BlogHome.module.scss";

const cards = { features: GridHighlight, popular: NewsOne, selected: Post };

export default function BlogList({ posts, city, state, variant }) {
  const Card = cards[variant];
  return (
    <div className={styles[variant]}>
      {posts.map(({ slug, frontmatter, firstParagraph }, i) => {
        const image = postImagePath(frontmatter.image);
        const repeatCover = variant === "features" && posts.slice(0, i).some(post => postImagePath(post.frontmatter.image) === image);
        return <Card key={slug} slug={`/${slug}/`} lead={i === 0}
          title={frontmatter.title.replaceAll("{{city}}", city).replaceAll("{{state}}", state)}
          category={frontmatter.categories[0]} image={repeatCover ? null : image}
          description={frontmatter.description || firstParagraph} />;
      })}
    </div>
  );
}
