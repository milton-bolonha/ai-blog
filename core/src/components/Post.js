import Link from "next/link";
import Image from "next/image";
import { categorySlug } from "../lib/category-groups.cjs";
import styles from "../styles/BlogHome.module.scss";

export default function Post({ slug, title, image, category }) {
  return (
    <article className={styles.brief}>
      {image && (
        <Link className={styles.briefImage} href={slug} aria-label={title} tabIndex={-1}>
          <Image src={image} alt="" width={300} height={220} />
        </Link>
      )}
      <div>
        <Link className={styles.category} href={`/${categorySlug(category)}/`}>{category}</Link>
        <h3><Link className={styles.headline} href={slug}>{title}</Link></h3>
      </div>
    </article>
  );
}
