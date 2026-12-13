import { cookies } from "next/headers";
import { getPageSections, getPageMetadata, getPublicServices } from "@/lib/cms/public";
import { PREVIEW_COOKIE_NAME } from "@/lib/cms/preview";
import { ContactClientView } from "@/components/ContactClientView";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const cookieStore = await cookies();
  const isPreview = cookieStore.has(PREVIEW_COOKIE_NAME);
  const meta = getPageMetadata("/contact", isPreview);

  return {
    title: meta?.metaTitle || "Contact Us — Nexilanka International",
    description:
      meta?.metaDescription ||
      "Get in touch with Nexilanka International for enterprise proposals and inquiries.",
  };
}

export default async function ContactPage() {
  const cookieStore = await cookies();
  const isPreview = cookieStore.has(PREVIEW_COOKIE_NAME);
  const sections = getPageSections("/contact", isPreview);
  const services = getPublicServices(isPreview);

  const estimatorServices = services
    .filter((s) => s.packages.length > 0)
    .map((s) => ({
      serviceCode: s.serviceCode,
      title: s.title,
      packages: s.packages.map((p) => ({
        id: p.id,
        name: p.name,
        price: p.price,
        cadence: p.cadence,
        isDemoPricing: p.isDemoPricing,
      })),
    }));

  return (
    <ContactClientView
      initialSections={sections}
      isPreview={isPreview}
      estimatorServices={estimatorServices}
    />
  );
}
