import Link from "next/link";
import Image from "next/image";
import { categorySlug } from "../lib/category-groups.cjs";
import styles from "../styles/BlogHome.module.scss";

export default function GridHighlight({ slug, title, image, category, lead }) {
  return (
    <article className={styles.feature}>
      {image && (
        <div className={styles.featureArt}>
          <Image src={image} alt="" fill
            loading={lead ? "eager" : "lazy"} fetchPriority={lead ? "high" : undefined}
            sizes={lead ? "(max-width: 900px) 100vw, (max-width: 1168px) 50vw, 550px"
              : "(max-width: 640px) 100vw, (max-width: 1168px) 25vw, 280px"} />
        </div>
      )}
      <div className={styles.featureText}>
        <Link prefetch={false} className={styles.featureCategory} href={`/${categorySlug(category)}/`}>{category}</Link>
        <h2 className={lead ? styles.lead : undefined}><Link prefetch={lead} className={styles.headline} href={slug}>{title}</Link></h2>
      </div>
    </article>
  );
}
