import type { GetStaticPaths, GetStaticProps } from "next";
import StaticRedirect from "@/components/commons/StaticRedirect";
import cities from "../../../../content/cities.json";

export default function FormerCityPage({ name }: { name: string }) {
  return <StaticRedirect href={`/cities/?cidade=${encodeURIComponent(name)}`} label={`Consultar a escola sobre ${name}`} />;
}

export const getStaticPaths: GetStaticPaths = () => ({
  paths: cities.map(city => ({ params: { city: city.id } })),
  fallback: false,
});

export const getStaticProps: GetStaticProps = ({ params }) => {
  const city = cities.find(item => item.id === params?.city);
  return city ? { props: { name: city.name } } : { notFound: true };
};
