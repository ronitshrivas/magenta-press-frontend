import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ContentPageView } from "@/components/ContentPageView";
import { getPage, getPages } from "@/lib/server/catalogue";

export async function generateStaticParams() { return (await getPages()).map(page => ({ slug: page.slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> { const page = await getPage((await params).slug); return page ? { title: page.title, description: page.shortDescription || undefined, alternates: { canonical: `/page/${page.slug}` } } : {}; }
export default async function InformationPage({ params }: { params: Promise<{ slug: string }> }) { const page = await getPage((await params).slug); if (!page) notFound(); const sriMPage = page.slug === "about" ? await getPage("about-sri-m") : null; return <ContentPageView initialPage={page} sriMPage={sriMPage} />; }
