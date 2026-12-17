import Link from "next/link";
import Image from "next/image";
import styles from "../styles/BlogHome.module.scss";

export default function NewsOne({ slug, title, description, image }) {
  return (
    <article className={styles.summary}>
      <Link href={slug} className={styles.storyLink}>
        {image && <Image src={image} alt="" width={650} height={370} />}
        <div>
          <h3>{title}</h3>
          {description && <p>{description}</p>}
        </div>
      </Link>
    </article>
  );
}
