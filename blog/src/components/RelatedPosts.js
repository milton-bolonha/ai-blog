import Link from "next/link";
import Image from "next/image";

const RelatedPosts = ({ slug, image, title }) => (
  <Link href={`/${slug}/`} className="related-card" prefetch={false}>
    {image && <Image src={image} width={160} height={84} alt="" loading="lazy" />}
    <span>{title}</span>
  </Link>
);

export default RelatedPosts;
