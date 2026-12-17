import { usePathname } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { categorySlug, getArchiveLabels } from "../lib/category-groups.cjs";
import { mostPopularCategory } from "../lib/getCategory";
import postsData from "@/content/cache/postsDatas.json";
import general from "@/content/settings/general.json";
import business from "@/content/settings/business.json";
import logos from "@/content/settings/logos.json";
import linkTree from "@/content/settings/linkTree.json";
import useLocation, { hasLocationPlaceholder } from "../services/use-location";
import { trackBlogClick } from "../lib/public-google-settings";
import AdUnit from "../components/AdUnit";
import ScrollTop from "@/components/ScrollTop";
import SeoContainer from "@/containers/SeoContainer";
import HeaderContainer from "@/containers/HeaderContainer";
import FooterContainer from "@/containers/FooterContainer";
import BlogList from "@/containers/BlogListContainer";
import styles from "../styles/BlogHome.module.scss";

const title = "Blog de arte-final e impressão";
const infos = {
  slug: "",
  title: `${title} | ${business.brandName}`,
  description: "Aprenda a preparar arquivos para impressão offset e digital. Explore a trilha de arte-final, tutoriais de pré-impressão e exercícios sobre papel, cor e acabamento.",
  author: business.brandName,
  brandPerson: business.brandName,
  featuredImage: new URL(logos.cardLogo, general.siteUrl + "/").href,
  questions: [],
  topology: "page",
  articleUrl: general.siteUrl,
};

function SectionHeading({ category }) {
  return <h2 className={styles.sectionHeading}><Link href={`/${categorySlug(category)}/`}>{category}</Link></h2>;
}

export default function Home() {
  const route = usePathname() || "/";
  const pathname = route === "/" ? "home" : route.replace(/^\/|\/$/g, "");
  const posts = postsData.filter(post =>
    new Date(post.date) <= new Date() && post.frontmatter.categories?.[0] !== "Hide"
  );
  const featured = posts.filter(post => post.frontmatter.featuredPost).slice(0, 4);
  const featuredSlugs = new Set(featured.map(post => post.slug));
  const other = posts.filter(post => !featuredSlugs.has(post.slug));
  const popular = other.filter(post => getArchiveLabels(post.frontmatter.categories).includes(mostPopularCategory)).slice(0, 4);
  const popularSlugs = new Set(popular.map(post => post.slug));
  const selected = other.filter(post =>
    !popularSlugs.has(post.slug) && getArchiveLabels(post.frontmatter.categories).includes(general.homeCategory)
  ).slice(0, 6);
  const needsLocation = posts.some(post => hasLocationPlaceholder(post.frontmatter.title));
  const { city, state } = useLocation(needsLocation && `${general.scope}/geolocation`);
  const location = { city: city || "Los Angeles", state: state || "CA" };

  return (
    <>
      <SeoContainer killSeo={false} data={infos} />
      <HeaderContainer pathname={pathname} opt={{ pageHasMenu: true }} gtagCounter={trackBlogClick} />
      <main className={styles.page}>
        <h1>{title}</h1>
        {featured.length > 0 && <BlogList posts={featured} variant="features" {...location} />}
        <AdUnit />
        {popular.length > 0 && (
          <section>
            <SectionHeading category={mostPopularCategory} />
            <BlogList posts={popular} variant="popular" {...location} />
          </section>
        )}
        {selected.length > 0 && (
          <section>
            <SectionHeading category={general.homeCategory} />
            <BlogList posts={selected} variant="selected" {...location} />
          </section>
        )}
        <AdUnit />
        {linkTree.linkTree.length > 0 && (
          <nav aria-label="Redes sociais da escola" className={styles.social}>
            <h2>Acompanhe a escola</h2>
            {linkTree.linkTree.map(({ label, href }) => (
              <a key={href} href={href} target="_blank" rel="noreferrer">
                <Image src={`/blog/brandimages/${categorySlug(label)}.svg`} alt="" width={22} height={22} />
                {label} <span aria-hidden="true">↗</span>
              </a>
            ))}
          </nav>
        )}
      </main>
      <FooterContainer />
      <ScrollTop />
    </>
  );
}
