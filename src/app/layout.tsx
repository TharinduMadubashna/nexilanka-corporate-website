import type { Metadata } from "next";
import { cookies } from "next/headers";
import "./globals.css";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { WhatsAppWidget } from "@/components/WhatsAppWidget";
import { PreviewBanner } from "@/components/PreviewBanner";
import { PREVIEW_COOKIE_NAME } from "@/lib/cms/preview";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://nexilanka.lk").replace(/\/$/, "");

/**
 * Organization + WebSite structured data. Only facts already published on the
 * site are declared here; no address, phone, rating or founding date is
 * asserted until it is confirmed by the business and current in the CMS.
 */
const STRUCTURED_DATA = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: "Nexilanka International (Pvt) Ltd",
      url: SITE_URL,
      logo: `${SITE_URL}/assets/nexilanka-logo.png`,
      description:
        "Corporate technology agency delivering web development, digital marketing, brand identity, business email and cloud infrastructure.",
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: SITE_URL,
      name: "Nexilanka International",
      publisher: { "@id": `${SITE_URL}/#organization` },
      inLanguage: "en",
    },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Nexilanka International (Pvt) Ltd | Technology, Web & Digital Services",
    template: "%s | Nexilanka International (Pvt) Ltd",
  },
  description:
    "Nexilanka International (Pvt) Ltd is a premier corporate technology agency delivering high-performance web development, digital marketing campaigns, brand identity design, domain business email, and cloud infrastructure.",
  keywords: [
    "Nexilanka International",
    "Nexilanka Digital Agency",
    "Web Development Sri Lanka",
    "Digital Marketing Agency",
    "Graphic Design & Branding",
    "Business Email Solutions",
    "Cloud Infrastructure Solutions",
    "Digital Hub Software Licensing",
    "E-commerce Web Development",
    "SEO & Social Media Management",
  ],
  authors: [{ name: "Nexilanka International (Pvt) Ltd" }],
  creator: "Nexilanka International (Pvt) Ltd",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://nexilanka.com",
    title: "Nexilanka International (Pvt) Ltd | Corporate Technology & Digital Services",
    description:
      "Transforming business vision into reality with modern web engineering, digital marketing, brand identity, business email, and cloud architecture.",
    siteName: "Nexilanka International",
    images: [
      {
        url: "/assets/nexilanka-logo.png",
        width: 810,
        height: 350,
        alt: "Nexilanka International (Pvt) Ltd Logo",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Nexilanka International (Pvt) Ltd",
    description:
      "Enterprise digital agency: Web Development, Digital Marketing, Brand Design, Business Email, and Cloud Infrastructure.",
    images: ["/assets/nexilanka-logo.png"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = await cookies();
  const isPreview = cookieStore.has(PREVIEW_COOKIE_NAME);

  return (
    <html lang="en" className="scroll-smooth">
      <body className="min-h-screen flex flex-col font-sans antialiased text-brand-dark bg-brand-bg">
        <script
          type="application/ld+json"
          // Structured data is a static literal defined above; no user input is interpolated.
          dangerouslySetInnerHTML={{ __html: JSON.stringify(STRUCTURED_DATA) }}
        />
        <PreviewBanner isPreview={isPreview} />
        <Navbar />
        <main className="flex-grow">{children}</main>
        <Footer />
        <WhatsAppWidget />
      </body>
    </html>
  );
}
