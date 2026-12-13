import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import type { PublicSectionContent } from "@/lib/cms/public";

interface LegalPageViewProps {
  title: string;
  intro: string;
  sections: PublicSectionContent[];
  outline: Array<{ heading: string; body: string }>;
}

/**
 * Renders a legal page. CMS sections are used when present; otherwise an
 * explicit draft outline is shown. Nothing here asserts a legal position.
 */
export function LegalPageView({ title, intro, sections, outline }: LegalPageViewProps) {
  const hasCmsContent = sections.length > 0;

  return (
    <div className="min-h-screen bg-slate-50">
      <section className="bg-white border-b border-brand-border">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-4">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-brand-dark tracking-tight">{title}</h1>
          <p className="text-base text-slate-600 leading-relaxed max-w-2xl">{intro}</p>
        </div>
      </section>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div className="rounded-2xl border border-amber-300 bg-amber-50 px-5 py-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="text-sm font-bold text-amber-900">Draft - pending legal review</p>
            <p className="text-xs text-amber-900/90 leading-relaxed">
              This page is a working draft prepared for the website build. It has not been reviewed
              by legal counsel and is not advice. Do not rely on it as a statement of the
              company&apos;s final legal position.
            </p>
          </div>
        </div>

        <article className="bg-white rounded-2xl border border-brand-border p-6 sm:p-10 shadow-soft space-y-8 text-slate-800">
          {hasCmsContent
            ? sections.map((section) => (
                <section key={section.id} className="space-y-3">
                  <h2 className="text-lg font-bold text-brand-dark">{section.heading}</h2>
                  {section.subheading && <p className="text-sm text-slate-600">{section.subheading}</p>}
                  {section.contentBody && (
                    <div className="text-sm leading-relaxed text-slate-700 whitespace-pre-line max-w-[70ch]">
                      {section.contentBody}
                    </div>
                  )}
                </section>
              ))
            : outline.map((item, idx) => (
                <section key={idx} className="space-y-2">
                  <h2 className="text-lg font-bold text-brand-dark">
                    {idx + 1}. {item.heading}
                  </h2>
                  <p className="text-sm leading-relaxed text-slate-700 max-w-[70ch]">{item.body}</p>
                </section>
              ))}

          <footer className="pt-6 border-t border-slate-200 text-sm text-slate-600 space-y-2">
            <p>
              Questions about this page can go to{" "}
              <Link href="/contact" className="text-brand-blue font-semibold hover:text-brand-ocean">
                the contact desk
              </Link>
              .
            </p>
            <p className="text-xs text-slate-500">
              Nexilanka International (Pvt) Ltd, Sri Lanka. Subject to Sri Lankan law.
            </p>
          </footer>
        </article>
      </div>
    </div>
  );
}
