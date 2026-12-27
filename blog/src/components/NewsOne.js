import Link from "next/link";
import Image from "next/image";
import styles from "../styles/BlogHome.module.scss";

export default function NewsOne({ slug, title, description, image, lead }) {
  return (
    <article className={styles.summary}>
      <Link prefetch={false} href={slug} className={styles.storyLink}>
        {image && <Image src={image} alt="" width={650} height={370}
          sizes={lead ? "(max-width: 640px) 96vw, (max-width: 1168px) 47vw, 550px" : "(max-width: 800px) 80px, (max-width: 1400px) 10vw, 140px"} />}
        <div>
          <h3>{title}</h3>
          {description && <p>{description}</p>}
        </div>
      </Link>
    </article>
  );
}
