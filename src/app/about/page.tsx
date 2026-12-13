import { cookies } from "next/headers";
import { getPageSections, getPageMetadata } from "@/lib/cms/public";
import { PREVIEW_COOKIE_NAME } from "@/lib/cms/preview";
import { AboutClientView } from "@/components/AboutClientView";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const cookieStore = await cookies();
  const isPreview = cookieStore.has(PREVIEW_COOKIE_NAME);
  const meta = getPageMetadata("/about", isPreview);

  return {
    title: meta?.metaTitle || "About Us — Nexilanka International",
    description:
      meta?.metaDescription ||
      "Discover Nexilanka International corporate profile, team, and technology excellence.",
  };
}

export default async function AboutPage() {
  const cookieStore = await cookies();
  const isPreview = cookieStore.has(PREVIEW_COOKIE_NAME);
  const sections = getPageSections("/about", isPreview);

  return <AboutClientView initialSections={sections} isPreview={isPreview} />;
}
