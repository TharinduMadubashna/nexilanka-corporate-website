import { cookies } from "next/headers";
import type { Metadata } from "next";
import { getPageSections } from "@/lib/cms/public";
import { PREVIEW_COOKIE_NAME } from "@/lib/cms/preview";
import { LegalPageView } from "@/components/LegalPageView";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Terms of Service",
  description:
    "Draft website terms of service for Nexilanka International (Pvt) Ltd. Pending legal review.",
  robots: { index: false, follow: true },
};

const outline = [
  {
    heading: "Scope of these terms",
    body: "These terms are intended to govern use of this website. Separate written agreements are intended to govern paid services. The interaction between the two has not yet been reviewed by counsel.",
  },
  {
    heading: "Website content and accuracy",
    body: "Project pages are concept demonstrations and package figures are illustrative demo values. They are not offers, quotations, or statements of measured client results. Nothing on this site should be relied on as a price or a delivery commitment.",
  },
  {
    heading: "Enquiries and quotations",
    body: "Submitting an enquiry, or using the estimator, does not create a contract. A binding position is intended to arise only from a signed written quotation or agreement.",
  },
  {
    heading: "Intellectual property",
    body: "Brand names, copy, and layout on this site are intended to belong to Nexilanka International (Pvt) Ltd or to be used with permission. Third-party marks referenced remain the property of their owners.",
  },
  {
    heading: "Liability",
    body: "Limitation of liability, governing law, and dispute resolution wording have not been drafted for review and are deliberately absent rather than assumed.",
  },
  {
    heading: "Changes",
    body: "These terms will change as the service model is confirmed. The published version and its effective date will be recorded once counsel has approved the text.",
  },
];

export default async function TermsPage() {
  const cookieStore = await cookies();
  const isPreview = cookieStore.has(PREVIEW_COOKIE_NAME);
  const sections = getPageSections("/terms", isPreview);

  return (
    <LegalPageView
      title="Terms of Service"
      intro="The intended basis for using this website and engaging with Nexilanka International."
      sections={sections}
      outline={outline}
    />
  );
}
