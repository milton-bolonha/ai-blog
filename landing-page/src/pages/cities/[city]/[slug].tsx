import type { GetStaticPaths, GetStaticProps } from "next";
import cities from "../../../../content/cities.json";
import { getPostData } from "@/lib/posts";
import StaticRedirect from "@/components/commons/StaticRedirect";

export default function FormerCityServicePage({ name }: { name: string }) {
  return <StaticRedirect href={`/cities/?cidade=${encodeURIComponent(name)}`} label={`Consultar formação em arte-final para ${name}`} />;
}

export const getStaticPaths: GetStaticPaths = () => ({
  paths: getPostData("design-arte-finalista")
    ? cities.map(city => ({ params: { city: city.id, slug: "design-arte-finalista" } }))
    : [],
  fallback: false,
});

export const getStaticProps: GetStaticProps = ({ params }) => {
  const city = cities.find(item => item.id === params?.city);
  if (!city || params?.slug !== "design-arte-finalista" || !getPostData(params.slug)) return { notFound: true };
  return { props: { name: city.name } };
};
