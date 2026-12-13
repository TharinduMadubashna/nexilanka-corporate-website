import { cookies } from "next/headers";
import { getPageSections, getPageMetadata, getPublicPortfolioProjects } from "@/lib/cms/public";
import { PREVIEW_COOKIE_NAME } from "@/lib/cms/preview";
import { PortfolioClientView } from "@/components/PortfolioClientView";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const cookieStore = await cookies();
  const isPreview = cookieStore.has(PREVIEW_COOKIE_NAME);
  const meta = getPageMetadata("/portfolio", isPreview);

  return {
    title: meta?.metaTitle || "Portfolio & Case Studies — Nexilanka International",
    description:
      meta?.metaDescription ||
      "Explore enterprise digital projects, luxury portals, and logistics platforms.",
  };
}

export default async function PortfolioPage() {
  const cookieStore = await cookies();
  const isPreview = cookieStore.has(PREVIEW_COOKIE_NAME);
  const sections = getPageSections("/portfolio", isPreview);
  const projects = getPublicPortfolioProjects(isPreview);

  return (
    <PortfolioClientView
      initialSections={sections}
      initialProjects={projects}
      isPreview={isPreview}
    />
  );
}

