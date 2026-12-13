import { cookies } from "next/headers";
import { getPageSections, getPageMetadata } from "@/lib/cms/public";
import { PREVIEW_COOKIE_NAME } from "@/lib/cms/preview";
import { CareersClientView } from "@/components/CareersClientView";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const cookieStore = await cookies();
  const isPreview = cookieStore.has(PREVIEW_COOKIE_NAME);
  const meta = getPageMetadata("/careers", isPreview);

  return {
    title: meta?.metaTitle || "Careers — Nexilanka International",
    description:
      meta?.metaDescription ||
      "Join our growing multidisciplinary engineering and growth team in Sri Lanka.",
  };
}

export default async function CareersPage() {
  const cookieStore = await cookies();
  const isPreview = cookieStore.has(PREVIEW_COOKIE_NAME);
  const sections = getPageSections("/careers", isPreview);

  return <CareersClientView initialSections={sections} isPreview={isPreview} />;
}
