import Link from "next/link";
import Image from "next/image";
import { categorySlug } from "../lib/category-groups.cjs";
import styles from "../styles/BlogHome.module.scss";

export default function GridHighlight({ slug, title, image, category, lead }) {
  return (
    <article className={styles.feature}>
      {image && <Image src={image} alt="" fill preload={lead} sizes="(max-width: 640px) 100vw, (max-width: 960px) 50vw, 550px" />}
      <div className={styles.featureText}>
        <Link className={styles.featureCategory} href={`/${categorySlug(category)}/`}>{category}</Link>
        <h2><Link className={styles.headline} href={slug}>{title}</Link></h2>
      </div>
    </article>
  );
}
