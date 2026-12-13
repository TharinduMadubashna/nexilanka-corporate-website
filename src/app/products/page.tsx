import { cookies } from "next/headers";
import { getPageSections, getPageMetadata, getPublicProducts } from "@/lib/cms/public";
import { PREVIEW_COOKIE_NAME } from "@/lib/cms/preview";
import { ProductsClientView } from "@/components/ProductsClientView";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const cookieStore = await cookies();
  const isPreview = cookieStore.has(PREVIEW_COOKIE_NAME);
  const meta = getPageMetadata("/products", isPreview);

  return {
    title: meta?.metaTitle || "Products & Platforms — Nexilanka International",
    description:
      meta?.metaDescription ||
      "Software platforms and licensing services operated by Nexilanka International.",
  };
}

export default async function ProductsPage() {
  const cookieStore = await cookies();
  const isPreview = cookieStore.has(PREVIEW_COOKIE_NAME);
  const sections = getPageSections("/products", isPreview);
  const products = getPublicProducts(isPreview);

  return (
    <ProductsClientView
      initialSections={sections}
      initialProducts={products}
      isPreview={isPreview}
    />
  );
}

