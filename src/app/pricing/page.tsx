import { cookies } from "next/headers";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, Check } from "lucide-react";
import { getPageSections, getPageMetadata, getPublicServices } from "@/lib/cms/public";
import { PREVIEW_COOKIE_NAME } from "@/lib/cms/preview";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Pricing",
    description:
      "Published package pricing for web engineering, digital marketing, design, business email and cloud services. Illustrative values pending commercial approval.",
  };
}

export default async function PricingPage() {
  const cookieStore = await cookies();
  const isPreview = cookieStore.has(PREVIEW_COOKIE_NAME);
  const meta = getPageMetadata("/pricing", isPreview);
  const sections = getPageSections("/pricing", isPreview);
  const services = getPublicServices(isPreview);

  const priced = services.filter((s) => s.packages.length > 0);
  const anyDemo = priced.some((s) => s.packages.some((p) => p.isDemoPricing));

  return (
    <div className="min-h-screen bg-slate-50">
      <section className="bg-white border-b border-brand-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-5 text-center">
          <span className="inline-block px-3 py-1 rounded-full bg-blue-50 text-brand-blue text-xs font-bold border border-blue-100 uppercase tracking-wide">
            Published Packages
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-brand-dark tracking-tight">
            {meta?.metaTitle && sections.length === 0 ? "Pricing" : "Pricing and Packages"}
          </h1>
          <p className="max-w-2xl mx-auto text-base text-slate-600 leading-relaxed">
            Every figure on this page is read from the content management system. Packages are
            scoped per service, and a final quote follows a requirements discussion.
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-12">
        {anyDemo && (
          <div
            role="note"
            className="rounded-2xl border border-amber-300 bg-amber-50 px-5 py-4 text-sm text-amber-900 leading-relaxed"
          >
            <strong>Illustrative demo pricing.</strong> The amounts below are demo values held in
            the content system for layout and testing. They are <strong>not a quotation</strong>,
            not an offer, and not a binding price. Confirm scope with us before relying on any
            figure for budgeting.
          </div>
        )}

        {priced.length === 0 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
            No published packages are available right now. <Link href="/contact" className="text-brand-blue font-semibold">Contact us</Link> for a quote.
          </div>
        )}

        {priced.map((service) => (
          <section key={service.serviceCode} className="space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-brand-dark">{service.title}</h2>
                {service.tagline && <p className="text-sm text-slate-600 mt-1">{service.tagline}</p>}
              </div>
              <Link
                href={`/services/${service.serviceCode}`}
                className="text-sm font-semibold text-brand-blue hover:text-brand-ocean inline-flex items-center gap-1"
              >
                Service details <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {service.packages.map((pkg) => (
                <div
                  key={pkg.id}
                  className={`rounded-2xl p-6 flex flex-col justify-between ${
                    pkg.popular
                      ? "bg-slate-900 text-white shadow-xl ring-2 ring-brand-orange relative"
                      : "bg-white border border-slate-200 text-slate-800"
                  }`}
                >
                  {pkg.popular && (
                    <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-brand-orange text-white text-[10px] font-black uppercase tracking-wider">
                      {pkg.badge || "Recommended"}
                    </span>
                  )}
                  <div className="space-y-4">
                    <div>
                      <span className={`text-[10px] font-bold uppercase tracking-wider ${pkg.popular ? "text-amber-400" : "text-brand-ocean"}`}>
                        {pkg.badge && !pkg.popular ? pkg.badge : service.shortTitle || "Package"}
                      </span>
                      <h3 className={`text-lg font-bold mt-0.5 ${pkg.popular ? "text-white" : "text-brand-dark"}`}>
                        {pkg.name}
                      </h3>
                    </div>
                    <div className={`py-2 border-y ${pkg.popular ? "border-slate-800" : "border-slate-200"}`}>
                      <p className={`text-2xl font-black ${pkg.popular ? "text-white" : "text-brand-dark"}`}>{pkg.price}</p>
                      {pkg.cadence && (
                        <p className={`text-[11px] mt-0.5 ${pkg.popular ? "text-slate-400" : "text-slate-500"}`}>{pkg.cadence}</p>
                      )}
                    </div>
                    {pkg.desc && (
                      <p className={`text-xs leading-relaxed ${pkg.popular ? "text-slate-300" : "text-slate-600"}`}>{pkg.desc}</p>
                    )}
                    {pkg.features.length > 0 && (
                      <ul className="space-y-2 text-xs">
                        {pkg.features.map((feat, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <Check className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${pkg.popular ? "text-amber-400" : "text-brand-orange"}`} />
                            <span className={pkg.popular ? "text-slate-200" : "text-slate-700"}>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <div className={`pt-5 mt-5 border-t ${pkg.popular ? "border-slate-700" : "border-slate-200"}`}>
                    <Link
                      href="/contact"
                      className={`w-full py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 ${
                        pkg.popular
                          ? "bg-brand-orange hover:bg-brand-orangeHover text-white"
                          : "bg-slate-900 hover:bg-slate-800 text-white"
                      }`}
                    >
                      Request {pkg.name} <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}

        <section className="rounded-2xl bg-white border border-brand-border p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-brand-dark">Need a scoped estimate?</h2>
            <p className="text-sm text-slate-600">
              Use the estimator on the contact page to assemble a requirement summary. It is an
              estimate, not a quotation.
            </p>
          </div>
          <Link
            href="/contact#estimator"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-brand-orange hover:bg-brand-orangeHover text-white text-sm font-bold shadow-soft"
          >
            Open estimator <ArrowRight className="w-4 h-4" />
          </Link>
        </section>
      </div>
    </div>
  );
}
