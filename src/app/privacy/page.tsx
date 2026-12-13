import { cookies } from "next/headers";
import type { Metadata } from "next";
import { getPageSections } from "@/lib/cms/public";
import { PREVIEW_COOKIE_NAME } from "@/lib/cms/preview";
import { LegalPageView } from "@/components/LegalPageView";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Privacy Notice",
  description:
    "Draft privacy notice for Nexilanka International (Pvt) Ltd. Pending legal review.",
  robots: { index: false, follow: true },
};

const outline = [
  {
    heading: "Who controls the data",
    body: "Nexilanka International (Pvt) Ltd, Sri Lanka, is intended to be the data controller for personal data collected through this website. The registered address and the data protection contact have not yet been confirmed for publication.",
  },
  {
    heading: "What we intend to collect",
    body: "The site has one enquiry form and no tracking pixels at present. Enquiry submissions are expected to include name, email, optional phone and company, and the message body.",
  },
  {
    heading: "Purpose and legal basis",
    body: "Enquiry data is intended to be used only to respond to the request and to keep a record of the commercial conversation. The lawful basis under the Personal Data Protection Act No. 9 of 2022 has not yet been documented.",
  },
  {
    heading: "Retention and sharing",
    body: "Retention periods and any processors (hosting, email delivery, analytics) are not finalised. No third-party analytics or advertising tags are configured in the current build.",
  },
  {
    heading: "Your rights",
    body: "Access, correction, deletion, and objection procedures, together with the complaint route to the Data Protection Authority, will be documented once counsel has reviewed the operating model.",
  },
  {
    heading: "Cookies",
    body: "The application sets a preview cookie used only by authorised editors to view draft content. No advertising or cross-site tracking cookies are set.",
  },
];

export default async function PrivacyPage() {
  const cookieStore = await cookies();
  const isPreview = cookieStore.has(PREVIEW_COOKIE_NAME);
  const sections = getPageSections("/privacy", isPreview);

  return (
    <LegalPageView
      title="Privacy Notice"
      intro="How Nexilanka International intends to handle personal data submitted through this website."
      sections={sections}
      outline={outline}
    />
  );
}
