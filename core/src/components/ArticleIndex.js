import Link from "next/link";

export default function ArticleIndex({ posts, title }) {
  if (!posts.length) return null;
  return (
    <section>
      <h2>{title}</h2>
      <ul>
        {posts.map(({ slug, frontmatter, title: postTitle, position }) => (
          <li key={slug}>
            <Link href={"/" + slug + "/"}>
              {position && <span>{String(position).padStart(2, "0")} · </span>}
              {postTitle || frontmatter.title}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
