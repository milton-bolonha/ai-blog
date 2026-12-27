import Link from "next/link";
import Image from "next/image";
import { categorySlug } from "../lib/category-groups.cjs";
import styles from "../styles/BlogHome.module.scss";

export default function Post({ slug, title, image, category }) {
  return (
    <article className={styles.brief}>
      {image && (
        <Link prefetch={false} className={styles.briefImage} href={slug} aria-label={title} tabIndex={-1}>
          <Image src={image} alt="" width={300} height={220} sizes="(max-width: 800px) 80px, (max-width: 1400px) 10vw, 140px" />
        </Link>
      )}
      <div>
        <Link prefetch={false} className={styles.category} href={`/${categorySlug(category)}/`}>{category}</Link>
        <h3><Link prefetch={false} className={styles.headline} href={slug}>{title}</Link></h3>
      </div>
    </article>
  );
}
