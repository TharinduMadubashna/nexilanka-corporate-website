import { cookies } from "next/headers";
import { getPageSections, getPageMetadata, getPublicServices, getPublicPortfolioProjects } from "@/lib/cms/public";
import { PREVIEW_COOKIE_NAME } from "@/lib/cms/preview";
import { HomeClientView } from "@/components/HomeClientView";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const cookieStore = await cookies();
  const isPreview = cookieStore.has(PREVIEW_COOKIE_NAME);
  const meta = getPageMetadata("/", isPreview);

  return {
    title: meta?.metaTitle || "Nexilanka International (Pvt) Ltd | Technology, Web & Digital Services",
    description:
      meta?.metaDescription ||
      "Nexilanka International (Pvt) Ltd is a premier corporate technology agency delivering high-performance web development, digital marketing, brand identity, and cloud infrastructure.",
  };
}

export default async function HomePage() {
  const cookieStore = await cookies();
  const isPreview = cookieStore.has(PREVIEW_COOKIE_NAME);
  const sections = getPageSections("/", isPreview);
  const services = getPublicServices(isPreview);
  const projects = getPublicPortfolioProjects(isPreview);

  return (
    <HomeClientView
      initialSections={sections}
      initialServices={services}
      initialProjects={projects}
      isPreview={isPreview}
    />
  );
}


