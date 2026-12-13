import { cookies } from "next/headers";
import { getPageSections, getPageMetadata, getPublicServices } from "@/lib/cms/public";
import { PREVIEW_COOKIE_NAME } from "@/lib/cms/preview";
import { ServicesClientView } from "@/components/ServicesClientView";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const cookieStore = await cookies();
  const isPreview = cookieStore.has(PREVIEW_COOKIE_NAME);
  const meta = getPageMetadata("/services", isPreview);

  return {
    title: meta?.metaTitle || "Services — Nexilanka International",
    description:
      meta?.metaDescription ||
      "Web engineering, digital marketing, graphic design, business email, and cloud IT solutions.",
  };
}

export default async function ServicesPage() {
  const cookieStore = await cookies();
  const isPreview = cookieStore.has(PREVIEW_COOKIE_NAME);
  const sections = getPageSections("/services", isPreview);
  const services = getPublicServices(isPreview);

  return (
    <ServicesClientView
      initialSections={sections}
      initialServices={services}
      isPreview={isPreview}
    />
  );
}
