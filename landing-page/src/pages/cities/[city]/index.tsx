import type { GetStaticPaths, GetStaticProps } from "next";
import CityServices from "@/components/catalog/CityServices";
import { cities } from "@/lib/city-services";

export default function CityPage({ id }: { id: string }) {
  return <CityServices destination={cities.find(city => city.id === id)} />;
}

export const getStaticPaths: GetStaticPaths = () => ({
  paths: cities.map(city => ({ params: { city: city.id } })),
  fallback: false,
});

export const getStaticProps: GetStaticProps = ({ params }) => {
  const city = cities.find(item => item.id === params?.city);
  return city ? { props: { id: city.id } } : { notFound: true };
};
