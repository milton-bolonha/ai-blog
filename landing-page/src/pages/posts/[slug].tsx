import type { GetStaticPaths, GetStaticProps } from "next";
import StaticRedirect from "@/components/commons/StaticRedirect";
import { getPostData } from "@/lib/posts";

export default function FormerServicePage() {
  return <StaticRedirect href="/servicos/" label="Formação e consultoria em arte-final" />;
}

export const getStaticPaths: GetStaticPaths = () => ({
  paths: getPostData("design-arte-finalista") ? [{ params: { slug: "design-arte-finalista" } }] : [],
  fallback: false,
});

export const getStaticProps: GetStaticProps = ({ params }) => (
  params?.slug === "design-arte-finalista" && getPostData(params.slug) ? { props: {} } : { notFound: true }
);
