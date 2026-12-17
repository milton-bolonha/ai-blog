import { CatalogContent } from '@/components/catalog/CatalogContent';
import { GetStaticPaths, GetStaticProps } from 'next';
import Link from 'next/link';
import { getAllPostSlugs, getPostData, PostData, PostSummary, getSortedPostsData } from '@/lib/posts';
import { getSeoSettings } from '@/lib/seoSettings';
import Seo from '@/components/commons/Seo';
import { GridBackground } from "@/components/commons/GridBackground";
import ContactSection from "@/components/Home/ContactSection";
import { FaHome, FaExternalLinkAlt } from "react-icons/fa";
import { normalizeImage } from "@/lib/media";
import { extractTableData, getSpecValue } from '@/lib/extractTableData';
import { TechnicalSidebar } from '@/components/catalog/TechnicalSidebar';


import { Footer } from '@/components/commons/Footer';

interface PostProps {
    postData: PostData;
    seoSettings: any;
    relatedPosts: PostSummary[];
}

const CatalogItem = ({ postData, seoSettings, relatedPosts }: PostProps) => {
    if (!postData) {
        return <div className="min-h-screen flex items-center justify-center text-[#1d2d44] bg-[#f4ece4] font-sans">Carregando...</div>;
    }

    // Extract technical specs from markdown
    const { specs, contentWithoutTable } = extractTableData(postData.content);

    // Generate placeholder images (4 images for gallery)
    const galleryImages = [
        normalizeImage(postData.featuredImage, postData.title),
        normalizeImage(null, `${postData.title} - Vista 2`),
        normalizeImage(null, `${postData.title} - Vista 3`),
        normalizeImage(null, `${postData.title} - Detalhes`),
    ];

    // Get link from specs if available (fallback) or frontmatter (primary)
    const linkSpec = getSpecValue(specs, 'Link') || getSpecValue(specs, 'Demo');
    const externalLink = postData.link || (linkSpec && !linkSpec.includes('N/A') && !linkSpec.includes('Sob') ? linkSpec : undefined);

    const bannerImage = galleryImages[0];

    // Prepare SEO data
    const seoData = {
        title: postData.title,
        description: postData.description || postData.content.substring(0, 160),
        keywords: postData.keywords || [],
        author: postData.author,
        siteUrl: seoSettings.siteUrl,
        slug: `/catalogo/${postData.slug}`,
        articleUrl: `${seoSettings.siteUrl}/catalogo/${postData.slug}`,
        featuredImage: bannerImage || seoSettings.defaultImage,
        brandCardImage: seoSettings.brandCardImage,
        topology: 'post' as const,
        datePublished: postData.date,
        themeColor: seoSettings.themeColor,
        twitterHandle: seoSettings.twitterHandle,
        locale: seoSettings.locale,
    };

    return (
        <>
            <Seo data={seoData} />
            <div className="min-h-screen bg-[#f4ece4] text-[#1d2d44] font-sans relative catalog-page">
                {/* Background Grid */}
                <div className="fixed inset-0 z-0 pointer-events-none opacity-50">
                    <GridBackground inverted={false} />
                </div>

                <div className="relative z-10">
                    {/* Navigation Bar */}
                    <div className="sticky top-0 z-50 bg-[#f4ece4]/90 backdrop-blur-md border-b border-[#1d2d44]/10 px-6 py-4">
                        <div className="max-w-7xl mx-auto grid grid-cols-3 items-center">
                            {/* Left: Back */}
                            <div className="flex justify-start">
                                <Link href="/catalogo" className="inline-flex items-center gap-2 text-[#1d2d44] hover:text-[#D47E30] transition-colors font-medium text-sm">
                                    &larr; Voltar
                                </Link>
                            </div>

                            {/* Center: Home */}
                            <div className="flex justify-center">
                                <Link href="/" className="inline-flex items-center gap-2 text-[#1d2d44] hover:text-[#D47E30] transition-colors font-semibold uppercase tracking-widest text-xs">
                                    <FaHome size={16} />
                                    <span className="hidden md:inline">Home</span>
                                </Link>
                            </div>

                            {/* Right: External Link */}
                            <div className="flex justify-end">
                                {externalLink && (
                                    <a
                                        href={externalLink}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-2 text-[#D47E30] hover:underline transition-colors font-semibold text-xs uppercase tracking-wider"
                                    >
                                        <span className="hidden md:inline">Visitar</span>
                                        <FaExternalLinkAlt size={12} />
                                    </a>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Hero Header */}
                    <div className="pt-16 pb-12 px-6 bg-[#e6d8cc] border-b border-[#1d2d44]/10">
                        <div className="max-w-7xl mx-auto">
                            {postData.category && (
                                <div className="inline-block px-4 py-1.5 rounded-full border border-[#1d2d44]/15 bg-[#f4ece4] text-[#D47E30] font-semibold tracking-widest uppercase text-xs mb-4 shadow-sm">
                                    {postData.category}
                                </div>
                            )}
                            <h1 className="text-4xl md:text-5xl font-normal text-[#1d2d44] mb-4" style={{ fontFamily: 'Federo, serif' }}>
                                {postData.title}
                            </h1>
                            {postData.description && (
                                <p className="text-lg text-[#3b5068] max-w-3xl font-sans leading-relaxed">
                                    {postData.description}
                                </p>
                            )}
                        </div>
                    </div>

                    {/* Main Content with Sidebar */}
                    <div className="container mx-auto px-6 max-w-7xl py-16">
                        <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-12">
                            {/* Main Content */}
                            <CatalogContent specs={specs} contentWithoutTable={contentWithoutTable} />

                            {/* Sidebar */}
                            <TechnicalSidebar
                                specs={specs}
                                images={galleryImages}
                                title={postData.title}
                                link={externalLink}
                                technologies={postData.technologies}
                                relatedPosts={relatedPosts}
                                category={postData.category}
                            />
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <Footer />
            </div>
        </>
    );
};

export const getStaticPaths: GetStaticPaths = async () => {
    const paths = getAllPostSlugs().map(p => ({
        params: { slug: p.params.slug }
    }));
    return {
        paths,
        fallback: false,
    };
};

export const getStaticProps: GetStaticProps<PostProps> = async ({ params }) => {
    const postData = getPostData(params?.slug);
    if (!postData) return { notFound: true };
    const seoSettings = getSeoSettings();
    const allPosts = getSortedPostsData();

    const relatedPosts = allPosts
        .filter(p => p.category === postData.category && p.slug !== postData.slug && p.published)
        .slice(0, 3);

    return {
        props: {
            postData,
            seoSettings,
            relatedPosts
        },
    };
};

export default CatalogItem;
