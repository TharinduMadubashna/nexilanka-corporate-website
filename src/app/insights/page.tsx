import { cookies } from "next/headers";
import { getPageSections, getPageMetadata, getPublicArticles } from "@/lib/cms/public";
import { PREVIEW_COOKIE_NAME } from "@/lib/cms/preview";
import { InsightsClientView } from "@/components/InsightsClientView";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const cookieStore = await cookies();
  const isPreview = cookieStore.has(PREVIEW_COOKIE_NAME);
  const meta = getPageMetadata("/insights", isPreview);

  return {
    title: meta?.metaTitle || "Insights & Perspectives — Nexilanka International",
    description:
      meta?.metaDescription ||
      "Articles and technology insights from the Nexilanka engineering desk.",
  };
}

export default async function InsightsPage() {
  const cookieStore = await cookies();
  const isPreview = cookieStore.has(PREVIEW_COOKIE_NAME);
  const sections = getPageSections("/insights", isPreview);
  const articles = getPublicArticles(isPreview);

  return (
    <InsightsClientView
      initialSections={sections}
      initialArticles={articles}
      isPreview={isPreview}
    />
  );
}
