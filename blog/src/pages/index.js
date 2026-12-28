import Link from "next/link";
import Image from "next/image";
import book from "@/content/public/brandimages/caderno-de-familia.svg";
import cover from "../workshop/cover.json";
import { categorySlug, getCategoryLinks } from "../lib/category-groups.cjs";
import postsData from "@/content/cache/postsDatas.json";
import business from "@/content/settings/business.json";
import general from "@/content/settings/general.json";
import questions from "@/content/settings/blog-faq.json";
import EditorialFaq from "../components/EditorialFaq";
import { editorialFaq } from "../lib/editorial-faq.cjs";
import { buildBlogHome } from "../lib/blog-home.cjs";
import { homeStories, storyPosts } from "../lib/story-sequence.cjs";
import { StoryShelf } from "../components/StoryReader";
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
  headline: title,
  title: `${title} | ${business.brandName}`,
  description: "Aprenda a preparar arquivos para impressão offset e digital. Explore a trilha de arte-final, tutoriais de pré-impressão e exercícios sobre papel, cor e acabamento.",
  author: business.brandName,
  topology: "page",
  faq: editorialFaq(questions),
};

export function getStaticProps() {
  const posts = storyPosts(postsData);
  const mostPopularCategory = getCategoryLinks(posts)[0]?.label ?? null;
  const sections = buildBlogHome(posts, mostPopularCategory, general.homeCategory);
  return { props: { ...sections, mostPopularCategory, stories: homeStories(posts, sections) } };
}

function SectionHeading({ category }) {
  return <h2 className={styles.sectionHeading}><Link href={`/${categorySlug(category)}/`}>{category}</Link></h2>;
}

export default function Home({ featured, popular, selected, mostPopularCategory, stories }) {
  const items = [...featured, ...stories, ...popular, ...selected].map(({ slug, frontmatter, title }) =>
    frontmatter ? { slug, title: frontmatter.title } : { slug, title, story: true });
  return (
    <>
      <SeoContainer killSeo={false} data={{ ...infos, items }} />
      <HeaderContainer pathname="home" gtagCounter={trackBlogClick} />
      <main id="conteudo" tabIndex={-1} className={styles.page} aria-label="Blog">
        <h1 className="blog-visually-hidden">{infos.headline}</h1>
        <Link href={`/${cover.slug}/`} prefetch={false} className={styles.highlight}>
          <Image src={book} alt="" unoptimized loading="eager" />
          <div>
            <span className={styles.label}>Workshop · 8 aulas com certificado de participação</span>
            <h2>{cover.title}</h2>
            <p>Calcule as viradas no simulador e monte a capa de um livro de receitas.</p>
          </div>
          <span className={styles.begin}>Começar workshop <span aria-hidden="true">→</span></span>
        </Link>
        {featured.length > 0 && <BlogList posts={featured} variant="features" />}
        <StoryShelf stories={stories} />
        <nav className={styles.guides} aria-label="Guias de leitura">
          <Link href="/trilha/">Trilha de leitura <span aria-hidden="true">→</span></Link>
          <Link prefetch={false} href="/tutoriais/">Ver tutoriais <span aria-hidden="true">→</span></Link>
          <Link prefetch={false} href="/workshop/" className={styles.workshop}>Workshop de PDF com certificado <span aria-hidden="true">→</span></Link>
        </nav>
        <AdUnit />
        {popular.length > 0 && (
          <section>
            <SectionHeading category={mostPopularCategory} />
            <BlogList posts={popular} variant="popular" />
          </section>
        )}
        {selected.length > 0 && (
          <section>
            <SectionHeading category={general.homeCategory} />
            <BlogList posts={selected} variant="selected" />
          </section>
        )}
        <EditorialFaq items={infos.faq} />
        <AdUnit />
      </main>
      <FooterContainer />
      <ScrollTop />
    </>
  );
}
